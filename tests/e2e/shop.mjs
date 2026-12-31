/**
 * End-to-end checks of the whole shop in a real browser, against the local
 * stand-in (never the live project).
 *
 *   npm run local:db              (terminal 1)
 *   npm run local:build && npm run local:start   (terminal 2)
 *   npm run test:e2e
 *
 * Needs Google Chrome. Screenshots go to E2E_SHOTS if it is set.
 */
import { randomFillSync, randomUUID } from "node:crypto";
import { deflateSync } from "node:zlib";
import { chromium } from "playwright-core";

const BASE = process.env.E2E_BASE ?? "http://localhost:3200";
const API = "http://127.0.0.1:54999";
const SHOTS = process.env.E2E_SHOTS;
const only = process.argv[2];
let failed = 0;

const check = (ok, name, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "  ok  " : " FAIL "} ${name}${ok ? "" : `  ${detail}`}`);
};
const post = (path, body) =>
  fetch(API + path, { method: "POST", body: JSON.stringify(body) }).then((r) => r.json());
const sql = (q, params) => post("/__test/sql", { sql: q, params });

/** A real PNG, optionally padded with noise to be several megabytes. */
function png(width = 40, height = 60) {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (b) => (b.reduce((c, x) => table[(c ^ x) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 3 + 1) * height);
  randomFillSync(raw);
  for (let i = 0; i < raw.length; i += width * 3 + 1) raw[i] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(raw, { level: 1 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const receiptFile = (size) => ({ name: "receipt.png", mimeType: "image/png", buffer: png(...(size ?? [])) });

const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" },
);

async function open(path, { width = 1280, height = 900, reduced = false, cart } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width < 700,
    hasTouch: width < 700,
    reducedMotion: reduced ? "reduce" : "no-preference",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  if (cart) {
    const { products } = await (await fetch(`${BASE}/api/catalog`)).json();
    const items = Object.entries(cart).map(([slug, quantity]) => ({ product: products.find((p) => p.slug === slug), quantity }));
    await context.addInitScript((v) => {
      if (!sessionStorage.getItem("seeded")) localStorage.setItem("ss-cart-v1", v);
      sessionStorage.setItem("seeded", "1");
    }, JSON.stringify(items));
  }
  const page = await context.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && !/status of (4|5)\d\d/.test(m.text()) && page.errors.push(m.text()));
  await page.goto(BASE + path, { waitUntil: "load" });
  page.shot = async (name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: "jpeg", quality: 82 });
  page.finish = async (name) => {
    check(page.errors.length === 0, `${name}: no browser errors`, page.errors.join(" | "));
    await context.close();
  };
  return page;
}
const badge = (page) => page.locator("header [data-cart-target]").innerText();
const addButton = (page, name) => page.getByRole("button", { name: `Add ${name} to cart` });
const cartDialog = (page) => page.getByRole("dialog", { name: "Shopping cart" });

async function fillCheckout(page, { method = "Telebirr", receipt = receiptFile(), phone = "0911 000 222" } = {}) {
  await page.getByLabel("Full name").fill("Test Student");
  await page.getByLabel("Grade").selectOption("Grade 9");
  await page.getByLabel("Section").fill("9B");
  await page.getByLabel("Phone number").fill(phone);
  await page.locator(`input[name="payment-method"][value="${method}"]`).check({ force: true });
  if (receipt) {
    await page.locator('input[type="file"]').setInputFiles(receipt);
    await page.getByText("ready to send").waitFor({ timeout: 15000 });
  }
}
const review = (page) => page.getByRole("button", { name: /^Review order/ }).click();
const place = (page) => page.getByRole("button", { name: /^(Place order|Try again)$/ }).click();

const suites = {
  async shopping() {
    const page = await open("/");
    check((await page.locator("#gifts article").count()) === 20, "homepage lists all 20 available gifts");
    check((await page.locator("text=Sport Silicone Watch").count()) === 0, "unavailable product is not listed");
    check((await page.locator(".flake").count()) > 0 && (await page.locator(".lights-a").count()) > 0, "snow and lights are present");

    await addButton(page, "Nordic Minimalist Watch").click();
    check((await badge(page)) === "1", "cart badge updates immediately", await badge(page));
    check((await page.locator("body > img[aria-hidden]").count()) === 1, "a picture flies to the cart");
    await page.waitForTimeout(350);
    await page.shot("fly-to-cart");
    await page.getByText("Added to your cart").waitFor();
    await page.waitForTimeout(1300);
    check((await page.locator("body > img[aria-hidden]").count()) === 0, "the flying picture is removed");

    for (let i = 0; i < 12; i++) await addButton(page, "Belgian Truffle Box").click({ delay: 0 });
    check((await badge(page)) === "13", "12 rapid clicks add exactly 12", await badge(page));

    await page.getByRole("button", { name: "Belgian Truffle Box", exact: true }).click();
    const details = page.getByRole("dialog", { name: "Belgian Truffle Box" });
    await details.waitFor();
    await details.getByRole("button", { name: "Increase quantity" }).click();
    await details.getByRole("button", { name: "Add to cart" }).click();
    check((await badge(page)) === "15", "adding 2 from the details dialog", await badge(page));
    await page.keyboard.press("Escape");
    await details.waitFor({ state: "detached" });
    check(true, "Escape closes the dialog");

    await page.getByRole("button", { name: /^Open cart/ }).click();
    const cart = cartDialog(page);
    await cart.getByText("Add Christmas gift wrapping").waitFor();
    const total = () => cart.getByTestId("cart-total").innerText();
    // 1 x 1,250 + 14 x 540
    check((await total()) === "ETB 8,810.00", "cart total", await total());
    await cart.getByRole("switch").check({ force: true });
    check((await total()) === "ETB 8,880.00", "wrapping adds exactly 70 ETB at once", await total());
    await page.waitForTimeout(400);
    await page.shot("cart-wrapped");
    await cart.getByRole("switch").uncheck({ force: true });
    check((await total()) === "ETB 8,810.00", "removing it takes the 70 ETB off", await total());
    await cart.getByRole("button", { name: "Decrease quantity" }).last().click();
    check((await total()) === "ETB 8,270.00", "quantity change updates the total", await total());
    await cart.getByRole("button", { name: "Remove Belgian Truffle Box" }).click();
    check((await total()) === "ETB 1,250.00", "removing an item", await total());
    await cart.getByRole("switch").check({ force: true });
    await cart.getByRole("link", { name: "Go to checkout" }).click();
    await page.waitForURL("**/checkout");
    check((await page.getByTestId("order-total").first().textContent()) === "ETB 1,320.00", "wrapping choice carries into checkout");
    await page.reload();
    await page.getByLabel("Full name").waitFor();
    check(await page.getByRole("switch").isChecked(), "and survives a reload");
    await page.finish("shopping");
  },

  async surprise() {
    const page = await open("/");
    const button = page.getByRole("button", { name: /^Surprise Me/ });
    check((await button.count()) === 0, "Surprise Me stays hidden in the hero");
    await page.locator("#gifts").scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector("#gifts article:nth-of-type(1)").scrollIntoView({ block: "center", behavior: "instant" }));
    await button.waitFor();
    await button.click();
    await page.waitForTimeout(380);
    await page.shot("surprise-reveal");
    const again = page.getByRole("button", { name: "Surprise me again" });
    const seen = [];
    for (let i = 0; i < 20; i++) {
      if (i) await again.click();
      seen.push(await page.locator('[role="dialog"] h2').innerText());
    }
    check(new Set(seen).size === 20, "20 surprises show 20 different gifts", String(new Set(seen).size));
    check(!seen.includes("Sport Silicone Watch"), "never an unavailable gift");
    check((await page.getByRole("button", { name: /^Surprise Me: / }).count()) === 0, "floating button hides behind a dialog");
    check((await page.evaluate(() => localStorage.getItem("ss-cart-v1"))) === "[]", "nothing is added to the cart by itself");
    await page.finish("surprise");
  },

  async order() {
    // Counted by phone number, so suites can run side by side.
    const mine = "select * from orders where replace(purchaser_phone, ' ', '') = '0911000222' order by submitted_at desc";
    const before = (await sql(mine)).length;
    const page = await open("/checkout", { cart: { "leather-card-holder": 2 } });
    for (const text of ["telebirr", "Commercial Bank of Ethiopia", "0911223344", "1234567890123"]) {
      const shown = page.getByText(text, { exact: false }).first().waitFor({ timeout: 5000 });
      check(await shown.then(() => true, () => false), `payment details visible without a click: ${text}`);
    }
    check((await page.getByRole("button", { name: /^Copy/ }).count()) === 2, "each account has a copy button");
    await page.getByRole("button", { name: "Copy CBE account number" }).click();
    check((await page.evaluate(() => navigator.clipboard.readText())) === "1234567890123", "copy puts the number on the clipboard");
    check(!(await page.getByRole("switch").isChecked()), "wrapping is off by default");

    await review(page);
    await page.waitForTimeout(300);
    check((await page.locator('[role="alert"]').count()) >= 5, "an empty form explains every missing field");
    check((await page.getByRole("dialog", { name: "Review your order" }).count()) === 0, "and does not continue");

    const file = page.locator('input[type="file"]');
    await file.setInputFiles({ name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("hi") });
    check(await page.getByText("Please upload a JPG, JPEG, PNG or PDF file.").isVisible(), "wrong receipt type is refused");
    await file.setInputFiles({ name: "big.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(5 * 1024 * 1024) });
    check(await page.getByText("That PDF is too large").isVisible(), "oversized PDF is refused");

    const big = receiptFile([1500, 1500]);
    check(big.buffer.length > 5_000_000, "test photo is over 5 MB", String(big.buffer.length));
    await fillCheckout(page, { method: "CBE", receipt: big });
    const shown = await page.getByText("ready to send").innerText();
    check(/KB|[0-3]\.\d MB/.test(shown), "a large photo is shrunk before upload", shown);
    await page.getByRole("switch").check({ force: true });
    await page.locator('input[value="CBE"]').scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await page.shot("payment-cards");
    await review(page);
    const dialog = page.getByRole("dialog", { name: "Review your order" });
    await dialog.waitFor();
    check((await dialog.innerText()).includes("ETB 770.00"), "review shows 700 + 70 ETB");
    await page.waitForTimeout(400);
    await page.shot("review");

    // Double tap on "Place order".
    await dialog.getByRole("button", { name: "Place order" }).evaluate((b) => (b.click(), b.click()));
    await page.waitForURL("**/order/**", { timeout: 20000 });
    await page.getByRole("heading", { name: /Ho Ho Ho/ }).waitFor();
    await page.waitForTimeout(900);
    await page.shot("confirmation-burst");
    await page.waitForTimeout(1500);
    await page.shot("confirmation");
    const text = await page.locator("main").innerText();
    check(text.includes("ETB 770.00") && text.includes("ETB 70.00"), "confirmation shows the total and the wrapping line");
    check(text.includes("waiting to be verified") && !/amount paid|payment verified/i.test(text), "status is pending, never verified");
    const rows = await sql(mine);
    check(rows.length === before + 1, "a double tap creates one order", String(rows.length - before));
    const o = rows[0];
    check(o.gift_wrap && o.wrap_fee_minor === 7000 && o.total_minor === 77000 && o.payment_status === "Pending", "database has the wrapping, fee and total");
    check(o.payment_method === "CBE" && o.purchaser_section === "9B" && text.includes(o.reference), "method, section and reference match");
    check((await page.evaluate(() => localStorage.getItem("ss-cart-v1"))) === "[]", "cart is emptied");
    await page.goto(`${BASE}/order/SS-FAKE-1234`);
    await page.getByText("We can’t show that order here").waitFor();
    check((await page.getByText("Ho Ho Ho").count()) === 0, "a made-up reference shows no success");
    await page.finish("order");
  },

  async failures() {
    const count = async () =>
      (await sql("select count(*)::int c from orders where purchaser_phone ~ '911000(333|444)$'"))[0].c;
    let page = await open("/checkout", { cart: { "fountain-pen-set": 1 } });
    await fillCheckout(page, { phone: "0911000333" });
    const before = await count();
    await review(page);
    await post("/__test/fail", { match: "create_order", status: 500 });
    await place(page);
    await page.getByText("Something went wrong while placing your order").waitFor();
    check((await count()) === before && !page.url().includes("/order/"), "a failed order shows an error, not success");
    check((await page.evaluate(() => JSON.parse(localStorage.getItem("ss-cart-v1")).length)) === 1, "the cart is kept after a failure");

    await post("/__test/fail", { match: "create_order", after: true });
    await place(page);
    await page.getByText("Something went wrong while placing your order").waitFor();
    check((await count()) === before + 1, "order saved but the reply was lost");
    await page.waitForTimeout(200);
    await place(page);
    await page.waitForURL("**/order/**");
    await page.getByText("Ho Ho Ho").waitFor();
    check((await count()) === before + 1, "trying again finds that order instead of duplicating it");
    await page.finish("failures");

    page = await open("/checkout", { cart: { "pearl-drop-necklace": 1, "silk-blend-scarf": 1 } });
    await fillCheckout(page, { phone: "0911000444" });
    await review(page);
    await sql("update products set available = false where slug = 'pearl-drop-necklace'");
    await place(page);
    await page.getByText("no longer available").first().waitFor();
    check((await count()) === before + 1, "an item that sold out meanwhile blocks the order");
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("ss-cart-v1")).length === 1);
    check(true, "and is taken out of the cart with a notice");
    await sql("update products set available = true where slug = 'pearl-drop-necklace'");

    await sql("update products set price_minor = 50000 where slug = 'silk-blend-scarf'");
    await review(page);
    await place(page);
    await page.getByText("Prices have changed").waitFor();
    await page.getByRole("button", { name: "Review order, ETB 500.00" }).waitFor();
    check((await count()) === before + 1, "a price change is shown before anything is ordered");
    await sql("update products set price_minor = 47000 where slug = 'silk-blend-scarf'");
    await page.finish("changes");
  },

  async admin() {
    const page = await open("/admin/products");
    check(page.url().includes("/admin/login"), "admin pages need a sign-in");
    await page.getByLabel("Email").fill("admin@local.test");
    await page.getByLabel("Password").fill("local-test-only");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/admin/products", { timeout: 20000 });
    const remove = async (name) => {
      await page.getByRole("button", { name: `Delete ${name}` }).first().click();
      const d = page.getByRole("alertdialog");
      await d.waitFor();
      return d;
    };
    const exists = async (slug) => (await sql("select archived_at from products where slug = $1", [slug]))[0];

    let d = await remove("Peppermint Bark Tin");
    await page.waitForTimeout(350);
    await page.shot("admin-delete");
    check((await d.innerText()).includes("Delete Peppermint Bark Tin?"), "confirmation names the product");
    await d.getByRole("button", { name: "Cancel" }).click();
    await d.waitFor({ state: "detached" });
    check(!!(await exists("peppermint-bark-tin")), "cancel deletes nothing");

    d = await remove("Peppermint Bark Tin");
    await d.getByRole("button", { name: "Delete product" }).evaluate((b) => (b.click(), b.click()));
    await page.getByText("Peppermint Bark Tin was deleted.").waitFor();
    check(!(await exists("peppermint-bark-tin")), "an unordered product is deleted for good");
    check((await page.getByRole("button", { name: "Delete Peppermint Bark Tin" }).count()) === 0, "list updates straight away");

    d = await remove("Leather Tassel Keychain");
    const id = (await sql("select id from products where slug = 'leather-tassel-keychain'"))[0].id;
    await sql(`with o as (insert into orders (reference, purchaser_name, purchaser_grade, purchaser_phone, payment_method, receipt_path, subtotal_minor, total_minor, gift_wrap, wrap_fee_minor)
      values ('SS-HIST-' || floor(random()*9000+1000), 'Past Student', 'Grade 12', '0911000555', 'CBE', '2026-12/' || gen_random_uuid() || '.jpg', 21000, 28000, true, 7000) returning id)
      insert into order_items (order_id, product_id, product_name, unit_price_minor, quantity) select id, $1, 'Leather Tassel Keychain', 21000, 1 from o`, [id]);
    await d.getByRole("button", { name: "Delete product" }).click();
    await page.getByText("part of past orders").waitFor();
    check(!!(await exists("leather-tassel-keychain")).archived_at, "an ordered product is archived instead");
    check((await sql("select 1 from order_items where product_id = $1", [id])).length === 1, "and its order keeps the item");

    await page.goto(`${BASE}/admin/orders`);
    await page.getByText("Past Student").first().waitFor();
    await page.locator("tr", { hasText: "Past Student" }).first().click();
    await page.getByText("Wrap this gift").waitFor();
    await page.waitForTimeout(350);
    await page.shot("admin-order");
    check(true, "admin order details show the wrapping");
    await page.goto(BASE, { waitUntil: "load" });
    await page.reload({ waitUntil: "load" });
    const names = await page.locator("#gifts article h3").allInnerTexts();
    check(!names.includes("Peppermint Bark Tin") && !names.includes("Leather Tassel Keychain"), "both are gone from the shop at once", names.join());
    await page.finish("admin");

    const rpc = (headers) => fetch(`${API}/rest/v1/rpc/admin_delete_product`, { method: "POST", headers, body: JSON.stringify({ p_product_id: id }) });
    check((await rpc({})).status === 403, "visitors cannot call the delete function");
    const token = (await post("/auth/v1/token", { email: "outsider@local.test", password: "local-test-only" })).access_token;
    check((await rpc({ authorization: `Bearer ${token}` })).status === 403, "neither can a signed-in non-admin");
    check((await fetch(`${BASE}/api/admin/revalidate`, { method: "POST" })).status === 403, "nor refresh the shop cache");
    const adminToken = (await post("/auth/v1/token", { email: "admin@local.test", password: "local-test-only" })).access_token;
    const direct = await fetch(`${API}/rest/v1/products?id=eq.${id}`, { method: "DELETE", headers: { authorization: `Bearer ${adminToken}` } });
    check(direct.status === 403, "even an admin cannot bypass it with a direct delete", String(direct.status));
  },

  async photos() {
    // Three real uploads for one gift, one for another.
    const token = (await post("/auth/v1/token", { email: "admin@local.test", password: "local-test-only" })).access_token;
    const headers = { authorization: `Bearer ${token}` };
    const give = async (slug, count) => {
      const [{ id }] = await sql("select id from products where slug = $1", [slug]);
      for (let i = 0; i < count; i++) {
        const path = `${id}/${randomUUID()}.png`;
        const up = await fetch(`${API}/storage/v1/object/product-images/${path}`, { method: "POST", headers: { ...headers, "content-type": "image/png" }, body: png(80, 100) });
        if (!up.ok) throw new Error(`upload: ${await up.text()}`);
        await sql("insert into product_images (product_id, storage_path, is_primary, display_order) values ($1, $2, $3, $4)", [id, path, i === 0, i]);
      }
    };
    await give("dainty-star-pendant", 3);
    await give("silk-blend-scarf", 1);
    // Refresh the cached homepage the way the admin pages do.
    const admin = await open("/admin/login");
    await admin.getByLabel("Email").fill("admin@local.test");
    await admin.getByLabel("Password").fill("local-test-only");
    await admin.getByRole("button", { name: "Sign in" }).click();
    await admin.waitForURL((u) => !u.pathname.includes("login"), { timeout: 20000 });
    check(await admin.evaluate(() => fetch("/api/admin/revalidate", { method: "POST" }).then((x) => x.ok)), "the shop is refreshed");
    await admin.finish("sign-in");
    const at = (track) => track.evaluate((e) => e.scrollLeft / e.clientWidth);
    const reach = async (page, track, want, name) => {
      const h = await track.elementHandle();
      const ok = await page.waitForFunction(([e, n]) => Math.abs(e.scrollLeft / e.clientWidth - n) < 0.02, [h, want], { timeout: 5000 }).then(() => true, () => false);
      check(ok, name, String(await at(track)));
    };

    let page = await open("/");
    let card = page.locator("#gifts article", { hasText: "Dainty Star Pendant" });
    let track = card.locator("[data-photo-track]");
    check((await page.locator("#gifts [data-photo-track]").count()) === 1, "only the gift with several photos scrolls");
    await card.scrollIntoViewIfNeeded();
    await card.hover();
    const next = card.getByRole("button", { name: "Next photo" });
    await next.click();
    await reach(page, track, 1, "the arrow shows the second photo");
    check((await page.getByRole("dialog").count()) === 0, "without opening the details");
    await page.waitForTimeout(300);
    await page.shot("photos-card");
    await next.evaluate((b) => (b.click(), b.click()));
    await reach(page, track, 0, "two quick clicks go two photos on, back to the first");
    await track.click();
    const details = page.getByRole("dialog", { name: "Dainty Star Pendant" });
    await details.waitFor();
    check(true, "clicking a photo opens the details");
    track = details.locator("[data-photo-track]");
    await details.getByRole("button", { name: "Previous photo" }).click();
    await reach(page, track, 2, "the details dialog scrolls through them too");
    await page.waitForTimeout(400);
    await page.shot("photos-details");
    await page.finish("photos");

    page = await open("/", { width: 390, height: 800 });
    card = page.locator("#gifts article", { hasText: "Dainty Star Pendant" });
    track = card.locator("[data-photo-track]");
    await track.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.waitForTimeout(700);
    const cdp = await page.context().newCDPSession(page);
    const swipe = async (dx, dy) => {
      const box = await track.boundingBox();
      const x = box.x + box.width * (dx ? 0.85 : 0.5);
      const y = box.y + box.height / 2;
      const touch = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", [{ x, y }]);
      for (let i = 1; i <= 12; i++) {
        await touch("touchMove", [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }]);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd", []);
    };
    await swipe(-120, 0);
    await reach(page, track, 1, "phone: a swipe moves to the next photo");
    check((await page.getByRole("dialog").count()) === 0, "phone: a swipe does not open the details");
    await page.shot("photos-phone");
    const y = await page.evaluate(() => scrollY);
    await swipe(0, -200);
    await page.waitForTimeout(800); // let the momentum end, or the tap only stops it
    check((await page.evaluate(() => scrollY)) > y + 100, "phone: the page still scrolls up and down from a photo");
    await track.tap();
    await page.getByRole("dialog", { name: "Dainty Star Pendant" }).waitFor();
    check(true, "phone: a tap opens the details");
    await page.waitForTimeout(400);
    await page.shot("photos-phone-details");
    await page.finish("photos on a phone");
  },

  async categories() {
    const page = await open("/admin/categories");
    await page.getByLabel("Email").fill("admin@local.test");
    await page.getByLabel("Password").fill("local-test-only");
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/admin/categories", { timeout: 20000 });
    const names = async () => (await sql("select name from categories order by display_order, name")).map((c) => c.name);
    const inCategory = async (name) => (await sql("select count(*)::int c from products p join categories c on c.id = p.category_id where c.name = $1", [name]))[0].c;
    const button = (name) => page.getByRole("button", { name, exact: true });
    await button("Rename Watches").waitFor();
    await page.shot("admin-categories");

    const watches = await inCategory("Watches");
    await button("Rename Watches").click();
    let form = page.getByRole("dialog", { name: "Rename category" });
    await form.getByLabel("Name").fill("perfumes");
    await form.getByRole("button", { name: "Save name" }).click();
    check(await form.getByText("There is already a category with that name").isVisible(), "a name already in use is refused");
    await form.getByLabel("Name").fill("Timepieces");
    await form.getByRole("button", { name: "Save name" }).click();
    await button("Rename Timepieces").waitFor();
    check((await inCategory("Timepieces")) === watches && watches > 0, "renaming keeps the products");

    await button("Add category").click();
    form = page.getByRole("dialog", { name: "Add category" });
    await form.getByRole("button", { name: "Add category" }).click();
    check(await form.getByText("Enter a category name").isVisible(), "an empty name is refused");
    await form.getByLabel("Name").fill("Toys");
    await form.getByRole("button", { name: "Add category" }).evaluate((b) => (b.click(), b.click()));
    await button("Rename Toys").waitFor();
    check((await names()).filter((n) => n === "Toys").length === 1 && (await names()).at(-1) === "Toys", "a new category is added once, at the end");
    check(await button("Move Toys down").isDisabled(), "the last one cannot move further down");

    await button("Move Perfumes up").click();
    await page.waitForFunction(() => document.querySelector("main li p").textContent === "Perfumes");
    check((await names()).slice(0, 2).join() === "Perfumes,Timepieces", "moving up changes the order", (await names()).join());

    // Client-side navigation: the product form must know the new names at once.
    await page.getByRole("link", { name: "Products", exact: true }).click();
    await page.getByRole("button", { name: "Edit Nordic Minimalist Watch" }).first().click();
    const select = page.getByRole("dialog", { name: "Edit product" }).getByLabel("Category");
    check((await select.inputValue()) === "Timepieces" && (await select.innerText()).includes("Toys"), "the product form offers the edited categories");
    await select.selectOption("Toys");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Product saved.").waitFor();
    check((await inCategory("Toys")) === 1, "a product can be put in a new category");
    await page.getByRole("link", { name: "Categories", exact: true }).click();

    const keychains = await inCategory("Keychains");
    const accessories = await inCategory("Accessories");
    await button("Delete Keychains").click();
    const d = page.getByRole("alertdialog");
    await d.getByLabel("Move products to").selectOption("Accessories");
    await page.waitForTimeout(350);
    await page.shot("admin-category-delete");
    await d.getByRole("button", { name: "Move and delete" }).evaluate((b) => (b.click(), b.click()));
    await page.getByText("Category deleted.").waitFor();
    check(!(await names()).includes("Keychains") && (await inCategory("Accessories")) === accessories + keychains, "deleting moves its products instead of losing them");

    await page.goto(BASE, { waitUntil: "load" });
    await page.reload({ waitUntil: "load" });
    const chips = await page.getByRole("group", { name: "Gift categories" }).getByRole("button").allInnerTexts();
    check(chips.slice(0, 3).join() === "All gifts,Perfumes,Timepieces" && chips.at(-1) === "Toys" && !chips.includes("Keychains"), "the shop's filters follow at once", chips.join());
    await page.getByRole("button", { name: "Toys", exact: true }).click();
    check((await page.locator("#gifts article h3").allInnerTexts()).join() === "Nordic Minimalist Watch", "and the new filter works");
    await page.finish("categories");

    const [{ id }] = await sql("select id from categories where name = 'Toys'");
    const call = (method, headers) => fetch(`${API}/rest/v1/categories?id=eq.${id}`, { method, headers, body: method === "PATCH" ? JSON.stringify({ name: "Hacked" }) : undefined });
    const token = (await post("/auth/v1/token", { email: "outsider@local.test", password: "local-test-only" })).access_token;
    for (const headers of [{}, { authorization: `Bearer ${token}` }]) for (const method of ["PATCH", "DELETE"]) await call(method, headers);
    check((await names()).includes("Toys"), "visitors and non-admins cannot change categories");
    const admin = (await post("/auth/v1/token", { email: "admin@local.test", password: "local-test-only" })).access_token;
    await call("DELETE", { authorization: `Bearer ${admin}` });
    check((await names()).includes("Toys"), "the database refuses to delete a category still in use");
  },

  async layout() {
    const paths = ["/", "/our-cause", "/checkout"];
    await Promise.all(
      [360, 390, 768, 1024, 1440].map(async (width) => {
        for (const path of paths) {
          const page = await open(path, { width, height: width < 700 ? 800 : 900, cart: { "cozy-winter-gift-set": 1, "woven-charm-bracelet": 3 } });
          await page.waitForTimeout(500);
          const r = await page.evaluate(() => {
            const vw = document.documentElement.clientWidth;
            const small = [...document.querySelectorAll("main button, main a, header button, header a, footer a, main input:not(.sr-only), main select")]
              .filter((e) => e.offsetParent && !e.closest(".sr-only") && !e.className.includes?.("sr-only"))
              .filter((e) => {
                const b = e.getBoundingClientRect();
                return b.height < 40 && !(e.matches("article h3 button"));
              })
              .map((e) => e.getAttribute("aria-label") || e.textContent.trim().slice(0, 30));
            return { over: document.documentElement.scrollWidth - vw, small, broken: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src) };
          });
          check(r.over <= 0, `${width}px ${path}: no sideways scrolling`, `${r.over}px`);
          check(r.small.length === 0, `${width}px ${path}: touch targets at least 40px`, r.small.join(", "));
          check(r.broken.length === 0, `${width}px ${path}: no broken pictures`, r.broken.join(", "));
          if (SHOTS) {
            await page.evaluate(() => document.querySelectorAll(".reveal").forEach((e) => e.classList.add("is-in")));
            await page.evaluate(() => document.querySelectorAll("img[loading=lazy]").forEach((i) => (i.loading = "eager")));
            await page.waitForTimeout(900);
            await page.screenshot({ path: `${SHOTS}/${width}${path.replace("/", "-") === "-" ? "-home" : path.replace("/", "-")}.jpg`, type: "jpeg", quality: 78, fullPage: true });
          }
          await page.finish(`${width}px ${path}`);
        }
      }),
    );
  },

  async access() {
    const page = await open("/", { reduced: true, width: 390, height: 800 });
    check(await page.locator(".flake").first().isHidden(), "reduced motion: no snow");
    await addButton(page, "Nordic Minimalist Watch").click();
    check((await badge(page)) === "1" && (await page.locator("body > img[aria-hidden]").count()) === 0, "reduced motion: item added without the flight");
    check((await page.locator(".reveal").last().evaluate((e) => getComputedStyle(e).opacity)) === "1", "reduced motion: nothing waits to be revealed");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Our Cause" }).click();
    await page.waitForURL("**/our-cause");
    check(true, "mobile menu navigates");
    await page.finish("reduced motion");

    const kb = await open("/");
    await kb.keyboard.press("Tab");
    check((await kb.evaluate(() => document.activeElement.textContent)) === "Skip to content", "first Tab stop is the skip link");
    await kb.getByRole("button", { name: "Open cart" }).focus();
    await kb.keyboard.press("Enter");
    await cartDialog(kb).waitFor();
    await kb.waitForTimeout(400);
    for (let i = 0; i < 8; i++) await kb.keyboard.press("Tab");
    check(await kb.evaluate(() => !!document.activeElement.closest('[role="dialog"]')), "Tab stays inside the open cart");
    await kb.keyboard.press("Escape");
    await kb.waitForTimeout(500);
    check((await kb.evaluate(() => document.activeElement.getAttribute("aria-label"))) === "Open cart", "focus returns to the cart button");
    const icons = await kb.evaluate(() => [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map((l) => l.href));
    const statuses = await Promise.all(icons.map(async (u) => (await fetch(u)).status));
    check(icons.length >= 4 && statuses.every((s) => s === 200), "favicon, touch icon and manifest load", icons.join());
    await kb.finish("keyboard");
  },
};

const started = Date.now();
for (const [name, run] of Object.entries(suites)) {
  if (only && !only.split(",").includes(name)) continue;
  console.log(`\n${name}`);
  try {
    await run();
  } catch (e) {
    failed++;
    console.log(` FAIL  ${name} stopped: ${e.message.split("\n").slice(0, 4).join(" ")}`);
  }
}
await browser.close();
console.log(`\n${failed ? `${failed} FAILED` : "All passed"} in ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(failed ? 1 : 0);
