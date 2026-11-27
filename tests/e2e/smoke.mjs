import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outputDirectory = path.join(projectRoot, 'output', 'playwright');
fs.mkdirSync(outputDirectory, { recursive: true });
const servedRoot = path.resolve(process.env.E2E_ROOT || (fs.existsSync(path.join(projectRoot, 'dist', 'index.html')) ? 'dist' : '.'));
const viewports = [375, 390, 393, 414, 430, 768, 1024, 1440];
const deepLinks = ['#/home', '#/plans', '#/plan/dali', '#/itinerary/dali', '#/hotels/dali', '#/food', '#/wishlist', '#/map/dali', '#/checklist/dali', '#/budget/dali', '#/print'];
const failures = [];
let server;
let browser;

function messageError(message) {
  failures.push(message);
  console.error('FAIL ' + message);
}

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(projectRoot, 'tooling', 'serve.mjs')], {
      cwd: projectRoot,
      env: { ...process.env, SERVE_ROOT: servedRoot, PORT: '0', HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('local server did not become ready')), 15000);
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      const match = stdout.match(/READY (http:\/\/127\.0\.0\.1:\d+\/)/);
      if (match) {
        clearTimeout(timer);
        resolve({ child, url: match[1] });
      }
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code && !stdout.includes('READY')) reject(new Error('local server exited ' + code + ': ' + stderr));
    });
  });
}

function browserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function waitForApp(page) {
  await page.waitForFunction(() => document.querySelector('#main')?.getAttribute('aria-busy') === 'false', null, { timeout: 20000 });
  const ready = await page.locator('#main[aria-busy="false"]').count();
  if (!ready) throw new Error('main did not finish loading');
}

async function inspectPage(page, label, options = {}) {
  const { screenshot = true } = options;
  await waitForApp(page);
  const bodyText = await page.locator('body').innerText();
  if (!bodyText.includes('Yunnan Escape 2027')) messageError(label + ': page title text missing');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) messageError(label + ': horizontal overflow');
  if (screenshot) await page.screenshot({ path: path.join(outputDirectory, label + '.png'), fullPage: true });
}

