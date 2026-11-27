import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = path.join(root, 'output/playwright/hotel-budget');
const tiers = ['value', 'balanced', 'premium'];
const plans = ['dali', 'tengchong', 'xishuangbanna'];
const viewports = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];
const primaryRoutes = ['home', 'itinerary', 'stay-food', 'summary'];

async function localServer() {
  const child = spawn(process.execPath, ['tooling/serve.mjs'], {
    cwd: root,
    env: { ...process.env, SERVE_ROOT: path.join(root, 'dist'), PORT: '0', HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  try {
    const origin = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Server startup timed out')), 15000);
      child.once('error', reject);
      child.once('exit', (status) => reject(new Error('Server exited with ' + status)));
      let buffer = '';
      child.stdout.on('data', (chunk) => {
        buffer += chunk;
        const ready = buffer.match(/READY (http:\/\/127\.0\.0\.1:\d+\/)/);
        if (ready) {
          clearTimeout(timer);
          resolve(ready[1]);
        }
      });
    });
    return { child, origin };
  } catch (error) {
    child.kill();
    throw error;
  }
}

async function launch() {
  const localChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const executablePath = [
    process.env.CHROME_PATH, localChrome, '/usr/bin/google-chrome', '/usr/bin/chromium',
  ].find((file) => file && existsSync(file));
  return chromium.launch({ headless: true, executablePath });
}

const selected = (page, value) => page.locator(`[data-tier="${value}"][aria-pressed="true"]`);
const urlFor = (base, route) => base + '#/' + route;
const cardFor = (page, id) => page.locator(`[data-hotel-id="${id}"]`);
const nav = (page, view) => page.locator(`[data-nav="${view}"]:visible`);

async function waitForView(page, view, plan = '') {
  const active = plan ? `[data-active-plan="${plan}"]` : '';
  await page.locator(`#main[data-view="${view}"]${active}[aria-busy="false"]`).waitFor();
}

async function open(page, base, route, plan) {
  await page.goto(urlFor(base, route), { waitUntil: 'domcontentloaded' });
  await waitForView(page, route.split(/[/?]/u)[0], plan);
}

async function assertImagesAndLayout(page, mobile) {
  await page.locator('img').evaluateAll((images) => {
    for (const image of images) image.loading = 'eager';
  });
  await page.waitForFunction(() =>
    [...document.images].every((image) => image.complete && image.naturalWidth > 0));
  const issues = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    remoteImages: [...document.images].map((image) => image.currentSrc)
      .filter((src) => new URL(src).origin !== location.origin),
  }));
  assert.deepEqual(issues, { overflow: false, remoteImages: [] }, page.url());
  assert.equal(await page.locator('.mobile-nav').isVisible(), mobile);
  assert.deepEqual(await page.locator('nav:visible [data-nav]').evaluateAll(
    (links) => links.map((link) => link.dataset.nav),
  ), primaryRoutes);
}

async function chooseDays(page, days) {
  const control = page.locator(`[data-days="${days}"]`);
  if (!(await control.isVisible())) await page.locator('.flexible-days summary').click();
  await control.click();
  assert.equal(await control.getAttribute('aria-pressed'), 'true');
}

async function assertLodgingAndFood(page, plan) {
  for (const city of ['kunming', plan]) {
    const hotels = page.locator(`[data-hotel-id][data-city-id="${city}"]`);
    const hotelCount = await hotels.count();
    assert.ok(hotelCount >= 3 && hotelCount <= (city === 'kunming' ? 3 : 4), city);
    assert.deepEqual(new Set(await hotels.evaluateAll(
      (cards) => cards.map((card) => card.dataset.hotelTier),
    )), new Set(tiers), city);
    const names = await hotels.locator('h3').allTextContents();
    assert.doesNotMatch(names.join(' '), /民宿|客栈|古民居|喜林苑/u);
    assert.equal(await hotels.getByRole('link', { name: '携程实拍与评价' }).count(), hotelCount);
    const foods = page.locator(`[data-food-id][data-city-id="${city}"]`);
    const foodCount = await foods.count();
    assert.ok(foodCount >= 5 && foodCount <= 6, city);
  }
}

async function assertRecommended(page, tier, expectedIds) {
  const picks = await page.locator('[data-hotel-recommended="true"]').evaluateAll(
    (cards) => cards.map((card) => ({
      id: card.dataset.hotelId,
      tier: card.dataset.hotelTier,
      first: !card.previousElementSibling,
    })),
  );
  assert.equal(picks.length, 2);
  for (const pick of picks) {
    assert.equal(pick.tier, tier);
    assert.equal(pick.first, true);
  }
  if (expectedIds) assert.deepEqual(picks.map((pick) => pick.id), expectedIds);
}

async function capture(page, directory, name, target) {
  if (target)
    await page.locator(target).first().evaluate((element) => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
  else await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(directory, name + '.png'), animations: 'disabled' });
}

