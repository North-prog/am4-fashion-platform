const { chromium } = require('playwright');
const B = process.env.BASE_URL || "http://localhost:8787";
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
// Run against a seeded local server: npm run preview (or wrangler dev), then npm run test:e2e
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));

  // Contact: validation errors
  await p.goto(B + '/en/contact', { waitUntil: 'networkidle' });
  await p.click('button[type=submit]');
  await p.waitForSelector('#name-error');
  ok(await p.isVisible('#email-error'), 'contact shows field errors on empty submit');
  // Contact: success
  await p.fill('#name', 'Test Client'); await p.fill('#email', 'client@example.org');
  await p.fill('#message', 'I would like a linen wrap dress in navy for June.');
  await p.check('input[name=consent]');
  await p.click('button[type=submit]');
  await p.waitForSelector('[role=status]');
  ok((await p.textContent('[role=status]')).includes('Thank you'), 'contact submits and shows confirmation');

  // Contact prefilled from design
  await p.goto(B + '/en/designs/linen-hours-wrap-dress', { waitUntil: 'networkidle' });
  ok(await p.locator('a', { hasText: 'Customise in the studio' }).getAttribute('href') === '/en/studio?model=linen-hours-wrap-dress', 'design page links to the studio');
  await p.click('text=Ask a question about this design');
  await p.waitForURL(/contact\?kind=custom_order/);
  await p.waitForLoadState('networkidle');
  ok(await p.inputValue('#subject') === 'Linen Wrap Dress', 'request-this-design prefills subject');
  ok(await p.isChecked('input[value=custom_order]'), 'request-this-design preselects custom order');

  // Booking
  await p.goto(B + '/fa/booking', { waitUntil: 'networkidle' });
  const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
  await p.fill('#date1', d); await p.fill('#name', 'آزمون کاربر'); await p.fill('#email', 'fa@example.org');
  await p.check('input[name=consent]');
  await p.click('button[type=submit]');
  await p.waitForSelector('[role=status]');
  ok((await p.textContent('[role=status]')).includes('درخواست شما ثبت شد'), 'booking (fa) submits and confirms in Persian');

  // Newsletter (footer)
  await p.goto(B + '/en', { waitUntil: 'networkidle' });
  await p.fill('#newsletter-email', 'not-an-email'); await p.click('footer button[type=submit]');
  await p.waitForSelector('#newsletter-error'); ok(true, 'newsletter rejects invalid email');
  await p.fill('#newsletter-email', 'news@example.org'); await p.click('footer button[type=submit]');
  await p.waitForSelector('footer [role=status]'); ok(true, 'newsletter subscribes');

  // Language switch keeps page
  await p.goto(B + '/en/portfolio/a-garden-wedding', { waitUntil: 'networkidle' });
  await p.click('header button[lang=fa]');
  await p.waitForURL(/\/fa\/portfolio\/a-garden-wedding/);
  ok(await p.getAttribute('html', 'dir') === 'rtl', 'language switch keeps page and sets RTL');

  // Collection filters
  await p.goto(B + '/en/collections', { waitUntil: 'networkidle' });
  await p.fill('#q', 'suit'); await p.click('form[role=search] button[type=submit]');
  await p.waitForURL(/q=suit/);
  ok((await p.locator('#designs a[href^="/en/designs/"]').count()) === 1, 'search "suit" returns 1 design');
  await p.selectOption('#sort', 'price-desc'); await p.waitForURL(/sort=price-desc/); ok(true, 'sort select auto-submits');

  // Before/after slider keyboard
  await p.goto(B + '/en/portfolio/a-garden-wedding', { waitUntil: 'networkidle' });
  const r = p.locator('input[type=range]'); await r.focus(); await p.keyboard.press('ArrowRight');
  ok(await r.inputValue() === '51', 'before/after slider works with keyboard');

  // Mobile menu
  const m = await b.newPage({ viewport: { width: 390, height: 844 } });
  await m.goto(B + '/en', { waitUntil: 'networkidle' });
  await m.click('button[aria-controls=mobile-menu]');
  ok(await m.isVisible('#mobile-menu'), 'mobile menu opens');
  await m.click('#mobile-menu >> text=Portfolio'); await m.waitForURL(/\/en\/portfolio$/); await m.waitForTimeout(800);
  ok(!(await m.isVisible('#mobile-menu')), 'mobile menu navigates and closes');
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  ok(!overflow, 'no horizontal overflow on mobile home/portfolio');

  // Every nav link resolves
  for (const href of ['/en', '/en/collections', '/en/studio', '/en/portfolio', '/en/about', '/en/contact', '/en/booking', '/fa', '/fa/about']) {
    const res = await p.goto(B + href); ok(res.status() === 200, `GET ${href} 200`);
  }
  const links = await p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/"]')].map(a => a.getAttribute('href')))]);
  for (const l of links) { const res = await p.request.get(B + l); ok(res.status() < 400, `link ${l} ${res.status()}`); }
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await b.close();
})();
