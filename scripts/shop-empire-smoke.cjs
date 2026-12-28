const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const baseURL = (process.env.PLAYORA_URL || 'https://playora-9k1s.onrender.com').replace(/\/$/, '');
const outputDir = process.env.PLAYWRIGHT_OUTPUT_DIR || 'artifacts/shop-empire';
fs.mkdirSync(outputDir, { recursive: true });

const failures = [];
const pageErrors = [];
const consoleErrors = [];
const failedRequests = [];
const assetResponses = [];
const checks = [];

function check(name, condition, detail = '') {
  checks.push({ name, passed: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) failures.push(name);
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => {
    window.localStorage.setItem('playora-shop-empire-save-v1', JSON.stringify({
      day: 1,
      position: { x: 0, z: 8 },
      camera: 'third',
      cash: 250000
    }));
    window.__playoraKeyListenerHits = [];
    const originalAdd = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function(type, listener, options) {
      if (this === window && (type === 'keydown' || type === 'keyup') && typeof listener === 'function') {
        const wrapped = function(event) {
          window.__playoraKeyListenerHits.push({ type, key: event.key, trusted: event.isTrusted });
          return listener.call(this, event);
        };
        return originalAdd.call(this, type, wrapped, options);
      }
      return originalAdd.call(this, type, listener, options);
    };
  });
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
  page.on('response', response => {
    if (/\/assets\/games\/shop-empire\/models\/.*\.glb(?:$|\?)/i.test(response.url())) assetResponses.push({ url: response.url(), status: response.status() });
  });

  try {
    console.log(`Testing Playora at ${baseURL}`);
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 60000 });
    check('Playora preview responds successfully', Boolean(response && response.ok()), response ? `HTTP ${response.status()}` : 'No response');
    await page.getByRole('link', { name: /games/i }).first().click({ noWaitAfter: true });
    await page.getByRole('heading', { name: 'Shop Empire' }).waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: /play game/i }).last().click({ noWaitAfter: true });
    await page.locator('.shop-empire').waitFor({ state: 'visible', timeout: 20000 });
    check('Shop Empire launches from the Playora catalogue', await page.locator('.shop-empire').isVisible());

    const canvas = page.locator('.shop-empire canvas').first();
    await canvas.waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(2500);
    const canvasInfo = await canvas.evaluate(el => ({
      width: el.width,
      height: el.height,
      webgl: Boolean(el.getContext('webgl2') || el.getContext('webgl'))
    }));
    check('3D canvas has a drawing surface', canvasInfo.width > 0 && canvasInfo.height > 0, `${canvasInfo.width}×${canvasInfo.height}`);
    check('Browser created a WebGL context', canvasInfo.webgl);
    const performanceText = await page.locator('.se-performance-readout').innerText();
        check('Live performance readout reports FPS and draw calls', /\d+ FPS · \d+ draws/.test(performanceText), performanceText);
    await page.waitForTimeout(4500);
    const loadedAssetNames = [...new Set(assetResponses.filter(item => item.status === 200).map(item => new URL(item.url).pathname.split('/').pop()))];
    check('Bundled local GLB models load successfully', loadedAssetNames.length >= 3, JSON.stringify({ loadedAssetNames, assetResponses }));
    await page.screenshot({ path: path.join(outputDir, '01-city-third-person.png'), fullPage: true });

    const cameraButton = page.getByRole('button', { name: /first person/i });
    await cameraButton.click({ noWaitAfter: true });
    await page.waitForFunction(() => {
      const active = document.querySelector('.se-camera-switch button.active');
      return active?.textContent?.toLowerCase().includes('first person');
    });
    await page.waitForTimeout(900);
    check('Camera switches to first person', true);
    // The first-person camera state is verified above; one full-page WebGL screenshot
    // is enough for visual regression and avoids a second expensive GPU capture.

    // The game listens for keyboard events on window. Dispatching them there
    // avoids Playwright focus being retained by an overlaid HUD button.
    const marker = page.locator('.se-map-player');
    const beforeMove = await marker.getAttribute('style');
    await page.keyboard.down('w');
    await page.waitForTimeout(2500);
    await page.keyboard.up('w');
    await page.waitForTimeout(500);
    const afterMove = await marker.getAttribute('style');
    const inputHits = await page.evaluate(() => window.__playoraKeyListenerHits || []);
    check('Browser delivered W key events to game listeners', inputHits.some(hit => hit.type === 'keydown' && hit.key.toLowerCase() === 'w'), JSON.stringify(inputHits));
    check('W key changes the player position', beforeMove !== afterMove, `before: ${beforeMove}; after: ${afterMove}`);

    // Reposition through the saved game checkpoint so entrance/customer checks
    // are deterministic and independent of headless movement speed.
    await page.locator('.se-back').evaluate(button => button.click());
    await page.evaluate(() => {
      const saved = JSON.parse(window.localStorage.getItem('playora-shop-empire-save-v1') || '{}');
      window.localStorage.setItem('playora-shop-empire-save-v1', JSON.stringify({
        ...saved, day: 1, position: { x: 0, z: 0 }, camera: 'first'
      }));
    });
    await page.getByRole('link', { name: /games/i }).first().click({ noWaitAfter: true });
    await page.getByRole('heading', { name: 'Shop Empire' }).waitFor({ state: 'visible', timeout: 15000 });
    await page.getByRole('button', { name: /play game/i }).last().click({ noWaitAfter: true });
    await page.locator('.shop-empire').waitFor({ state: 'visible', timeout: 20000 });

    const enterButton = page.getByRole('button', { name: /enter your shop/i });
    await enterButton.waitFor({ state: 'visible', timeout: 10000 });
    check('Shop entrance prompt is available at the entrance', await enterButton.isVisible());
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', bubbles: true })));
    await page.locator('.se-map-location b').getByText('SUPERMARKET').waitFor({ state: 'visible', timeout: 10000 });
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'e', bubbles: true })));
    check('E interaction enters the shop interior', true);
    const entryMapStyle = await page.locator('.se-map-player').getAttribute('style');
    const entryMapTop = Number((entryMapStyle || '').match(/top:\s*([\d.]+)%/)?.[1]);
    check('Interior entry spawns near the front aisle', Number.isFinite(entryMapTop) && entryMapTop >= 45 && entryMapTop <= 48, entryMapStyle || 'No map marker style');
    await page.locator('.se-sale-event:visible').first().waitFor({ state: 'visible', timeout: 20000 });
    check('Customer browse event appears in the live feed', await page.locator('.se-sale-event').count() > 0);
    await page.locator('.se-active-basket').waitFor({ state: 'visible', timeout: 15000 });
    check('Customer basket exposes a spending budget', await page.locator('.se-active-basket').innerText().then(text => text.includes('Budget')));
    check('Customer basket exposes a shopping preference', await page.locator('.se-active-basket').innerText().then(text => text.includes('Prefers')));
    check('Active shopper pickup and carrying flow is exposed', await page.locator('.se-pickup-status').innerText().then(text => text.includes('Picks products from the shelf') && text.includes('carries basket')));
    await page.waitForTimeout(2250);
    await page.waitForFunction(() => /[1-9]\d* units sold today/.test(document.querySelector('.se-live-sales footer')?.textContent || ''), null, { timeout: 45000 });
    check('The active shopper completes a stock-backed checkout', await page.locator('.se-sale-event.sale').count() > 0);
    await page.screenshot({ path: path.join(outputDir, '03-shop-interior.png'), fullPage: true });
    await page.getByRole('button', { name: /manage shop/i }).evaluate(element => element.click());
    await page.getByText("TODAY'S SALES", { exact: true }).waitFor({ state: 'visible', timeout: 10000 });
    check('Management screen reports live daily sales', await page.locator('.se-management-stats').getByText("TODAY'S SALES").isVisible());
    check('Inventory shows shelf life and next expiry', await page.locator('.se-product-row').first().getByText(/Shelf life/).isVisible() && await page.locator('.se-product-row').first().getByText(/Next expiry/).isVisible());
    check('Inventory is split between shelves and backroom', await page.locator('.se-product-row').first().innerText().then(text => text.includes('Shelf') && text.includes('Backroom')));
    const firstProductRow = page.locator('.se-product-row').first();
    const beforeRestock = await firstProductRow.innerText();
    await firstProductRow.getByRole('button', { name: /restock shelf/i }).click({ noWaitAfter: true });
    const afterRestock = await firstProductRow.innerText();
    const beforeLevels = beforeRestock.match(/Shelf (\d+)\/(\d+) · Backroom (\d+)/);
    const afterLevels = afterRestock.match(/Shelf (\d+)\/(\d+) · Backroom (\d+)/);
    check('Manual replenishment moves units from backroom to shelf', Boolean(beforeLevels && afterLevels && Number(afterLevels[1]) > Number(beforeLevels[1]) && Number(afterLevels[3]) < Number(beforeLevels[3]) && Number(afterLevels[1]) + Number(afterLevels[3]) === Number(beforeLevels[1]) + Number(beforeLevels[3])));

    await page.getByRole('button', { name: /^hire$/i }).first().click({ noWaitAfter: true });
    check('Cashier can be hired from store management', await page.getByRole('button', { name: /^release$/i }).count() === 1);
    await page.getByRole('button', { name: /train · \$25\.00/i }).click({ noWaitAfter: true });
    check('Employee training increases skill level', await page.getByText('Skill 2/5').isVisible());
    await page.getByRole('button', { name: /boost morale/i }).click({ noWaitAfter: true });
    check('Employee morale can be improved', await page.getByText('Morale 100%', { exact: false }).isVisible());
    await page.getByRole('button', { name: /borrow \$50,000/i }).click({ noWaitAfter: true });
    check('Business loan adds working capital', await page.locator('.se-management-stats').getByText('LOAN BALANCE').isVisible());
    await page.getByRole('button', { name: /marketing: off/i }).click({ noWaitAfter: true });
    check('Marketing level can be changed', await page.getByRole('button', { name: /marketing: level 1/i }).isVisible());
    await page.getByRole('button', { name: /order delivery/i }).first().click({ noWaitAfter: true });
    check('Supplier order is queued for delivery', await page.getByText('INCOMING DELIVERIES').isVisible());
    await page.locator('.se-management .se-close').click({ noWaitAfter: true });

    await page.getByRole('button', { name: /return to the street/i }).click({ noWaitAfter: true });
    await page.locator('.se-map-location b').getByText('CENTRAL DISTRICT').waitFor({ state: 'visible', timeout: 10000 });
    check('Shop exit returns the player to the street', true);

    await page.getByRole('button', { name: /end business day/i }).click({ noWaitAfter: true });
    await page.getByRole('heading', { name: /day 1 complete/i }).waitFor({ state: 'visible', timeout: 10000 });
    check('End-day flow opens the daily summary', true);
    check('Daily summary includes completed customer sales', await page.locator('.se-summary p').innerText().then(text => /[1-9][0-9]* items sold/.test(text)));
    check('Daily summary includes employee payroll', await page.locator('.se-summary').getByText('Staff payroll', { exact: true }).isVisible());
    check('Daily summary includes utility and marketing costs', await page.locator('.se-summary').getByText('Utilities', { exact: true }).isVisible() && await page.locator('.se-summary').getByText('Marketing', { exact: true }).isVisible());
    check('Daily summary includes loan interest', await page.locator('.se-summary').getByText('Loan interest', { exact: true }).isVisible());
    check('Daily summary reports expired stock', await page.locator('.se-summary').getByText('Expired / spoiled units', { exact: true }).isVisible());
    await page.getByRole('button', { name: /continue to day 2/i }).click({ noWaitAfter: true });
    await page.getByText('02', { exact: true }).waitFor({ state: 'visible' });
    check('Daily summary advances to business day 2', true);
    await page.getByRole('button', { name: /manage shop/i }).click({ noWaitAfter: true });
    check('Next-day supplier delivery is received and cleared', await page.getByText('INCOMING DELIVERIES').count() === 0);
    await page.locator('.se-management .se-close').click({ noWaitAfter: true });

    await page.screenshot({ path: path.join(outputDir, '04-day-two.png'), fullPage: true });
    check('No uncaught JavaScript page errors', pageErrors.length === 0, pageErrors.join(' | '));
    check('No browser console errors', consoleErrors.length === 0, consoleErrors.join(' | '));
    const meaningfulFailedRequests = failedRequests.filter(item => !item.url.includes('favicon'));
    check('No failed network requests', meaningfulFailedRequests.length === 0, JSON.stringify(meaningfulFailedRequests));
  } catch (error) {
    failures.push(`Unexpected test exception: ${error.message}`);
    console.error(error);
    try { await page.screenshot({ path: path.join(outputDir, 'failure.png'), fullPage: true }); } catch {}
  } finally {
    fs.writeFileSync(path.join(outputDir, 'test-results.json'), JSON.stringify({
      baseURL,
      timestamp: new Date().toISOString(),
      checks,
      failures,
      pageErrors,
      consoleErrors,
      failedRequests,
      assetResponses
    }, null, 2));
    await browser.close();
  }

  if (failures.length) {
    console.error(`\n${failures.length} check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log(`\nAll ${checks.length} Shop Empire browser checks passed.`);
  }
})();
