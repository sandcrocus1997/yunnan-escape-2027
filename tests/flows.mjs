import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium, webkit } from 'playwright';

const publicSite = process.env.QA_URL;
const engine = process.env.QA_ENGINE === 'webkit' ? webkit : chromium;
const chromiumExecutable =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const width = Number(process.env.QA_WIDTH || 390);
const output =
  process.env.QA_OUTPUT ||
  `output/playwright/flows-${publicSite ? 'online' : 'local'}-${engine.name()}`;
const plans = ['dali', 'tengchong', 'xishuangbanna'];
const failures = [];
let server;
let browser;

async function launchServer() {
  return new Promise((resolve, reject) => {
    server = spawn(process.execPath, ['tooling/serve.mjs'], {
      env: { ...process.env, PORT: '0', HOST: '127.0.0.1', SERVE_ROOT: 'dist' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    const timeout = setTimeout(
      () => reject(new Error('Local server did not start')),
      5000,
    );
    server.stdout.on('data', (buffer) => {
      const match = buffer
        .toString()
        .match(/READY (http:\/\/127\.0\.0\.1:\d+\/)/);
      if (match) {
        clearTimeout(timeout);
        resolve(match[1]);
      }
    });
    server.on('error', reject);
  });
}
async function ready(page) {
  await page.locator('main[aria-busy=false]').waitFor({ timeout: 15000 });
  assert.equal(await page.getByText('旅行资料暂时无法载入').count(), 0);
}
async function navigate(page, base, route) {
  await page.goto(`${base}#/${route}`, { waitUntil: 'domcontentloaded' });
  await ready(page);
}
async function snapshot(page, name) {
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    `Horizontal overflow: ${name}`,
  );
  await page.screenshot({ path: `${output}/${name}.png` });
}
function value(page, selector) {
  return page.locator(selector).first().inputValue();
}

async function run() {
  const base = publicSite || (await launchServer());
  await fs.mkdir(output, { recursive: true });
  const executable =
    process.env.QA_EXECUTABLE ||
    (process.platform === 'darwin' && engine === chromium
      ? chromiumExecutable
      : undefined);
  browser = await engine.launch({ headless: true, executablePath: executable });
  const context = await browser.newContext({
    viewport: { width, height: 880 },
    isMobile: width < 500,
    hasTouch: width < 500,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('requestfailed', (request) => {
    if (
      request.url().startsWith(base.split('#')[0]) &&
      request.failure()?.errorText !== 'net::ERR_ABORTED'
    )
      failures.push(request.url());
  });

  await navigate(page, base, 'home');
  assert.equal(await page.locator('.plan-card').count(), 3);
  const hero = page.locator('.hero img');
  assert.ok(
    await hero.evaluate(async (image) => {
      await image.decode();
      return image.naturalWidth > 500 && !image.dataset.failed;
    }),
  );
  await snapshot(page, 'home');

  await navigate(page, base, 'plans');
  const scoreBefore = await page.locator('#rank-list').textContent();
  await page.locator('[data-weight]').first().fill('45');
  assert.notEqual(await page.locator('#rank-list').textContent(), scoreBefore);
  assert.equal(await page.locator('.ranking-row').count(), 8);
  await snapshot(page, 'comparison');

  for (const id of plans) {
    await navigate(page, base, `plan/${id}`);
    await snapshot(page, `plan-${id}`);
    await navigate(page, base, `itinerary/${id}`);
    for (const days of [7, 9, 8]) {
      await page.locator('[data-field=days]').selectOption(String(days));
      assert.equal(await page.locator('details.day').count(), days);
    }
    await page.locator('details.day summary').first().click();
    await page
      .locator('details.day')
      .first()
      .locator('[data-action=day-done]')
      .click();
    await page.locator('details.day[open]').first().waitFor();
    await snapshot(page, `itinerary-${id}`);
  }

  await navigate(page, base, 'hotels/dali');
  await page.locator('[data-field=hotel]').first().selectOption({ index: 1 });
  const selectedHotel = await value(page, '[data-field=hotel]');
  await snapshot(page, 'hotels');
  await page.reload();
  await ready(page);
  assert.equal(await value(page, '[data-field=hotel]'), selectedHotel);

  await navigate(page, base, 'food');
  const allFood = await page.locator('.place-card').count();
  await page.locator('[data-field=food-city]').selectOption('kunming');
  assert.ok((await page.locator('.place-card').count()) < allFood);
  await page.locator('[data-action=wish]').first().click();
  await snapshot(page, 'food');

  await navigate(page, base, 'budget/dali');
  const budget = page.locator('#budget-metrics .budget-value').first();
  const amount = await budget.textContent();
  await page.locator('[data-budget=outbound]').fill('999');
  assert.notEqual(await budget.textContent(), amount);
  await page.reload();
  await ready(page);
  assert.equal(await value(page, '[data-budget=outbound]'), '999');
  await snapshot(page, 'budget');

  await navigate(page, base, 'checklist/dali');
  await page.locator('[data-field=check-done]').first().check();
  await page.reload();
  await ready(page);
  assert.ok(await page.locator('[data-field=check-done]').first().isChecked());
  await snapshot(page, 'checklist');

  await navigate(page, base, 'map/dali');
  await page.locator('[data-field=map-type]').selectOption('酒店');
  await page.locator('[data-action=copy]').first().click();
  const noticeOrDialog = page.locator('#notice:visible, #overlay[open]');
  await noticeOrDialog.first().waitFor();
  if (await page.locator('#overlay[open]').count())
    await page.locator('#overlay [data-action=modal-close]').click();
  assert.ok(await page.getByRole('link', { name: '高德地图' }).count());
  await snapshot(page, 'map');

  await navigate(page, base, 'wishlist');
  await page.locator('[data-field=wish-status]').first().selectOption('must');
  const testNote = '<script>window.__qaUnsafe=1</script>';
  await page.locator('[data-field=wish-note]').first().fill(testNote);
  await page.locator('[data-field=vote-rank]').first().selectOption('dali');
  await snapshot(page, 'wishlist');
  assert.equal(await page.evaluate(() => window.__qaUnsafe), undefined);

  await page.locator('[data-action=export]').click();
  const backup = await value(page, '#copy-text');
  assert.ok(backup.includes(testNote));
  await page.locator('#overlay [data-action=modal-close]').click();
  await page.locator('[data-action=share]').click();
  const share = await value(page, '#copy-text');
  assert.ok(share.length < 1800);
  assert.ok(!share.includes('qaUnsafe'));
  const partner = await browser.newPage({ viewport: { width, height: 880 } });
  await navigate(partner, base, 'plan/tengchong');
  await partner.locator('[data-action=wish]').click();
  await partner.goto(share);
  await ready(partner);
  await partner.locator('[data-action=accept-share]').click();
  assert.ok(
    await partner.getByRole('heading', { name: '对方的这次快照' }).count(),
  );
  assert.ok(
    await partner
      .locator('[data-field=wish-status][data-item=tengchong]')
      .count(),
  );
  await partner.getByRole('heading',{name:'对方的这次快照'}).scrollIntoViewIfNeeded();
  await snapshot(partner, 'partner-compare');
  await navigate(partner, base, 'wishlist?share=invalid!');
  assert.ok(
    await partner.getByRole('heading', { name: '无法读取分享链接' }).count(),
  );
  await partner.locator('[data-action=cancel-share]').click();
  await partner.locator('[data-action=import]').click();
  await partner.locator('#backup-input').fill(backup);
  await partner.locator('[data-action=preview-backup]').click();
  await partner.locator('[data-action=restore-backup]').click();
  assert.equal(await value(partner, '[data-field=wish-note]'), testNote);
  assert.equal(await partner.evaluate(() => window.__qaUnsafe), undefined);
  await partner.close();

  if (!publicSite) {
    const offlineContext = await browser.newContext({
      offline: true,
      viewport: { width, height: 880 },
    });
    const offline = await offlineContext.newPage();
    const file = pathToFileURL(
      fileURLToPath(
        new URL(
          '../deliverables/Yunnan_Escape_2027_Offline.html',
          import.meta.url,
        ),
      ),
    ).href;
    await navigate(offline, file, 'itinerary/dali');
    assert.equal(await offline.locator('details.day').count(), 8);
    assert.equal(await offline.evaluate(() => document.characterSet), 'UTF-8');
    assert.ok((await offline.locator('details.day summary').first().innerText()).includes('抵达昆明'));
    await navigate(offline, file, 'budget/dali');
    await offline.locator('[data-budget=outbound]').fill('888');
    assert.equal(await value(offline, '[data-budget=outbound]'), '888');
    await snapshot(offline, 'offline-budget');
    await offlineContext.close();
  }
  const sizes = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .filter((entry) => entry.transferSize > 0)
      .reduce((total, entry) => total + entry.transferSize, 0),
  );
  assert.deepEqual(failures, []);
  console.log(
    `${engine.name()} ${width}px: all product flows passed · observed resource entries ${sizes} bytes`,
  );
}

try {
  await run();
} finally {
  await browser?.close();
  if (server) server.kill('SIGTERM');
}
