-- seed.sql — demonstration data for Secret Santa (Yeneta Academy).
-- Everything here is marked is_demo = true and can be removed in one call
-- with select public.purge_demo_data() before the real campaign launches.
--
-- Safety posture of the seed:
--   * store_settings.ordering_open = false  (no real orders until configured)
--   * payment methods carry DEMO details, enabled = false, configured = false
-- The administrator enables ordering and enters real Telebirr/CBE details
-- through the Settings page — no source changes required.

-- --- Categories -----------------------------------------------------------
insert into public.categories (name, slug, display_order) values
  ('Watches','watches',1),
  ('Perfumes','perfumes',2),
  ('Bracelets','bracelets',3),
  ('Necklaces','necklaces',4),
  ('Accessories','accessories',5),
  ('Chocolates','chocolates',6),
  ('Stationery','stationery',7),
  ('Keychains','keychains',8),
  ('Gift Sets','gift-sets',9)
on conflict (name) do nothing;

-- --- Products (demo catalogue) -------------------------------------------
insert into public.products (name, slug, description, category_id, price_minor, cost_minor, published, available, display_order, is_demo) values
  ('Nordic Minimalist Watch','nordic-minimalist-watch','A clean, understated timepiece with a brushed dial and slim profile. Its quiet design makes it a gift that is remembered long after the season.',(select id from public.categories where name='Watches'),125000,82000,true,true,1,true),
  ('Classic Leather Strap Watch','classic-leather-strap-watch','A timeless round-face watch on a soft stitched leather strap. Warm, classic and easy to wear with anything.',(select id from public.categories where name='Watches'),98000,61000,true,true,2,true),
  ('Winterbloom Eau de Parfum','winterbloom-eau-de-parfum','A delicate floral fragrance with notes of white jasmine and soft musk — bright, fresh and quietly festive.',(select id from public.categories where name='Perfumes'),85000,52000,true,true,3,true),
  ('Amber & Oud Travel Spray','amber-oud-travel-spray','A warm, woody travel-size scent in a refillable glass spray. Rich amber meets smooth oud for a cosy winter signature.',(select id from public.categories where name='Perfumes'),52000,31000,true,true,4,true),
  ('Woven Charm Bracelet','woven-charm-bracelet','A hand-woven cord bracelet finished with a small brushed-gold charm. Adjustable, light and effortless to layer.',(select id from public.categories where name='Bracelets'),26000,14000,true,true,5,true),
  ('Gold-Tone Cuff Bracelet','gold-tone-cuff-bracelet','A sleek open cuff with a softly polished finish. Minimal and elegant, it sits beautifully on its own or stacked.',(select id from public.categories where name='Bracelets'),39000,23000,true,true,6,true),
  ('Dainty Star Pendant','dainty-star-pendant','A fine chain necklace with a tiny faceted star pendant that catches the light. Quietly festive, never flashy.',(select id from public.categories where name='Necklaces'),41000,24000,true,true,7,true),
  ('Pearl Drop Necklace','pearl-drop-necklace','A single freshwater-style pearl on a delicate chain. Classic, graceful and suited to any occasion.',(select id from public.categories where name='Necklaces'),64000,40000,true,true,8,true),
  ('Silk Blend Scarf','silk-blend-scarf','A lightweight scarf in a muted seasonal palette. Soft to the touch and endlessly versatile across the colder months.',(select id from public.categories where name='Accessories'),47000,28000,true,true,9,true),
  ('Leather Card Holder','leather-card-holder','A slim, full-grain card holder that slips easily into a pocket. Practical, handsome and built to age well.',(select id from public.categories where name='Accessories'),35000,20000,true,true,10,true),
  ('Belgian Truffle Box','belgian-truffle-box','An assortment of smooth cocoa truffles in a keepsake box. A generous, shareable treat for the season.',(select id from public.categories where name='Chocolates'),54000,33000,true,true,11,true),
  ('Festive Cocoa Assortment','festive-cocoa-assortment','A curated mix of milk and dark chocolate pieces wrapped in festive foil. Simple, classic and always welcome.',(select id from public.categories where name='Chocolates'),32000,18000,true,true,12,true),
  ('Linen Hardcover Journal','linen-hardcover-journal','A linen-bound journal with thick, smooth pages and a ribbon marker. Made for lists, plans and quiet thoughts.',(select id from public.categories where name='Stationery'),29000,15000,true,true,13,true),
  ('Fountain Pen Set','fountain-pen-set','A balanced fountain pen with a spare cartridge set, presented in a slim case. A considered gift for anyone who writes.',(select id from public.categories where name='Stationery'),61000,38000,true,true,14,true),
  ('Brass Monogram Keychain','brass-monogram-keychain','A solid brass keychain with a clean, engravable face. Small, weighty and quietly premium.',(select id from public.categories where name='Keychains'),18000,9000,true,true,15,true),
  ('Leather Tassel Keychain','leather-tassel-keychain','A soft leather tassel keychain with a brushed clasp. A thoughtful finishing touch for keys or a bag.',(select id from public.categories where name='Keychains'),21000,11000,true,true,16,true),
  ('Cozy Winter Gift Set','cozy-winter-gift-set','A warming bundle of soft socks, a candle and a hot-cocoa sachet in a ribboned box. Everything needed for a slow winter evening.',(select id from public.categories where name='Gift Sets'),115000,72000,true,true,17,true),
  ('Self-Care Ritual Set','self-care-ritual-set','A gentle set of hand cream, lip balm and a mini candle, chosen for a calm, restorative moment. Beautifully boxed.',(select id from public.categories where name='Gift Sets'),89000,55000,true,true,18,true),
  ('Minimal Acetate Sunglasses','minimal-acetate-sunglasses','A refined acetate frame with a neutral tint. Understated shape, flattering fit and a soft protective pouch.',(select id from public.categories where name='Accessories'),56000,34000,true,true,19,true),
  ('Peppermint Bark Tin','peppermint-bark-tin','Crisp peppermint bark layered over smooth chocolate in a reusable tin. A bright, seasonal favourite.',(select id from public.categories where name='Chocolates'),24000,12000,true,true,20,true),
  ('Sport Silicone Watch','sport-silicone-watch','A lightweight silicone-strap watch. Currently marked unavailable to demonstrate the admin availability toggle.',(select id from public.categories where name='Watches'),72000,45000,true,false,21,true),
  ('Draft — Student Essentials Set','draft-student-essentials-set','An unpublished draft bundle used to demonstrate the publish / unpublish workflow in the admin dashboard.',(select id from public.categories where name='Gift Sets'),45000,27000,false,true,22,true)
