const { chromium } = require('playwright');

const baseURL = (process.env.PLAYORA_URL || 'http://127.0.0.1:4173').replace(/\/$/, '');
const failures = [];
const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, passed: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures.push(name);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  try {
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 45000 });
    check('Homepage responds successfully', Boolean(response && response.ok()), response ? String(response.status()) : 'no response');
    check('Homepage title identifies Playora', /Playora/i.test(await page.title()));
    check('Homepage has WebSite structured data', (await page.locator('script[type="application/ld+json"]').allTextContents()).some(value => value.includes('WebSite')));
    check('Sitemap is publicly available', Boolean(await page.request.get(baseURL + '/sitemap.xml').then(response => response.ok())));
    check('Robots file is publicly available', Boolean(await page.request.get(baseURL + '/robots.txt').then(response => response.ok())));
    check('Daily challenge offers a share action', await page.getByRole('button', { name: /challenge a friend/i }).isVisible());
    for (const title of ['Number Merge', 'Reaction Rush', 'Memory Match']) {
      const card = page.locator('.game-card').filter({ has: page.getByRole('heading', { name: title }) });
      check(`${title} is listed in the public catalogue`, await card.count() === 1);
      await card.getByRole('button', { name: /play game/i }).click();
      await page.waitForTimeout(250);
      if (title === 'Number Merge') {
        check('Number Merge board renders', await page.locator('.merge-board .tile').count() === 16);
        await page.keyboard.press('ArrowDown');
        check('Number Merge supports keyboard arrow controls', (await page.locator('.merge-board .tile').allTextContents()).filter(value => value.trim()).length >= 2);
      } else if (title === 'Reaction Rush') {
        check('Reaction Rush interaction renders', await page.locator('.reaction-zone').isVisible());
        check('Reaction Rush starts from the idle state', (await page.locator('.reaction-zone').innerText()).includes('TAP TO START'));
        await page.locator('.reaction-zone').click();
        await page.waitForFunction(() => document.querySelector('.reaction-zone')?.classList.contains('go'), null, { timeout: 7000 });
        await page.locator('.reaction-zone').click();
        check('Reaction Rush shows a replay summary after a valid reaction', await page.locator('.round-result').isVisible());
        check('Round summary offers sharing and another game', await page.locator('.round-result').getByRole('button', { name: 'Share result' }).isVisible() && await page.locator('.round-result').getByRole('button', { name: 'Choose another game' }).isVisible());
      } else {
        check('Memory Match renders all 16 cards', await page.locator('.memory-grid .memory-card').count() === 16);
        await page.locator('.memory-grid .memory-card').first().click();
      }
      await page.getByRole('button', { name: /back to games/i }).click();
      await page.waitForTimeout(100);
    }
    await page.evaluate(() => { localStorage.removeItem('playora-games-started'); localStorage.removeItem('playora-played-games'); });
    for (const game of [
      { slug: 'number-merge', title: 'Number Merge', id: 'merge' },
      { slug: 'reaction-rush', title: 'Reaction Rush', id: 'reaction' },
      { slug: 'memory-match', title: 'Memory Match', id: 'memory' }
    ]) {
      const landing = await page.goto(baseURL + '/games/' + game.slug + '/', { waitUntil: 'networkidle' });
      check(game.title + ' landing page responds successfully', Boolean(landing && landing.ok()));
      check(game.title + ' has a unique SEO title', (await page.title()).includes(game.title));
      check(game.title + ' has a meta description', Boolean(await page.locator('meta[name="description"]').getAttribute('content')));
      check(game.title + ' allows indexing', (await page.locator('meta[name="robots"]').getAttribute('content') || '').includes('index'));
      check(game.title + ' has social preview image metadata', Boolean(await page.locator('meta[property="og:image"]').getAttribute('content')) && Boolean(await page.locator('meta[name="twitter:image"]').getAttribute('content')));
      check(game.title + ' has VideoGame structured data', await page.locator('script[type="application/ld+json"]').count() >= 2 && (await page.locator('script[type="application/ld+json"]').allTextContents()).some(value => value.includes('VideoGame')) && (await page.locator('script[type="application/ld+json"]').allTextContents()).some(value => value.includes('BreadcrumbList')));
      check(game.title + ' includes useful FAQs', await page.getByRole('heading', { name: 'Frequently asked questions' }).count() === 1);
      check(game.title + ' has a canonical URL', (await page.locator('link[rel="canonical"]').getAttribute('href')).includes('/games/' + game.slug + '/'));
      await page.getByRole('link', { name: new RegExp('Play ' + game.title, 'i') }).first().click();
      await page.waitForURL('**/?game=' + game.id);
      check(game.title + ' launches from its landing page', await page.getByRole('heading', { name: new RegExp(game.title) }).isVisible());
    }
    await page.goto(baseURL, { waitUntil: 'networkidle' });
    const progress = await page.evaluate(() => ({
      started: Number(localStorage.getItem('playora-games-started') || 0),
      tried: JSON.parse(localStorage.getItem('playora-played-games') || '[]')
    }));
    check('Lifetime game starts are persisted locally', progress.started >= 3);
    check('Game explorer tracks all unique games ever tried', ['merge', 'reaction', 'memory'].every(id => progress.tried.includes(id)));
    check('Game explorer milestone unlocks after trying all games', await page.locator('.achievement-list > div').filter({ hasText: 'Game explorer' }).evaluate(el => el.classList.contains('unlocked')));
    check('No uncaught browser page errors', pageErrors.length === 0, pageErrors.join(' | '));
  } catch (error) {
    failures.push(String(error));
    console.error(error);
  } finally {
    await browser.close();
  }
  console.log(`\n${checks.filter(item => item.passed).length}/${checks.length} checks passed.`);
  if (failures.length) process.exitCode = 1;
})();
