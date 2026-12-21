-- 0005_functions.sql
-- Public storefront reads, the authoritative guest-checkout RPC, and the
-- administrator verification / fulfillment RPCs.
--
-- All public reads are SECURITY DEFINER so they can bypass the locked-down
-- products table while returning ONLY safe columns (no internal cost, no
-- unpublished rows). The checkout RPC recomputes every amount from the
-- database and never trusts client-supplied prices or totals.

-- --- Unpredictable order reference ---------------------------------------
create or replace function public.gen_order_reference()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
  i int;
  b bytea;
begin
  loop
    code := 'SS-';
    b := extensions.gen_random_bytes(6);
    for i in 0..5 loop
      code := code || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1);
    end loop;
    perform 1 from public.orders where reference = code;
    if not found then
      return code;
    end if;
  end loop;
end;
$$;

-- --- Storefront catalogue (published + available, no cost) ----------------
create or replace function public.storefront_products()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(obj order by ord_display, ord_created), '[]'::jsonb)
  from (
    select
      jsonb_build_object(
        'id', pr.id,
        'name', pr.name,
        'slug', pr.slug,
        'description', pr.description,
        'category', c.name,
        'price_minor', pr.price_minor,
        'available', pr.available,
        'created_at', pr.created_at,
        'images', coalesce((
          select jsonb_agg(
                   jsonb_build_object('path', pi.storage_path, 'alt', pi.alt,
                                      'is_primary', pi.is_primary)
                   order by pi.is_primary desc, pi.display_order)
          from public.product_images pi
          where pi.product_id = pr.id
        ), '[]'::jsonb)
      ) as obj,
      pr.display_order as ord_display,
      pr.created_at as ord_created
    from public.products pr
    join public.categories c on c.id = pr.category_id
    where pr.published and pr.available
  ) s;
$$;

create or replace function public.get_storefront_product(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', pr.id,
    'name', pr.name,
    'slug', pr.slug,
    'description', pr.description,
    'category', c.name,
    'price_minor', pr.price_minor,
    'available', pr.available,
    'created_at', pr.created_at,
    'images', coalesce((
      select jsonb_agg(
               jsonb_build_object('path', pi.storage_path, 'alt', pi.alt,
                                  'is_primary', pi.is_primary)
               order by pi.is_primary desc, pi.display_order)
      from public.product_images pi
      where pi.product_id = pr.id
    ), '[]'::jsonb)
  )
  from public.products pr
  join public.categories c on c.id = pr.category_id
  where pr.id = p_id and pr.published;
$$;

-- --- Authoritative guest checkout ----------------------------------------
create or replace function public.create_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_idem        text := nullif(payload->>'idempotency_key', '');
  v_existing    public.orders%rowtype;
  v_settings    public.store_settings%rowtype;
  v_method      text := payload->>'paymentMethod';
  v_pm          public.payment_methods%rowtype;
  v_same        boolean := coalesce((payload->>'sameRecipient')::boolean, true);
  v_wrap        boolean := coalesce((payload->>'giftWrap')::boolean, false);
  v_reveal      boolean := coalesce((payload->>'revealPurchaser')::boolean, false);
  v_name        text := btrim(payload->'purchaser'->>'fullName');
  v_grade       text := payload->'purchaser'->>'grade';
  v_phone       text := btrim(payload->'purchaser'->>'phone');
  v_msg         text := nullif(btrim(payload->>'message'), '');
  v_txn         text := btrim(payload->>'transactionReference');
  v_receipt_path text := nullif(payload->'receipt'->>'path', '');
  v_receipt_name text := nullif(payload->'receipt'->>'fileName', '');
  v_receipt_size integer := nullif(payload->'receipt'->>'fileSize', '')::integer;
  v_item        jsonb;
  v_product     public.products%rowtype;
  v_qty         integer;
  v_subtotal    integer := 0;
  v_wrapfee     integer := 0;
  v_total       integer := 0;
  v_ref         text;
  v_order_id    uuid;
  v_item_id     uuid;
  v_rcpt        jsonb;
