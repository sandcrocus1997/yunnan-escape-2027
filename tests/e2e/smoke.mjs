import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const publicSite = process.env.QA_URL || '';
const outputDirectory = path.join(projectRoot, 'output', 'playwright', 'album-after');
const routes = [
  { name: 'home', hash: '#/home', view: 'home' },
  { name: 'itinerary', hash: '#/itinerary', view: 'itinerary' },
  { name: 'stay-food', hash: '#/stay-food', view: 'stay-food' },
  { name: 'summary', hash: '#/summary', view: 'summary' },
  { name: 'notes', hash: '#/notes', view: 'notes' },
  { name: 'print', hash: '#/print', view: 'print' }
];
const viewports = [
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '1440x900', width: 1440, height: 900, mobile: false }
];
const edgeViewports = [
  { name: '375x844', width: 375, height: 844, mobile: true },
  { name: '430x844', width: 430, height: 844, mobile: true }
];
const plans = ['dali', 'tengchong', 'xishuangbanna'];
const failures = [];
let server;
let browser;

function fail(message) {
  failures.push(message);
  console.error('FAIL ' + message);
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

function startServer() {
  return new Promise((resolve, reject) => {
    const servedRoot = path.join(projectRoot, 'dist');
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

async function launch() {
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
}

function routeUrl(base, hash) {
  return base.replace(/\/$/, '/') + hash;
}

async function waitForRoute(page, view) {
  await page.waitForSelector('#main[data-view="' + view + '"]', { timeout: 20000 });
  await page.waitForFunction(() => document.querySelector('#main')?.getAttribute('aria-busy') !== 'true', null, { timeout: 20000 });
}

async function decodeAllImages(page, label) {
  await page.evaluate(() => {
    for (const image of document.images) {
      image.loading = 'eager';
      image.decoding = 'sync';
      image.scrollIntoView({ block: 'center' });
    }
    window.scrollTo(0, 0);
  });
  try {
    await page.waitForFunction(
      () => [...document.images].every((image) => image.complete && image.naturalWidth > 0),
      null,
      { timeout: 10000 }
    );
  } catch {
    fail(label + ': one or more source images did not decode');
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function expandAndScan(page, label) {
  const detail = page.locator('details.day-details, details').first();
  if (await detail.count()) {
    const open = await detail.getAttribute('open');
    if (open === null) await detail.locator('summary').first().click();
  }
  const forbidden = ['LOW-MEDIUM', 'low-medium', 'null', '待核实', '无法复核', '待补充', 'high-speed rail'];
  const text = await page.locator('body').innerText();
  const hits = forbidden.filter((term) => text.includes(term));
  if (hits.length) fail(label + ': forbidden user-facing language ' + hits.join(', '));
}

async function assertLayout(page, viewportName, routeName) {
  const result = await page.evaluate(() => {
    const mobile = document.querySelector('.mobile-nav');
    const desktop = document.querySelector('.desktop-nav');
    const visible = (element) => Boolean(element && getComputedStyle(element).display !== 'none' && getComputedStyle(element).visibility !== 'hidden');
    const images = [...document.images].filter((image) => image.offsetParent !== null);
    return {
      width: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      headerVisible: [...document.querySelectorAll('header')].some(visible),
      mobileNavVisible: visible(mobile),
      desktopNavVisible: visible(desktop),
      imageCount: images.length,
      imagesDecoded: images.every((image) => image.complete && image.naturalWidth > 0),
      legacySelectors: ['#rank-list', '.ranking-row', '[data-field]', '[data-action]', '[data-weight]', '[data-budget]']
        .filter((selector) => document.querySelector(selector)),
      legacyText: ['目的地决策中心', '归一化权重', '滑块数值', '综合第'].filter((text) => document.body.innerText.includes(text))
    };
  });
  if (result.width > result.innerWidth + 1) fail(viewportName + '/' + routeName + ': horizontal overflow');
  if (!result.headerVisible) fail(viewportName + '/' + routeName + ': header is hidden');
  if (viewportName !== '1440x900' && !result.mobileNavVisible) fail(viewportName + '/' + routeName + ': mobile nav is hidden');
  if (viewportName === '1440x900' && result.mobileNavVisible) fail(viewportName + '/' + routeName + ': mobile nav is visible on desktop');
  if (viewportName === '1440x900' && !result.desktopNavVisible) fail(viewportName + '/' + routeName + ': desktop nav is hidden');
  if (result.imageCount && !result.imagesDecoded) fail(viewportName + '/' + routeName + ': visible image did not decode');
  if (result.legacySelectors.length) fail(viewportName + '/' + routeName + ': legacy selectors ' + result.legacySelectors.join(', '));
  if (result.legacyText.length) fail(viewportName + '/' + routeName + ': legacy text ' + result.legacyText.join(', '));
}

async function choosePlan(page, routeName) {
  const choices = page.locator('button[data-choice-plan]');
  const count = await choices.count();
  if (count < 3) {
    fail(routeName + ': expected three [data-choice-plan] controls');
    return;
  }
  for (const plan of plans) {
    const choice = page.locator('button[data-choice-plan="' + plan + '"]').first();
    if (!(await choice.count())) {
      fail(routeName + ': missing plan choice ' + plan);
      continue;
    }
    await choice.click();
    const active = await page.locator('#main').getAttribute('data-active-plan');
    if (active !== plan) fail(routeName + ': active plan did not become ' + plan);
  }
  await page.locator('button[data-choice-plan="dali"]').first().click();
}

async function captureHomePlanLinks(page, base, viewportName) {
  const links = page.locator('.plan-card-link');
  if (await links.count() < 3) {
    fail(viewportName + '/home: expected three .plan-card-link controls');
    return;
  }
  for (const plan of plans) {
    const link = page.locator('.plan-card-link[data-choice-plan="' + plan + '"]').first();
    if (!(await link.count())) {
      fail(viewportName + '/home: missing plan card link ' + plan);
      continue;
    }
    const href = await link.getAttribute('href');
    if (!href || !href.includes('#/itinerary')) fail(viewportName + '/home: plan card link does not target itinerary');
    await link.click();
    await waitForRoute(page, 'itinerary');
    await decodeAllImages(page, viewportName + '/home-' + plan);
    if (await page.locator('#main').getAttribute('data-active-plan') !== plan) fail(viewportName + '/home: click did not activate ' + plan);
    await page.screenshot({
      path: path.join(outputDirectory, viewportName, 'home-choice-' + plan + '.png'),
      fullPage: false
    });
    await page.goto(routeUrl(base, '#/home'), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitForRoute(page, 'home');
  }
}

async function visit(page, base, route, viewportName) {
  await page.goto(routeUrl(base, route.hash), { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForRoute(page, route.view);
  await decodeAllImages(page, viewportName + '/' + route.name);
  if (route.view === 'home') await captureHomePlanLinks(page, base, viewportName);
  await expandAndScan(page, viewportName + '/' + route.name);
  await assertLayout(page, viewportName, route.name);
  if (['itinerary', 'stay-food', 'summary'].includes(route.view)) await choosePlan(page, route.name);
  if (route.view === 'print' && await page.locator('.print-cover img').count()) {
    const decoded = await page.locator('.print-cover img').first().evaluate((image) => image.complete && image.naturalWidth > 0);
    if (!decoded) fail(viewportName + '/print: print cover did not decode');
  }
}

async function run() {
  const started = publicSite ? null : await startServer();
  server = started?.child;
  const base = publicSite || started.url;
  fs.mkdirSync(outputDirectory, { recursive: true });
  browser = await launch();
  for (const viewport of viewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.mobile,
      hasTouch: viewport.mobile,
      permissions: ['clipboard-read', 'clipboard-write']
    });
    await context.addInitScript(() => {
      try {
        if (navigator.clipboard) {
          Object.defineProperty(navigator.clipboard, 'writeText', {
            configurable: true,
            value: async () => { throw new Error('clipboard stub'); }
          });
        }
      } catch {}
    });
    const page = await context.newPage();
    const runtimeErrors = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') runtimeErrors.push(message.text());
    });
    for (const route of routes) {
      try {
        await visit(page, base, route, viewport.name);
        await page.screenshot({
          path: path.join(outputDirectory, viewport.name, route.name + '.png'),
          fullPage: false
        });
      } catch (error) {
        fail(viewport.name + '/' + route.name + ': ' + error.message);
      }
    }
    if (runtimeErrors.length) fail(viewport.name + ': runtime errors ' + runtimeErrors.join(' | '));
    await context.close();
  }

  for (const viewport of edgeViewports) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: true,
      hasTouch: true
    });
    const page = await context.newPage();
    try {
      await page.goto(routeUrl(base, '#/home'), { waitUntil: 'domcontentloaded', timeout: 30000 });
      await waitForRoute(page, 'home');
      await decodeAllImages(page, viewport.name + '/home');
      await expandAndScan(page, viewport.name + '/home');
      await assertLayout(page, viewport.name, 'home');
    } catch (error) {
      fail(viewport.name + '/home: ' + error.message);
    } finally {
      await context.close();
    }
  }

  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    permissions: ['clipboard-read', 'clipboard-write']
  });
  await context.addInitScript(() => {
    try {
      if (navigator.clipboard) {
        Object.defineProperty(navigator.clipboard, 'writeText', {
          configurable: true,
          value: async () => { throw new Error('clipboard stub'); }
        });
      }
    } catch {}
  });
  const page = await context.newPage();
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') runtimeErrors.push(message.text());
  });

  try {
    await visit(page, base, routes[0], '390x844');
    const favorite = page.locator('[data-favorite]').first();
    if (!(await favorite.count())) fail('favorites: no [data-favorite] control');
    else {
      const id = await favorite.getAttribute('data-favorite');
      await favorite.click();
      if (await favorite.getAttribute('aria-pressed') !== 'true') fail('favorites: ' + id + ' did not become pressed');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await waitForRoute(page, 'home');
      if (await page.locator('[data-favorite="' + id + '"]').getAttribute('aria-pressed') !== 'true') fail('favorites: state did not persist after reload');
    }
  } catch (error) {
    fail('favorites flow: ' + error.message);
  }

  try {
    await visit(page, base, routes.find((route) => route.name === 'summary'), '390x844');
    await page.screenshot({ path: path.join(outputDirectory, '390x844', 'summary-before-copy.png'), fullPage: false });
    const reply = page.locator('[data-copy-reply]').first();
    if (!(await reply.count())) fail('copy reply: no [data-copy-reply] control');
    else {
      await reply.click();
      const fallback = page.locator('#reply-text:visible');
      if (!(await fallback.count())) fail('copy reply: clipboard fallback did not open');
      await page.screenshot({ path: path.join(outputDirectory, '390x844', 'summary-after-copy.png'), fullPage: false });
      const closeReply = page.locator('[data-close-overlay]').first();
      if (await closeReply.count()) await closeReply.click();
    }
  } catch (error) {
    fail('copy reply flow: ' + error.message);
  }

  try {
    await visit(page, base, routes.find((route) => route.name === 'summary'), '390x844');
    for (const tier of ['value', 'balanced', 'premium']) {
      const control = page.locator('[data-tier="' + tier + '"]').first();
      if (!(await control.count())) {
        fail('tier: missing ' + tier);
        continue;
      }
      await control.click();
      if (await control.getAttribute('aria-pressed') !== 'true') fail('tier: ' + tier + ' is not pressed');
    }
  } catch (error) {
    fail('tier flow: ' + error.message);
  }
  if (runtimeErrors.length) fail('interactive flows: runtime errors ' + runtimeErrors.join(' | '));
  await context.close();
}

try {
  await run();
} catch (error) {
  fail(error.message);
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    setTimeout(() => {
      if (server && server.exitCode === null) server.kill('SIGKILL');
    }, 1000).unref();
  }
}

const summary = {
  publicSite: Boolean(publicSite),
  routes: routes.map((route) => route.hash),
  viewports,
  failures,
  passed: failures.length === 0,
  generatedAt: new Date().toISOString()
};
fs.writeFileSync(path.join(outputDirectory, 'smoke-summary.json'), JSON.stringify(summary, null, 2) + '\n');
if (failures.length) process.exit(1);
console.log('album smoke: OK (' + routes.length + ' routes, ' + viewports.length + ' viewports)');
