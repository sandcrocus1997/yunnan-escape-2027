import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baseFromEnv = process.env.QA_URL || '';
const output = path.join(root, 'output', 'playwright', 'album-after', 'flows-summary.json');
const failures = [];
let server;
let browser;

function fail(message) {
  failures.push(message);
  console.error('FAIL ' + message);
}

function executable() {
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
    server = spawn(process.execPath, [path.join(root, 'tooling', 'serve.mjs')], {
      cwd: root,
      env: { ...process.env, SERVE_ROOT: path.join(root, 'dist'), PORT: '0', HOST: '127.0.0.1' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('local server did not become ready')), 15000);
    server.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      const match = stdout.match(/READY (http:\/\/127\.0\.0\.1:\d+\/)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    server.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    server.on('error', reject);
    server.on('exit', (code) => {
      if (code && !stdout.includes('READY')) reject(new Error('server exited ' + code + ': ' + stderr));
    });
  });
}

async function launch() {
  const options = { headless: true };
  const pathToChrome = executable();
  if (pathToChrome) options.executablePath = pathToChrome;
  try {
    return await chromium.launch(options);
  } catch (error) {
    if (!pathToChrome) throw error;
    delete options.executablePath;
    return chromium.launch(options);
  }
}

async function ready(page, view) {
  await page.waitForSelector('#main[data-view="' + view + '"]', { timeout: 20000 });
  await page.waitForFunction(() => document.querySelector('#main')?.getAttribute('aria-busy') !== 'true', null, { timeout: 20000 });
}

async function decodeAndScan(page, label) {
  await page.evaluate(() => {
    for (const image of document.images) {
      image.loading = 'eager';
      image.decoding = 'sync';
      image.scrollIntoView({ block: 'center' });
    }
    window.scrollTo(0, 0);
  });
  try {
    await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0), null, { timeout: 10000 });
  } catch {
    fail(label + ': image did not decode');
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  const detail = page.locator('details.day-details, details').first();
  if (await detail.count() && await detail.getAttribute('open') === null) await detail.locator('summary').first().click();
  const text = await page.locator('body').innerText();
  const forbidden = ['LOW-MEDIUM', 'low-medium', 'null', '待核实', '无法复核', '待补充', 'high-speed rail'];
  const hits = forbidden.filter((term) => text.includes(term));
  if (hits.length) fail(label + ': forbidden language ' + hits.join(', '));
}

async function open(page, base, hash, view) {
  await page.goto(base + hash, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await ready(page, view);
  await decodeAndScan(page, hash);
  const layout = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    legacy: ['#rank-list', '.ranking-row', '[data-field]', '[data-action]', '[data-weight]', '[data-budget]'].filter((selector) => document.querySelector(selector)),
    engineeringText: ['目的地决策中心', '归一化权重', '滑块数值', '综合第'].filter((text) => document.body.innerText.includes(text))
  }));
  if (layout.overflow) fail(hash + ': horizontal overflow');
  if (layout.legacy.length) fail(hash + ': legacy selectors ' + layout.legacy.join(', '));
  if (layout.engineeringText.length) fail(hash + ': engineering text ' + layout.engineeringText.join(', '));
}

async function selectPlan(page, plan) {
  const control = page.locator('[data-choice-plan="' + plan + '"]').first();
  if (!(await control.count())) {
    fail('plan choice missing ' + plan);
    return;
  }
  await control.click();
  if (await page.locator('#main').getAttribute('data-active-plan') !== plan) fail('active plan mismatch ' + plan);
}

async function run() {
  const base = baseFromEnv || await startServer();
  browser = await launch();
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
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  for (const [hash, view] of [['#/home', 'home'], ['#/itinerary', 'itinerary'], ['#/stay-food', 'stay-food'], ['#/summary', 'summary']]) {
    try {
      await open(page, base, hash, view);
      if (view !== 'home') {
        for (const plan of ['dali', 'tengchong', 'xishuangbanna']) await selectPlan(page, plan);
      }
    } catch (error) {
      fail(hash + ': ' + error.message);
    }
  }

  try {
    await open(page, base, '#/home', 'home');
    const favorite = page.locator('[data-favorite]').first();
    if (!(await favorite.count())) fail('favorite control missing');
    else {
      const id = await favorite.getAttribute('data-favorite');
      await favorite.click();
      if (await favorite.getAttribute('aria-pressed') !== 'true') fail('favorite not pressed');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(page, 'home');
      if (await page.locator('[data-favorite="' + id + '"]').getAttribute('aria-pressed') !== 'true') fail('favorite not persisted');
    }
  } catch (error) {
    fail('favorite flow: ' + error.message);
  }

  try {
    await open(page, base, '#/summary', 'summary');
    const copy = page.locator('[data-copy-reply]').first();
    if (!(await copy.count())) fail('copy reply control missing');
    else {
      await copy.click();
      if (!(await page.locator('#reply-text:visible').count())) fail('copy reply has no fallback');
      const closeReply = page.locator('[data-close-overlay]').first();
      if (await closeReply.count()) await closeReply.click();
    }
  } catch (error) {
    fail('copy reply flow: ' + error.message);
  }

  try {
    await open(page, base, '#/summary', 'summary');
    for (const tier of ['value', 'balanced', 'premium']) {
      const control = page.locator('[data-tier="' + tier + '"]').first();
      if (!(await control.count())) fail('tier missing ' + tier);
      else {
        await control.click();
        if (await control.getAttribute('aria-pressed') !== 'true') fail('tier not pressed ' + tier);
      }
    }
  } catch (error) {
    fail('tier flow: ' + error.message);
  }

  await context.close();
  if (errors.length) fail('runtime errors ' + errors.join(' | '));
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

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify({ failures, passed: failures.length === 0, generatedAt: new Date().toISOString() }, null, 2) + '\n');
if (failures.length) process.exit(1);
console.log('album flows: OK');