begin
  -- Idempotency: a repeat submission with the same key returns the first order.
  if v_idem is not null then
    select * into v_existing from public.orders where idempotency_key = v_idem;
    if found then
      return jsonb_build_object(
        'id', v_existing.id, 'reference', v_existing.reference,
        'total_minor', v_existing.total_minor,
        'subtotal_minor', v_existing.subtotal_minor,
        'wrap_fee_minor', v_existing.wrap_fee_minor,
        'idempotent', true);
    end if;
  end if;

  -- Ordering must be open.
  select * into v_settings from public.store_settings where id;
  if not coalesce(v_settings.ordering_open, false) then
    raise exception 'ordering_closed' using errcode = 'P0001';
  end if;

  -- Payment method must exist, be enabled and be configured with real details.
  select * into v_pm from public.payment_methods where method = v_method;
  if not found or not v_pm.enabled or not v_pm.configured then
    raise exception 'payment_method_unavailable' using errcode = 'P0001';
  end if;

  -- Basic purchaser validation (grade + presence); table CHECKs enforce the rest.
  if v_grade not in ('Grade 9','Grade 10','Grade 11','Grade 12') then
    raise exception 'invalid_grade' using errcode = 'P0001';
  end if;
  if v_name is null or char_length(v_name) < 2 then
    raise exception 'invalid_purchaser' using errcode = 'P0001';
  end if;
  if v_txn is null or char_length(v_txn) < 1 then
    raise exception 'invalid_transaction_reference' using errcode = 'P0001';
  end if;
  if v_receipt_path is null then
    raise exception 'receipt_required' using errcode = 'P0001';
  end if;

  -- Items must be present.
  if payload->'items' is null or jsonb_typeof(payload->'items') <> 'array'
     or jsonb_array_length(payload->'items') = 0 then
    raise exception 'empty_cart' using errcode = 'P0001';
  end if;

  -- Lightweight rate limiting: at most 5 orders per phone per 10 minutes.
  if (select count(*) from public.orders
        where purchaser_phone = v_phone
          and submitted_at > now() - interval '10 minutes') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Compute wrapping fee from settings (never from the client).
  if v_wrap and v_settings.wrap_enabled then
    v_wrapfee := v_settings.wrap_fee_minor;
  else
    v_wrap := v_wrap and v_settings.wrap_enabled;
    v_wrapfee := 0;
  end if;

  v_ref := public.gen_order_reference();

  insert into public.orders (
    reference, purchaser_name, purchaser_grade, purchaser_phone,
    reveal_purchaser, gift_wrap, message, same_recipient,
    payment_method, transaction_reference, receipt_path, receipt_file_name,
    receipt_file_size, subtotal_minor, wrap_fee_minor, total_minor,
    idempotency_key)
  values (
    v_ref, v_name, v_grade, v_phone,
    v_reveal, v_wrap, v_msg, v_same,
    v_method, v_txn, v_receipt_path, v_receipt_name,
    v_receipt_size, 0, v_wrapfee, 0,
    v_idem)
  returning id into v_order_id;

  -- Items: authoritative price + availability from the database.
  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'invalid_quantity' using errcode = 'P0001';
    end if;

    select * into v_product
    from public.products
    where id = (v_item->>'productId')::uuid
      and published and available;
    if not found then
      raise exception 'product_unavailable:%', coalesce(v_item->>'productId','?')
        using errcode = 'P0001';
    end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price_minor, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price_minor, v_qty)
    returning id into v_item_id;

    v_subtotal := v_subtotal + (v_product.price_minor * v_qty);

    -- Per-item recipient when gifts go to different people.
    if not v_same then
      v_rcpt := v_item->'recipient';
      if v_rcpt is null or btrim(coalesce(v_rcpt->>'fullName','')) = '' then
        raise exception 'recipient_required' using errcode = 'P0001';
      end if;
      insert into public.order_recipients (order_id, order_item_id, full_name, grade, section)
      values (v_order_id, v_item_id, btrim(v_rcpt->>'fullName'),
              v_rcpt->>'grade', nullif(btrim(coalesce(v_rcpt->>'section','')), ''));
    end if;
  end loop;

  -- Primary recipient (order level).
  if v_same then
    v_rcpt := payload->'primaryRecipient';
  else
    v_rcpt := (payload->'items'->0->'recipient');
  end if;
  if v_rcpt is null or btrim(coalesce(v_rcpt->>'fullName','')) = '' then
    raise exception 'recipient_required' using errcode = 'P0001';
  end if;
  insert into public.order_recipients (order_id, order_item_id, full_name, grade, section)
  values (v_order_id, null, btrim(v_rcpt->>'fullName'),
          v_rcpt->>'grade', nullif(btrim(coalesce(v_rcpt->>'section','')), ''));

  v_total := v_subtotal + v_wrapfee;
  update public.orders
    set subtotal_minor = v_subtotal, total_minor = v_total
    where id = v_order_id;

  insert into public.order_status_history (order_id, kind, from_status, to_status, note)
  values (v_order_id, 'fulfillment', null, 'Pending Payment Verification', 'Order submitted');

  return jsonb_build_object(
    'id', v_order_id, 'reference', v_ref,
    'subtotal_minor', v_subtotal, 'wrap_fee_minor', v_wrapfee,
    'total_minor', v_total, 'idempotent', false);
