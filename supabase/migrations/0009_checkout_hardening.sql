-- 0009_checkout_hardening.sql
-- * The receipt referenced by an order must really exist in the private
--   receipts bucket, and may be attached to only one order.
-- * Optional expectedTotal: if the customer's displayed total no longer
--   matches the authoritative server total (prices changed), the order is
--   refused so they can review before paying a different amount.
-- * list_orphan_receipts(): admin helper to find uploads that never became
--   an order (deleted through the Storage API, which removes the file).

create unique index if not exists orders_receipt_path_key
  on public.orders (receipt_path) where receipt_path is not null;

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
  v_expected    integer := nullif(payload->>'expectedTotal', '')::integer;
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
      return jsonb_build_object('id', v_existing.id, 'reference', v_existing.reference,
        'total_minor', v_existing.total_minor, 'subtotal_minor', v_existing.subtotal_minor,
        'wrap_fee_minor', v_existing.wrap_fee_minor, 'idempotent', true);
    end if;
  end if;

  select * into v_settings from public.store_settings where id;
  if not coalesce(v_settings.ordering_open, false) then
    raise exception 'ordering_closed' using errcode = 'P0001';
  end if;

  select * into v_pm from public.payment_methods where method = v_method;
  if not found or not v_pm.enabled or not v_pm.configured then
    raise exception 'payment_method_unavailable' using errcode = 'P0001';
  end if;

  if v_grade is null or v_grade not in ('Grade 9','Grade 10','Grade 11','Grade 12') then
    raise exception 'invalid_grade' using errcode = 'P0001';
  end if;
  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'invalid_purchaser' using errcode = 'P0001';
  end if;
  -- Ethiopian mobile: optional +251/251/0 prefix, then 9 or 7, then 8 digits.
  if v_phone is null
     or regexp_replace(v_phone, '[\s\-()]', '', 'g') !~ '^(\+?251|0)?(9|7)[0-9]{8}$' then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;
  if v_txn is null or char_length(v_txn) < 4 or char_length(v_txn) > 60 then
    raise exception 'invalid_transaction_reference' using errcode = 'P0001';
  end if;
  if v_msg is not null and char_length(v_msg) > 280 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;

  -- The receipt must be a real object in the private bucket, used only once.
  if v_receipt_path is null then
    raise exception 'receipt_required' using errcode = 'P0001';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'receipts' and name = v_receipt_path) then
    raise exception 'receipt_not_found' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.orders where receipt_path = v_receipt_path) then
    raise exception 'receipt_already_used' using errcode = 'P0001';
  end if;

  if payload->'items' is null or jsonb_typeof(payload->'items') <> 'array'
     or jsonb_array_length(payload->'items') = 0 then
    raise exception 'empty_cart' using errcode = 'P0001';
  end if;
  if jsonb_array_length(payload->'items') > 30 then
    raise exception 'too_many_items' using errcode = 'P0001';
  end if;

  -- Lightweight abuse prevention: at most 5 orders per phone per 10 minutes.
  if (select count(*) from public.orders
        where purchaser_phone = v_phone
          and submitted_at > now() - interval '10 minutes') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Wrapping fee comes from settings, never from the client.
  v_wrap := v_wrap and coalesce(v_settings.wrap_enabled, false);
  if v_wrap then v_wrapfee := v_settings.wrap_fee_minor; else v_wrapfee := 0; end if;

  v_ref := public.gen_order_reference();

  insert into public.orders (
    reference, purchaser_name, purchaser_grade, purchaser_phone,
    reveal_purchaser, gift_wrap, message, same_recipient,
    payment_method, transaction_reference, receipt_path, receipt_file_name,
    receipt_file_size, subtotal_minor, wrap_fee_minor, total_minor, idempotency_key)
  values (
    v_ref, v_name, v_grade, v_phone, v_reveal, v_wrap, v_msg, v_same,
    v_method, v_txn, v_receipt_path, left(v_receipt_name, 200), v_receipt_size,
    0, v_wrapfee, 0, v_idem)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'invalid_quantity' using errcode = 'P0001';
    end if;

    -- Authoritative price + availability from the database.
    select * into v_product from public.products
      where id = (v_item->>'productId')::uuid and published and available;
    if not found then
      raise exception 'product_unavailable:%', coalesce(v_item->>'productId', '?')
        using errcode = 'P0001';
    end if;

    insert into public.order_items (order_id, product_id, product_name, unit_price_minor, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price_minor, v_qty)
    returning id into v_item_id;

    v_subtotal := v_subtotal + (v_product.price_minor * v_qty);

    if not v_same then
      v_rcpt := v_item->'recipient';
      if v_rcpt is null or char_length(btrim(coalesce(v_rcpt->>'fullName', ''))) < 2 then
        raise exception 'recipient_required' using errcode = 'P0001';
      end if;
      insert into public.order_recipients (order_id, order_item_id, full_name, grade, section)
      values (v_order_id, v_item_id, btrim(v_rcpt->>'fullName'), v_rcpt->>'grade',
              nullif(left(btrim(coalesce(v_rcpt->>'section', '')), 40), ''));
    end if;
  end loop;

  if v_same then v_rcpt := payload->'primaryRecipient';
  else v_rcpt := payload->'items'->0->'recipient'; end if;
  if v_rcpt is null or char_length(btrim(coalesce(v_rcpt->>'fullName', ''))) < 2 then
    raise exception 'recipient_required' using errcode = 'P0001';
  end if;
  insert into public.order_recipients (order_id, order_item_id, full_name, grade, section)
  values (v_order_id, null, btrim(v_rcpt->>'fullName'), v_rcpt->>'grade',
          nullif(left(btrim(coalesce(v_rcpt->>'section', '')), 40), ''));

  v_total := v_subtotal + v_wrapfee;

  -- Prices changed since the customer reviewed their order: refuse (rolls back).
  if v_expected is not null and v_expected <> v_total then
    raise exception 'total_mismatch:%', v_total using errcode = 'P0001';
  end if;

  update public.orders set subtotal_minor = v_subtotal, total_minor = v_total
    where id = v_order_id;

  insert into public.order_status_history (order_id, kind, from_status, to_status, note)
  values (v_order_id, 'fulfillment', null, 'Pending Payment Verification', 'Order submitted');

  return jsonb_build_object('id', v_order_id, 'reference', v_ref,
    'subtotal_minor', v_subtotal, 'wrap_fee_minor', v_wrapfee,
    'total_minor', v_total, 'idempotent', false);
end;
$$;

revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;

-- --- Orphaned receipt discovery (admin only) -------------------------------
create or replace function public.list_orphan_receipts(p_older_than_hours int default 24)
returns setof text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'not_authorized' using errcode = '42501';
  end if;
  return query
    select o.name
    from storage.objects o
    where o.bucket_id = 'receipts'
      and o.created_at < now() - make_interval(hours => greatest(p_older_than_hours, 1))
      and not exists (select 1 from public.orders ord where ord.receipt_path = o.name)
    order by o.created_at;
end;
$$;

revoke all on function public.list_orphan_receipts(int) from public;
grant execute on function public.list_orphan_receipts(int) to authenticated;