async function verifyPlan(page, base, plan, directory, mobile) {
  await open(page, base, 'itinerary/' + plan, plan);
  for (const days of [7, 9, 8]) {
    await chooseDays(page, days);
    const timeline = page.locator('.day-card');
    assert.equal(await timeline.count(), days);
    assert.match(await timeline.last().innerText(), new RegExp(`1 月 ${15 + days} 日`));
    await assertImagesAndLayout(page, mobile);
  }

  await nav(page, 'stay-food').click();
  await waitForView(page, 'stay-food', plan);
  await page.locator('[data-tier="balanced"]').click();
  await assertLodgingAndFood(page, plan);
  await assertImagesAndLayout(page, mobile);
  await capture(page, directory, plan + '-stay-food');
  await capture(page, directory, plan + '-core-hotels', `[data-hotel-id][data-city-id="${plan}"]`);
  await page.getByRole('button', { name: '氛围约会', exact: true }).click();
  for (const city of ['kunming', plan]) {
    const restaurants = page.locator(`[data-food-id][data-city-id="${city}"]`);
    assert.ok(await restaurants.count(), city + ' needs a date-night venue');
    for (const item of await restaurants.all()) assert.match(await item.innerText(), /氛围约会/u);
  }
  await assertImagesAndLayout(page, mobile);
  await capture(page, directory, plan + '-dining', `[data-food-id][data-city-id="${plan}"]`);

  await nav(page, 'summary').click();
  await waitForView(page, 'summary', plan);
  const strategies = new Set();
  const combinations = new Set();
  for (const tier of tiers) {
    await page.locator(`[data-tier="${tier}"]`).click();
    await selected(page, tier).waitFor();
    strategies.add(await page.locator('.budget-heading p').innerText());
    assert.equal(await page.locator('#budget-metrics .budget-line').count(), 5);
    assert.deepEqual(await page.locator('#hotel-pair [data-nights]').evaluateAll(
      (items) => items.map((item) => Number(item.dataset.nights)),
    ), [2, 5]);
    const links = page.locator('[data-hotel-link]');
    const ids = await links.evaluateAll((items) => items.map((link) => link.dataset.hotelLink));
    assert.equal(ids.length, 2);
    combinations.add(ids.join(','));
    assert.match(await page.locator('.hotel-pair-total').innerText(), /¥[\d,]+–¥[\d,]+/u);

    if (tier === 'balanced') {
      await capture(page, directory, plan + '-summary', '#hotel-pair');
    }
    assert.equal(await links.last().getAttribute('href'), '#/stay-food?hotel=' + ids[1]);
    await links.last().click();
    await waitForView(page, 'stay-food', plan);
    await selected(page, tier).waitFor();
    await assertRecommended(page, tier, ids);
    const focusedHotel = cardFor(page, ids[1]);
    assert.equal(await focusedHotel.getAttribute('data-place-target'), 'true');
    assert.equal(await focusedHotel.locator('details').getAttribute('open'), '');
    const box = await focusedHotel.boundingBox();
    assert.ok(box.y < page.viewportSize().height && box.y + box.height > 0);
    await nav(page, 'summary').click();
    await waitForView(page, 'summary', plan);
  }
  assert.equal(strategies.size, 3);
  assert.equal(combinations.size, 3);

  for (const days of [7, 9, 8]) {
    await chooseDays(page, days);
    assert.deepEqual(await page.locator('#hotel-pair [data-nights]').evaluateAll(
      (items) => items.map((item) => Number(item.dataset.nights)),
    ), [2, days - 3]);
  }

  await nav(page, 'stay-food').click();
  await waitForView(page, 'stay-food', plan);
  await page.locator('[data-tier="value"]').click();
  await assertRecommended(page, 'value');
  await nav(page, 'summary').click();
  await waitForView(page, 'summary', plan);
  await selected(page, 'value').waitFor();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForView(page, 'summary', plan);
  await selected(page, 'value').waitFor();
}

const server = process.env.QA_URL ? undefined : await localServer();
const base = new URL(process.env.QA_URL || server.origin).href;
let browser;
try {
  browser = await launch();
  for (const viewport of viewports) {
    const mobile = viewport.width < 680;
    const directory = path.join(output, viewport.width + 'x' + viewport.height);
    await mkdir(directory, { recursive: true });
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
    page.setDefaultTimeout(12000);
    const resourceErrors = [];
    page.on('response', (response) => {
      if (response.url().startsWith(base) && response.status() >= 400)
        resourceErrors.push(response.status() + ' ' + response.url());
    });
    page.on('requestfailed', (request) => {
      if (request.url().startsWith(base) && request.failure()?.errorText !== 'net::ERR_ABORTED')
        resourceErrors.push(request.failure()?.errorText + ' ' + request.url());
    });
    page.on('pageerror', (error) => resourceErrors.push(error.message));
    await open(page, base, 'home');
    await assertImagesAndLayout(page, mobile);
    for (const plan of plans) {
      await verifyPlan(page, base, plan, directory, mobile);
      assert.deepEqual(resourceErrors, [], viewport.width + '/' + plan);
    }
    const linden = await page.request.get(new URL('assets/images/album/day-dali-xizhou-linden.webp', base).href);
    assert.equal(linden.status(), 200);
    assert.match(linden.headers()['content-type'], /^image\/webp/u);
    await page.context().close();
  }
  console.log('hotel-budget: OK (3 routes × 2 viewports, all tiers, local images and deep links)');
} finally {
  await browser?.close();
  if (server?.child.exitCode === null) {
    const stopped = once(server.child, 'exit');
    server.child.kill();
    await stopped;
  }
}