end;
$$;

-- --- Admin: approve payment ----------------------------------------------
create or replace function public.admin_approve_payment(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_new_fulfillment text;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;
  if v_order.payment_status = 'Confirmed' then
    raise exception 'already_confirmed' using errcode = 'P0001';
  end if;

  v_new_fulfillment := case
    when v_order.fulfillment_status in ('Pending Payment Verification','Payment Rejected')
      then 'Payment Confirmed'
    else v_order.fulfillment_status end;

  update public.orders
    set payment_status = 'Confirmed',
        fulfillment_status = v_new_fulfillment,
        rejection_reason = null
    where id = p_order_id;

  insert into public.payment_verifications (order_id, action, acted_by)
  values (p_order_id, 'Confirmed', auth.uid());

  insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
  values (p_order_id, 'payment', v_order.payment_status, 'Confirmed', auth.uid());

  if v_new_fulfillment <> v_order.fulfillment_status then
    insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
    values (p_order_id, 'fulfillment', v_order.fulfillment_status, v_new_fulfillment, auth.uid());
  end if;

  insert into public.admin_audit_log (actor, action, entity, entity_id)
  values (auth.uid(), 'payment.approve', 'order', p_order_id::text);
end;
$$;

-- --- Admin: reject payment -----------------------------------------------
create or replace function public.admin_reject_payment(p_order_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;

  update public.orders
    set payment_status = 'Rejected',
        fulfillment_status = 'Payment Rejected',
        rejection_reason = v_reason
    where id = p_order_id;

  insert into public.payment_verifications (order_id, action, reason, acted_by)
  values (p_order_id, 'Rejected', v_reason, auth.uid());

  insert into public.order_status_history (order_id, kind, from_status, to_status, note, changed_by)
  values (p_order_id, 'payment', v_order.payment_status, 'Rejected', v_reason, auth.uid());

  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'payment.reject', 'order', p_order_id::text,
          jsonb_build_object('reason', v_reason));
end;
$$;

-- --- Admin: change fulfillment status (with transition guards) -----------
create or replace function public.admin_set_fulfillment(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  if p_status not in ('Pending Payment Verification','Payment Rejected','Payment Confirmed',
                      'Preparing Gift','Ready for Delivery','Delivered','Cancelled') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found' using errcode = 'P0001'; end if;

  -- Unpaid orders can never be marked ready/delivered.
  if p_status in ('Ready for Delivery','Delivered','Preparing Gift')
     and v_order.payment_status <> 'Confirmed' then
    raise exception 'payment_not_confirmed' using errcode = 'P0001';
  end if;

  if p_status = v_order.fulfillment_status then
    return;
  end if;

  update public.orders set fulfillment_status = p_status where id = p_order_id;

  insert into public.order_status_history (order_id, kind, from_status, to_status, changed_by)
  values (p_order_id, 'fulfillment', v_order.fulfillment_status, p_status, auth.uid());

  insert into public.admin_audit_log (actor, action, entity, entity_id, details)
  values (auth.uid(), 'fulfillment.update', 'order', p_order_id::text,
          jsonb_build_object('to', p_status));
end;
$$;

-- --- Admin: purge demonstration data before launch -----------------------
create or replace function public.purge_demo_data()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_orders int;
  v_products int;
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  delete from public.orders where is_demo;
  get diagnostics v_orders = row_count;
  delete from public.products where is_demo;
  get diagnostics v_products = row_count;
  insert into public.admin_audit_log (actor, action, entity, details)
  values (auth.uid(), 'demo.purge', 'system',
          jsonb_build_object('orders', v_orders, 'products', v_products));
  return jsonb_build_object('orders_deleted', v_orders, 'products_deleted', v_products);
end;
$$;

-- --- Grants ---------------------------------------------------------------
revoke all on function public.gen_order_reference() from public;
revoke all on function public.storefront_products() from public;
revoke all on function public.get_storefront_product(uuid) from public;
revoke all on function public.create_order(jsonb) from public;
revoke all on function public.admin_approve_payment(uuid) from public;
revoke all on function public.admin_reject_payment(uuid, text) from public;
revoke all on function public.admin_set_fulfillment(uuid, text) from public;
revoke all on function public.purge_demo_data() from public;

grant execute on function public.storefront_products() to anon, authenticated;
grant execute on function public.get_storefront_product(uuid) to anon, authenticated;
grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.admin_approve_payment(uuid) to authenticated;
grant execute on function public.admin_reject_payment(uuid, text) to authenticated;
grant execute on function public.admin_set_fulfillment(uuid, text) to authenticated;
grant execute on function public.purge_demo_data() to authenticated;
-- gen_order_reference is internal (used by create_order); no external grant.