on conflict (slug) do nothing;

-- --- Payment methods (DEMO details, disabled until configured) ------------
insert into public.payment_methods (method, account_holder, account_number, instructions, enabled, configured) values
  ('Telebirr','Yeneta Academy — Secret Santa (DEMO)','0900 000 000','Open Telebirr, choose Send Money, enter the number above, send the exact total, then upload your confirmation screenshot below.',false,false),
  ('CBE','Yeneta Academy — Secret Santa (DEMO)','1000 0000 0000 000','Transfer the exact total to the CBE account above via the CBE app, branch or CBE Birr, then upload your receipt and enter the transaction reference.',false,false)
on conflict (method) do nothing;

-- --- Store settings (singleton) ------------------------------------------
insert into public.store_settings (id, wrap_enabled, wrap_fee_minor, ordering_open, site_note) values
  (true, true, 0, false,
   'Gifts are delivered by hand within Yeneta Academy after payment is verified. There are no shipping fees.')
on conflict (id) do nothing;

-- --- Demo orders (dashboard demonstration) --------------------------------
do $$
declare v_oid uuid;
begin
  if exists (select 1 from public.orders where reference = 'SS-7F3K9Q') then return; end if;

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,message,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,is_demo,submitted_at)
  values ('SS-7F3K9Q','Hana Tesfaye','Grade 11','0912345678',false,true,'Merry Christmas! Hope this makes your week brighter.',true,'Telebirr','TB-883421905','telebirr-receipt.jpg',184320,65000,0,65000,'Pending','Pending Payment Verification',true,'2026-12-19T14:12:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='dainty-star-pendant'),'Dainty Star Pendant',41000,1),
    (v_oid,(select id from public.products where slug='peppermint-bark-tin'),'Peppermint Bark Tin',24000,1);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Lidya Bekele','Grade 11','Section B');

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,is_demo,submitted_at)
  values ('SS-2M8XJ4','Samuel Girma','Grade 12','+251911223344',true,true,true,'CBE','FT26C1A9KZ','cbe-transfer.pdf',266240,98000,0,98000,'Pending','Pending Payment Verification',true,'2026-12-19T16:40:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='classic-leather-strap-watch'),'Classic Leather Strap Watch',98000,1);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Abel Nega','Grade 10','Section A');

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,message,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,is_demo,submitted_at)
  values ('SS-QW5R2P','Mariam Ahmed','Grade 9','0923998877',true,false,'Enjoy! — A',true,'Telebirr','TB-774120388','payment.png',142000,83000,0,83000,'Confirmed','Preparing Gift',true,'2026-12-18T10:05:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='belgian-truffle-box'),'Belgian Truffle Box',54000,1),
    (v_oid,(select id from public.products where slug='linen-hardcover-journal'),'Linen Hardcover Journal',29000,1);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Sara Yohannes','Grade 9','Section C');

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,is_demo,submitted_at)
  values ('SS-H9N6TD','Daniel Fikre','Grade 10','0713445566',false,true,true,'CBE','FT26C7P2MX','cbe.jpg',203000,115000,0,115000,'Confirmed','Ready for Delivery',true,'2026-12-17T09:30:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='cozy-winter-gift-set'),'Cozy Winter Gift Set',115000,1);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Kalkidan Assefa','Grade 12','Section A');

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,is_demo,submitted_at)
  values ('SS-B3L8VK','Eyob Tadesse','Grade 11','0944556677',true,false,true,'Telebirr','TB-551200934','screenshot.png',98000,36000,0,36000,'Confirmed','Delivered',true,'2026-12-15T13:22:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='brass-monogram-keychain'),'Brass Monogram Keychain',18000,2);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Nahom Girum','Grade 11','Section B');

  insert into public.orders (reference,purchaser_name,purchaser_grade,purchaser_phone,reveal_purchaser,gift_wrap,same_recipient,payment_method,transaction_reference,receipt_file_name,receipt_file_size,subtotal_minor,wrap_fee_minor,total_minor,payment_status,fulfillment_status,rejection_reason,is_demo,submitted_at)
  values ('SS-K2F7W3','Bethlehem Solomon','Grade 12','0955667788',false,true,true,'CBE','FT26C3Q8LP','receipt.pdf',310000,52000,0,52000,'Rejected','Payment Rejected','The uploaded receipt amount did not match the order total.',true,'2026-12-16T18:00:00Z') returning id into v_oid;
  insert into public.order_items (order_id,product_id,product_name,unit_price_minor,quantity) values
    (v_oid,(select id from public.products where slug='amber-oud-travel-spray'),'Amber & Oud Travel Spray',52000,1);
  insert into public.order_recipients (order_id,order_item_id,full_name,grade,section) values (v_oid,null,'Yonatan Haile','Grade 9','Section D');
end $$;