async function run() {
  const started = await startServer();
  server = started.child;
  browser = await (async () => {
    const options = { headless: true };
    const executablePath = browserExecutable();
    if (executablePath) options.executablePath = executablePath;
    try {
      return await chromium.launch(options);
    } catch (error) {
      if (!executablePath) throw new Error('Chromium is unavailable. Run npx playwright install chromium. ' + error.message);
      delete options.executablePath;
      return chromium.launch(options);
    }
  })();

  for (const width of viewports) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const pageErrors = [];
    const consoleErrors = [];
    const localRequestFailures = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('requestfailed', (request) => {
      const url = request.url();
      if (url.startsWith(started.url) && !/\.(?:jpg|jpeg|png|webp|gif|svg)(?:\?|$)/i.test(url)) {
        localRequestFailures.push(url + ' ' + (request.failure()?.errorText || 'failed'));
      }
    });
    try {
      await page.goto(started.url + 'index.html#/home', { waitUntil: 'domcontentloaded' });
      await inspectPage(page, 'home-' + width);
      if (await page.locator('.nav-item').count()) {
        await page.locator('.nav-item').first().click();
        await waitForApp(page);
      }
      if (await page.locator('.plan-card').count() < 3) messageError('home-' + width + ': fewer than three plan cards');
      if (await page.locator('[data-field="days"]').count()) {
        const days = page.locator('[data-field="days"]').first();
        for (const option of ['7', '8', '9']) {
          if (await days.locator('option[value="' + option + '"]').count()) {
            await days.selectOption(option);
            await waitForApp(page);
          }
        }
      }
      if (await page.locator('[data-weight]').count()) {
        await page.locator('[data-weight]').first().fill('28');
        if (!(await page.locator('#rank-list').count())) messageError('home-' + width + ': ranking list missing after weight input');
      }
      if (await page.locator('[data-action="wish"]').count()) {
        await page.locator('[data-action="wish"]').first().click();
        await waitForApp(page);
      }
      await page.evaluate(() => localStorage.setItem('__yunnan_e2e_marker', 'ok'));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitForApp(page);
      const marker = await page.evaluate(() => localStorage.getItem('__yunnan_e2e_marker'));
      if (marker !== 'ok') messageError('home-' + width + ': localStorage did not persist');
      if (pageErrors.length) messageError('home-' + width + ': ' + pageErrors.join(' | '));
      if (consoleErrors.length) messageError('home-' + width + ': console errors ' + consoleErrors.join(' | '));
      if (localRequestFailures.length) messageError('home-' + width + ': local request failures ' + localRequestFailures.join(' | '));
    } catch (error) {
      messageError('home-' + width + ': ' + error.message);
    } finally {
      await page.close();
    }
  }

  const deepPage = await browser.newPage({ viewport: { width: 390, height: 900 } });
  const deepErrors = [];
  deepPage.on('pageerror', (error) => deepErrors.push(error.message));
  const expandedDeepLinks = [...deepLinks, '#/plan/tengchong', '#/plan/xishuangbanna'];
  for (const hash of expandedDeepLinks) {
    try {
      await deepPage.goto(started.url + 'index.html' + hash, { waitUntil: 'domcontentloaded' });
      await inspectPage(deepPage, 'route-' + hash.slice(2).replaceAll('/', '-'), { screenshot: true });
    } catch (error) {
      messageError('deep link ' + hash + ': ' + error.message);
    }
  }
  if (deepErrors.length) messageError('deep links: ' + deepErrors.join(' | '));

  try {
    await deepPage.goto(started.url + 'index.html#/itinerary/dali', { waitUntil: 'domcontentloaded' });
    await waitForApp(deepPage);
    const firstDay = deepPage.locator('details.day').first();
    if (await firstDay.count()) {
      await firstDay.locator('summary').first().click();
      await deepPage.screenshot({ path: path.join(outputDirectory, 'itinerary-dali-day1.png'), fullPage: true });
    } else {
      messageError('itinerary: no expandable day found');
    }
  } catch (error) {
    messageError('itinerary day open: ' + error.message);
  }

  try {
    for (const days of ['7', '8', '9']) {
      const dayPage = deepPage.locator('[data-field="days"]').first();
      if (!(await dayPage.count())) {
        messageError('days: selector missing for ' + days);
        break;
      }
      await dayPage.selectOption(days);
      await waitForApp(deepPage);
      const dayCount = await deepPage.locator('details.day').count();
      if (dayCount !== Number(days)) messageError('days: expected ' + days + ' details, found ' + dayCount);
    }
  } catch (error) {
    messageError('days switch: ' + error.message);
  }

  try {
    await deepPage.goto(started.url + 'index.html#/budget/dali', { waitUntil: 'domcontentloaded' });
    await waitForApp(deepPage);
    const budgetInput = deepPage.locator('[data-budget]').first();
    if (!(await budgetInput.count())) {
      messageError('budget: editable amount missing');
    } else {
      const budgetId = await budgetInput.getAttribute('data-budget');
      await budgetInput.fill('1234');
      await deepPage.waitForTimeout(100);
      const stored = await deepPage.evaluate(() => JSON.parse(localStorage.getItem('yunnanEscape2027:state:v1') || '{}'));
      const budgetEntries = Object.values(stored.budget || {});
      const hasOverride = budgetEntries.some((entry) => Number(entry?.overrides?.[budgetId]) === 1234);
      if (!hasOverride) messageError('budget: edit was not persisted');
      await deepPage.locator('[data-action="budget-reset"]').click();
      const resetState = await deepPage.evaluate(() => JSON.parse(localStorage.getItem('yunnanEscape2027:state:v1') || '{}'));
      const hasResetOverride = Object.values(resetState.budget || {}).some((entry) => entry?.overrides && Object.prototype.hasOwnProperty.call(entry.overrides, budgetId));
      if (hasResetOverride) messageError('budget: reset did not clear override');
    }
  } catch (error) {
    messageError('budget flow: ' + error.message);
  }

  try {
    await deepPage.goto(started.url + 'index.html#/plans', { waitUntil: 'domcontentloaded' });
    await waitForApp(deepPage);
    const planWishButton = deepPage.locator('[data-action="wish"]').first();
    if (!(await planWishButton.count())) messageError('wishlist: no plan wish button found');
    else await planWishButton.click();
    const storedWishState = await deepPage.evaluate(() => JSON.parse(localStorage.getItem('yunnanEscape2027:state:v1') || '{}'));
    if (!Object.keys(storedWishState.wishes || {}).length) messageError('wishlist: click was not persisted');
    await deepPage.goto(started.url + 'index.html#/wishlist', { waitUntil: 'domcontentloaded' });
    await waitForApp(deepPage);
    if (!(await deepPage.locator('[data-field="wish-status"]').count())) messageError('wishlist: saved item status control missing');
    const rank = deepPage.locator('[data-field="vote-rank"]').first();
    if (await rank.count() && await rank.locator('option:not([value=""])').count()) {
      await rank.selectOption({ index: 1 });
    }
    await deepPage.locator('[data-action="share"]').click();
    await deepPage.waitForSelector('[data-action="copy"]', { timeout: 5000 });
    const shareText = await deepPage.locator('#copy-text').inputValue();
    if (!shareText.includes('#/wishlist/')) messageError('share: generated text is not a wishlist link');
    const partnerPage = await browser.newPage({ viewport: { width: 390, height: 900 } });
    await partnerPage.goto(shareText, { waitUntil: 'domcontentloaded' });
    await waitForApp(partnerPage);
    if (!(await partnerPage.locator('[data-action="accept-share"]').count())) messageError('share: partner preview did not open');
    else {
      await partnerPage.locator('[data-action="accept-share"]').click();
      await waitForApp(partnerPage);
      if (!(await partnerPage.getByText('两人选择对比').count())) messageError('share: partner merge did not render');
    }
    await partnerPage.close();
  } catch (error) {
    messageError('wishlist/share flow: ' + error.message);
  }
  await deepPage.close();

  const offline = path.join(projectRoot, 'deliverables', 'Yunnan_Escape_2027_Offline.html');
  if (fs.existsSync(offline)) {
    const offlinePage = await browser.newPage({ viewport: { width: 390, height: 900 } });
    try {
      await offlinePage.goto('file://' + offline + '#/home', { waitUntil: 'domcontentloaded' });
      await inspectPage(offlinePage, 'offline-390', { screenshot: true });
    } catch (error) {
      messageError('offline: ' + error.message);
    } finally {
      await offlinePage.close();
    }
  } else {
    messageError('offline deliverable is missing');
  }
}

try {
  await run();
} catch (error) {
  messageError(error.message);
} finally {
  await browser?.close();
  if (server && !server.killed) server.kill('SIGTERM');
}

const summary = {
  servedRoot: path.relative(projectRoot, servedRoot) || '.',
  viewports,
  deepLinks,
  failures,
  passed: failures.length === 0,
  generatedAt: new Date().toISOString()
};
fs.writeFileSync(path.join(outputDirectory, 'smoke-summary.json'), JSON.stringify(summary, null, 2) + '\n');
if (failures.length) process.exit(1);
console.log('e2e: OK (' + viewports.length + ' viewports, ' + deepLinks.length + ' deep links)');
