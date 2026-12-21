-- End-of-season personal-data deletion (see README → Privacy & data retention).
--
-- Run in Supabase dashboard → SQL Editor once every gift has been delivered and
-- any refunds are settled. Export a CSV from /admin/orders first ONLY if the
-- club needs a record; store it securely and delete it when no longer needed.
--
-- Step 1 — preview what will be deleted.
select payment_status, fulfillment_status, count(*), sum(total_minor) / 100.0 as total_etb
from public.orders
group by 1, 2
order by 1, 2;

-- Step 2 — delete all orders (items, recipients, payment verifications and
-- status history cascade). Uncomment to run. THIS CANNOT BE UNDONE.
-- delete from public.orders;

-- Step 3 — trim the audit log of entries that reference deleted orders.
-- delete from public.admin_audit_log where entity = 'order';

-- Step 4 — receipt FILES are not deleted by SQL (Supabase Storage only allows
-- deletion through its API). After step 2 every receipt is unreferenced:
-- open /admin/settings → Maintenance → "Clean up receipts", which deletes
-- receipt files not linked to any order. Then confirm the bucket is empty:
select count(*) as remaining_receipt_files
from storage.objects
where bucket_id = 'receipts';
