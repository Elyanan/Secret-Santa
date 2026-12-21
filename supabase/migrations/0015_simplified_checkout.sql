-- 0015 — Simplified checkout
--
-- * The transaction reference is no longer requested at checkout: the
--   administrator verifies payments from the uploaded receipt. The column
--   becomes optional (older orders keep theirs; the duplicate-reference guard
--   in admin_approve_payment ignores NULLs).
-- * Gift recipients are no longer collected — the recipient stays anonymous.
--   create_order ignores any recipient data; order_recipients is kept only for
--   historical rows.
-- * Purchasers in Grade 9 must give their section (used to find them for
--   delivery); other grades are not asked.

alter table public.orders alter column transaction_reference drop not null;

alter table public.orders
  add column if not exists purchaser_section text
  check (purchaser_section is null or char_length(purchaser_section) between 1 and 40);

create or replace function public.create_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_idem        text := nullif(payload->>'idempotency_key', '');
  v_existing    public.orders%rowtype;
  v_settings    public.store_settings%rowtype;
  v_method      text := payload->>'paymentMethod';
  v_pm          public.payment_methods%rowtype;
  v_wrap        boolean := coalesce((payload->>'giftWrap')::boolean, false);
  v_reveal      boolean := coalesce((payload->>'revealPurchaser')::boolean, false);
  v_name        text := btrim(payload->'purchaser'->>'fullName');
  v_grade       text := payload->'purchaser'->>'grade';
  v_section     text := nullif(btrim(coalesce(payload->'purchaser'->>'section', '')), '');
  v_phone       text := btrim(payload->'purchaser'->>'phone');
  v_msg         text := nullif(btrim(payload->>'message'), '');
  v_txn         text := nullif(btrim(coalesce(payload->>'transactionReference', '')), '');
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
begin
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
  -- Section is asked only of Grade 9 purchasers, and required for them.
  if v_grade = 'Grade 9' then
    if v_section is null then
      raise exception 'section_required' using errcode = 'P0001';
    end if;
    if char_length(v_section) > 40 then
      raise exception 'invalid_section' using errcode = 'P0001';
    end if;
  else
    v_section := null;
  end if;
  if v_name is null or char_length(v_name) < 2 or char_length(v_name) > 80 then
    raise exception 'invalid_purchaser' using errcode = 'P0001';
  end if;
  if v_phone is null
     or regexp_replace(v_phone, '[\s\-()]', '', 'g') !~ '^(\+?251|0)?(9|7)[0-9]{8}$' then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;
  -- Optional; kept for API compatibility.
  if v_txn is not null and char_length(v_txn) > 60 then
    raise exception 'invalid_transaction_reference' using errcode = 'P0001';
  end if;
  if v_msg is not null and char_length(v_msg) > 280 then
    raise exception 'message_too_long' using errcode = 'P0001';
  end if;

  if v_receipt_path is null then
    raise exception 'receipt_required' using errcode = 'P0001';
  end if;
  if not public.receipt_object_ok(v_receipt_path) then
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

  if (select count(*) from public.orders
        where purchaser_phone = v_phone and submitted_at > now() - interval '10 minutes') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  v_wrap := v_wrap and coalesce(v_settings.wrap_enabled, false);
  if v_wrap then v_wrapfee := v_settings.wrap_fee_minor; else v_wrapfee := 0; end if;

  v_ref := public.gen_order_reference();

  insert into public.orders (
    reference, purchaser_name, purchaser_grade, purchaser_section, purchaser_phone,
    reveal_purchaser, gift_wrap, message, same_recipient,
    payment_method, transaction_reference, receipt_path, receipt_file_name,
    receipt_file_size, subtotal_minor, wrap_fee_minor, total_minor, idempotency_key)
  values (
    v_ref, v_name, v_grade, v_section, v_phone, v_reveal, v_wrap, v_msg, true,
    v_method, v_txn, v_receipt_path, left(v_receipt_name, 200), v_receipt_size,
    0, v_wrapfee, 0, v_idem)
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := coalesce((v_item->>'quantity')::integer, 0);
    if v_qty < 1 or v_qty > 99 then
      raise exception 'invalid_quantity' using errcode = 'P0001';
    end if;
    select * into v_product from public.products
      where id = (v_item->>'productId')::uuid and published and available;
    if not found then
      raise exception 'product_unavailable:%', coalesce(v_item->>'productId', '?') using errcode = 'P0001';
    end if;
    insert into public.order_items (order_id, product_id, product_name, unit_price_minor, quantity)
    values (v_order_id, v_product.id, v_product.name, v_product.price_minor, v_qty);
    v_subtotal := v_subtotal + (v_product.price_minor * v_qty);
  end loop;

  v_total := v_subtotal + v_wrapfee;

  if v_expected is not null and v_expected <> v_total then
    raise exception 'total_mismatch:%', v_total using errcode = 'P0001';
  end if;

  update public.orders set subtotal_minor = v_subtotal, total_minor = v_total where id = v_order_id;

  insert into public.order_status_history (order_id, kind, from_status, to_status, note)
  values (v_order_id, 'fulfillment', null, 'Pending Payment Verification', 'Order submitted');

  return jsonb_build_object('id', v_order_id, 'reference', v_ref,
    'subtotal_minor', v_subtotal, 'wrap_fee_minor', v_wrapfee, 'total_minor', v_total, 'idempotent', false);
end;
$function$;

-- create or replace keeps existing grants; restate them explicitly.
revoke all on function public.create_order(jsonb) from public;
grant execute on function public.create_order(jsonb) to anon, authenticated;
