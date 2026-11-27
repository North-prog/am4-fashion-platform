/**
 * End-to-end order flow against a running Worker (default http://127.0.0.1:8787):
 * owner sign-up (ADMIN_EMAILS), customer sign-up, measurements, studio order, quotation,
 * acceptance, manual payment, confirmation, production stages, delivery, review and moderation.
 *
 *   BASE_URL=http://127.0.0.1:8787 OWNER_EMAIL=owner@example.test node tests/e2e/flow.cjs
 *
 * Uses throwaway accounts; never run it against production data.
 */
const { chromium } = require("playwright");

const BASE = process.env.BASE_URL || "http://127.0.0.1:8787";
const OWNER = process.env.OWNER_EMAIL || "owner@example.test";
const SHOTS = process.env.SHOTS_DIR;
const PASSWORD = "correct-horse-battery";
const stamp = Date.now().toString(36);
const CUSTOMER = `client-${stamp}@example.test`;

let failures = 0;
const check = (cond, label) => { console.log(`${cond ? "PASS" : "FAIL"} ${label}`); if (!cond) failures++; };
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); };

async function signUpOrIn(page, email, name) {
  await page.goto(`${BASE}/en/register`);
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', PASSWORD);
  await page.check('input[name="consent"]');
  await page.click('button[type="submit"]');
  await page.waitForLoadState("networkidle");
  if (page.url().includes("/register")) {
    await page.goto(`${BASE}/en/login`);
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/(account|admin)/);
  }
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const owner = await browser.newContext();
  const customer = await browser.newContext();
  for (const ctx of [owner, customer]) ctx.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));

  // Owner becomes super admin through ADMIN_EMAILS.
  const op = await owner.newPage();
  op.on("pageerror", (e) => errors.push(e.message));
  await signUpOrIn(op, OWNER, "Atelier Owner");
  await op.goto(`${BASE}/en/admin`, { waitUntil: "networkidle" });
  check(await op.locator("h1", { hasText: "Dashboard" }).count() === 1, "owner reaches the admin dashboard");

  // Customer account + measurements.
  const cp = await customer.newPage();
  cp.on("pageerror", (e) => errors.push(e.message));
  await signUpOrIn(cp, CUSTOMER, "Sara Client");
  check(cp.url().includes("/en/account"), "customer lands in the account after sign-up");
  await cp.goto(`${BASE}/en/admin`, { waitUntil: "networkidle" });
  check((await cp.title()).length > 0 && (await cp.locator("text=Dashboard").count()) === 0, "customer cannot open the admin");

  await cp.goto(`${BASE}/en/account/measurements/new`, { waitUntil: "networkidle" });
  await cp.fill('input[name="name"]', "Me");
  const values = { height: 168, chest: 88, waist: 70, hips: 96, shoulder: 39, sleeve: 59, back_length: 40, garment_length: 120 };
  for (const [k, v] of Object.entries(values)) { const f = cp.locator(`input[name="m_${k}"]`); if (await f.count()) await f.fill(String(v)); }
  await cp.click('button[type="submit"]');
  await cp.waitForURL(/measurements\/[0-9a-f-]{36}/, { timeout: 15000 }).catch(() => {});
  check(/measurements\/[0-9a-f-]{36}/.test(cp.url()), "measurement profile saved");
  check(await cp.locator("text=Size guide").count() === 1, "size guide shown");
  await shot(cp, "account-measurements");

  // Studio: garment -> fabric -> details -> measurements -> review -> submit.
  await cp.goto(`${BASE}/en/studio`, { waitUntil: "networkidle" });
  await cp.locator("section button[aria-pressed]").filter({ hasText: /gown|dress/i }).first().click();
  await cp.locator('input[name="_fabric"]').first().check({ force: true });
  await cp.locator('input[name="_color"]').first().check({ force: true });
  await shot(cp, "studio-fabric");
  await cp.click("text=Next");
  const chips = cp.locator('section fieldset input[type="radio"]');
  check(await chips.count() > 3, "studio shows customisation options");
  const before = await cp.locator("aside svg[role=img]").innerHTML();
  await cp.locator("fieldset", { hasText: "Sleeves" }).locator("label", { hasText: "Short" }).click();
  const after = await cp.locator("aside svg[role=img]").innerHTML();
  check(before !== after, "preview changes with sleeve choice");
  await shot(cp, "studio-details");
  await cp.click("text=Next");
  await cp.click("text=Next");
  await cp.fill("#st-name", "My evening gown");
  await cp.click("text=Save design");
  await cp.waitForSelector("text=Design saved.");
  check(true, "design saved from the studio");
  await cp.locator("label", { hasText: "Pickup at the atelier" }).click();
  await cp.click("text=Check price");
  await cp.waitForSelector("text=Price checked.");
  check(true, "server estimate confirmed");
  await cp.check('input[name="consent"]');
  await shot(cp, "studio-review");
  await cp.click("text=Send order for quotation");
  await cp.waitForURL(/account\/orders\/[0-9a-f-]{36}/, { timeout: 20000 });
  const orderUrl = cp.url();
  const orderId = orderUrl.split("/").pop();
  check(await cp.locator("text=Submitted").count() > 0, "order submitted with status Submitted");

  // Admin: send quotation.
  await op.goto(`${BASE}/en/admin/orders/${orderId}`, { waitUntil: "networkidle" });
  await op.fill('input[name="quotedTotal"]', "1450");
  await op.locator("form", { has: op.locator('input[name="quotedTotal"]') }).locator('button[type="submit"]').click();
  await op.waitForSelector("text=Quotation sent.");
  check(true, "admin sent a quotation");
  await shot(op, "admin-order");

  // Customer accepts and reports a payment.
  await cp.goto(orderUrl, { waitUntil: "networkidle" });
  await shot(cp, "account-order-quote");
  check(await cp.getByRole("heading", { name: "Your quotation" }).count() === 1, "customer sees the quotation");
  await cp.click("text=Accept quotation");
  await cp.waitForSelector('input[name="reference"]');
  await cp.waitForLoadState("networkidle");
  await cp.fill('input[name="reference"]', "TRX-123456");
  await cp.getByRole("button", { name: "Send payment details" }).click();
  await cp.waitForSelector("text=Payment reference TRX-123456 received", { timeout: 15000 }).catch(() => {});
  await shot(cp, "account-order-payment");
  check(await cp.locator("text=TRX-123456").count() > 0, "customer submitted a payment reference");

  // Admin confirms -> order confirmed; fabric reserved.
  await op.goto(`${BASE}/en/admin/orders/${orderId}`, { waitUntil: "networkidle" });
  await op.locator("button", { hasText: /^Confirm$/ }).click();
  await op.waitForTimeout(1500);
  await op.reload();
  check(await op.locator("text=Fabric reserved from inventory").count() === 1, "deposit confirmation confirms order and reserves fabric");
  for (const status of ["in_production", "delivered"]) {
    await op.selectOption('select[name="statusKey"]', status);
    await op.locator("form", { has: op.locator('select[name="statusKey"]') }).locator('button[type="submit"]').click();
    await op.waitForTimeout(1200);
  }

  // Customer reviews; admin publishes; review appears on the design page.
  await cp.goto(orderUrl, { waitUntil: "networkidle" });
  const reviewForm = cp.locator("form", { has: cp.locator('select[name="rating"]') });
  await reviewForm.locator('textarea[name="body"]').fill("Beautiful work, the fit is perfect.");
  await reviewForm.locator('button[type="submit"]').click();
  await cp.waitForSelector("text=Your review will appear once the atelier has read it.");
  check(true, "customer left a review");
  await op.goto(`${BASE}/en/admin/reviews`, { waitUntil: "networkidle" });
  await op.locator("li", { hasText: "Beautiful work" }).first().locator("button", { hasText: "Publish" }).click();
  await op.waitForTimeout(1200);
  await cp.goto(orderUrl, { waitUntil: "networkidle" });
  check(await cp.locator("text=Your review is published").count() === 1, "review published after moderation");

  // Notifications, favourites, Persian/RTL pages and reports.
  await cp.goto(`${BASE}/en/account/notifications`, { waitUntil: "networkidle" });
  check(await cp.locator("main li").count() >= 3, "customer received notifications");
  await cp.goto(`${BASE}/fa/account/orders/${orderId}`, { waitUntil: "networkidle" });
  check((await cp.getAttribute("html", "dir")) === "rtl", "Persian order page renders RTL");
  await shot(cp, "account-order-fa");
  await op.goto(`${BASE}/en/admin/reports`, { waitUntil: "networkidle" });
  check(await op.locator("h1", { hasText: "Reports" }).count() === 1, "reports render");
  const csv = await op.request.get(`${BASE}/api/admin/orders.csv`);
  check(csv.ok() && (await csv.text()).startsWith("number,"), "CSV export works for staff");
  const anon = await (await browser.newContext()).request.get(`${BASE}/api/admin/orders.csv`);
  check(anon.status() === 404, "CSV export hidden from visitors");

  check(errors.length === 0, `no page errors${errors.length ? `: ${errors.join(" | ")}` : ""}`);
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
