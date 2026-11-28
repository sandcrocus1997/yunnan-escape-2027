import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const qaUrl = process.env.QA_URL || '';
const outputRoot = path.join(root, 'output', 'playwright', 'guangxi');
const regions = {
  yunnan: ['dali', 'tengchong', 'xishuangbanna'],
  guangxi: ['liuzhou-yangshuo-hezhou', 'liuzhou-yangshuo', 'liuzhou-nanning']
};
const guangxiCities = {
  'liuzhou-yangshuo-hezhou': ['liuzhou', 'yangshuo', 'hezhou'],
  'liuzhou-yangshuo': ['liuzhou', 'yangshuo'],
  'liuzhou-nanning': ['liuzhou', 'nanning']
};
const guangxiNights = {
  'liuzhou-yangshuo-hezhou': { 7: [2, 2, 2], 8: [2, 3, 2], 9: [2, 3, 3] },
  'liuzhou-yangshuo': { 7: [2, 4], 8: [2, 5], 9: [2, 6] },
  'liuzhou-nanning': { 7: [2, 4], 8: [2, 5], 9: [2, 6] }
};
const archivedGuangxiNames = /崇左|北海|chongzuo|beihai/i;
const routes = [
  { name: 'home', hash: '#/home', view: 'home' },
  { name: 'itinerary', hash: '#/itinerary', view: 'itinerary' },
  { name: 'stay-food', hash: '#/stay-food', view: 'stay-food' },
  { name: 'summary', hash: '#/summary', view: 'summary' }
];
const viewports = [
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '1440x900', width: 1440, height: 900, mobile: false }
];
const tiers = ['value', 'balanced', 'premium'];
const daysOptions = [7, 8, 9];
const dateEnds = { 7: 22, 8: 23, 9: 24 };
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
    if (!pathToChrome) throw new Error('Chromium is unavailable. Run npx playwright install chromium. ' + error.message);
    delete options.executablePath;
    return chromium.launch(options);
  }
}

function urlFor(base, hash) {
  return base.replace(/\/$/, '/') + hash;
}

function numbers(text) {
  return [...String(text).matchAll(/¥?\s*([0-9][0-9,]*(?:\.\d+)?)/g)].map((match) => Number(match[1].replaceAll(',', '')));
}

function compact(text) {
  return text.replace(/\s+/g, '');
}

async function waitForView(page, view, region = null, plan = null) {
  const selector = '#main[data-view="' + view + '"]' + (region ? '[data-active-region="' + region + '"]' : '') + (plan ? '[data-active-plan="' + plan + '"]' : '');
  await page.waitForSelector(selector, { timeout: 15000 });
  await page.waitForFunction(() => document.querySelector('#main')?.getAttribute('aria-busy') !== 'true', null, { timeout: 15000 });
}

async function assertMainRegion(page, region, label) {
  const state = await page.locator('#main').evaluate((main) => ({
    activeRegion: main.getAttribute('data-active-region'),
    controls: [...document.querySelectorAll('.region-switch [data-region-choice]')].map((control) => ({
      region: control.getAttribute('data-region-choice'),
      pressed: control.getAttribute('aria-pressed')
    }))
  }));
  if (state.activeRegion !== region) fail(label + ': main data-active-region is inconsistent (' + (state.activeRegion || 'missing') + ')');
  const active = state.controls.find((control) => control.region === region);
  if (!active) fail(label + ': missing region switch control for ' + region);
  else if (active.pressed !== 'true') fail(label + ': active region switch is not aria-pressed=true for ' + region);
  for (const control of state.controls) {
    if (control.region !== region && control.pressed !== 'false') {
      fail(label + ': inactive region switch is not aria-pressed=false for ' + control.region);
    }
  }
}

async function assertArchivedNamesAbsent(page, label) {
  const text = await page.locator('body').innerText();
  if (archivedGuangxiNames.test(text)) fail(label + ': archived Guangxi city name leaked into the public view');
  if (/LOW-MEDIUM|\bnull\b|待核实|无法复核|待补充|high-speed rail/i.test(text)) {
    fail(label + ': engineering or unprocessed research copy leaked into the public view');
  }
}

async function assertRouteDriveCards(page, label) {
  const badges = page.locator('[data-short-drive]');
  if (await badges.count() !== regions.guangxi.length) {
    fail(label + ': expected one short-drive badge per Guangxi route card');
  }
  const copy = await badges.allInnerTexts();
  if (copy.some((text) => !/(?:1\.8|2(?:\.0)?|2\.5|满电直达|免中途)/u.test(text))) {
    fail(label + ': a route card is missing its ≤2.5 hour full-charge drive span');
  }
}

function attachResourceChecks(page, base, resourceFailures) {
  let origin = '';
  try {
    origin = new URL(base).origin;
  } catch {}
  page.on('response', (response) => {
    if (response.status() < 400) return;
    const request = response.request();
    if (!origin || response.url().startsWith(origin) || request.resourceType() === 'image') resourceFailures.push(`${response.status()} ${response.url()}`);
  });
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText === 'net::ERR_ABORTED') return;
    if (!origin || request.url().startsWith(origin) || request.resourceType() === 'image') resourceFailures.push(`${request.failure()?.errorText || 'request failed'} ${request.url()}`);
  });
}

async function ensureLocalImages(page, base, label) {
  await page.evaluate(() => {
    for (const image of document.images) {
      image.loading = 'eager';
      image.decoding = 'sync';
    }
    window.scrollTo(0, 0);
  });
  try {
    await page.waitForFunction(() => [...document.images].every((image) => image.complete && image.naturalWidth > 0), null, { timeout: qaUrl ? 35000 : 10000 });
  } catch {
    fail(label + ': local pictures did not all decode');
  }
  let origin = '';
  try {
    origin = new URL(base).origin;
  } catch {}
  const result = await page.evaluate((siteOrigin) => {
    const images = [...document.images].map((image) => ({ url: image.currentSrc || image.src, width: image.naturalWidth, height: image.naturalHeight }));
    return {
      broken: images.filter((image) => image.width <= 0 || image.height <= 0).map((image) => image.url),
      remote: images.filter((image) => /^https?:/i.test(image.url) && !image.url.startsWith(siteOrigin)).map((image) => image.url),
      data: images.filter((image) => image.url.startsWith('data:')).map((image) => image.url.slice(0, 32))
    };
  }, origin);
  if (result.broken.length) fail(label + ': broken local pictures ' + result.broken.join(', '));
  if (result.remote.length || result.data.length) fail(label + ': picture source is not a local asset ' + result.remote.concat(result.data).join(', '));
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function assertLayout(page, viewport, label) {
  const result = await page.evaluate(() => {
    const visible = (element) => Boolean(element && getComputedStyle(element).display !== 'none' && getComputedStyle(element).visibility !== 'hidden');
    const mobile = document.querySelector('.mobile-nav');
    const desktop = document.querySelector('.desktop-nav');
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      header: [...document.querySelectorAll('header')].some(visible),
      mobile: visible(mobile),
      desktop: visible(desktop)
    };
  });
  if (result.overflow) fail(viewport.name + '/' + label + ': horizontal overflow');
  if (!result.header) fail(viewport.name + '/' + label + ': header is hidden');
  if (viewport.mobile && !result.mobile) fail(viewport.name + '/' + label + ': mobile nav is hidden');
  if (!viewport.mobile && result.mobile) fail(viewport.name + '/' + label + ': mobile nav is visible on desktop');
  if (!viewport.mobile && !result.desktop) fail(viewport.name + '/' + label + ': desktop nav is hidden');
}

async function open(page, base, route, viewport, label, resourceFailures, region = null, plan = null) {
  const before = resourceFailures.length;
  await page.goto(urlFor(base, route.hash), { waitUntil: 'domcontentloaded', timeout: 30000 });
  await waitForView(page, route.view, region, plan);
  if (region) await assertMainRegion(page, region, label);
  await ensureLocalImages(page, base, label);
  if (region === 'guangxi') await assertArchivedNamesAbsent(page, label);
  await assertLayout(page, viewport, label);
  if (resourceFailures.length > before) fail(label + ': resource failures ' + resourceFailures.slice(before).join(' | '));
}

async function chooseRegion(page, region, label) {
  const selector = '.region-switch [data-region-choice="' + region + '"]';
  const choice = page.locator(selector).first();
  if (!(await choice.count())) {
    fail(label + ': missing ' + selector);
    return false;
  }
  await choice.click();
  try {
    await page.waitForFunction((expected) => document.querySelector('#main')?.getAttribute('data-active-region') === expected, region, { timeout: 5000 });
    await assertMainRegion(page, region, label);
  } catch {
    fail(label + ': active region did not become ' + region);
  }
  return true;
}

async function choosePlan(page, plan, label) {
  const choice = page.locator('[data-choice-plan="' + plan + '"]').first();
  if (!(await choice.count())) {
    fail(label + ': missing [data-choice-plan="' + plan + '"]');
    return false;
  }
  await choice.click();
  try {
    await page.waitForFunction((expected) => document.querySelector('#main')?.getAttribute('data-active-plan') === expected, plan, { timeout: 5000 });
  } catch {
    fail(label + ': active plan did not become ' + plan);
  }
  return true;
}

async function chooseDays(page, days, label) {
  const choice = page.locator('[data-days="' + days + '"]').first();
  if (!(await choice.count())) {
    fail(label + ': missing [data-days="' + days + '"]');
    return false;
  }
  await choice.evaluate((element) => element.closest('details')?.setAttribute('open', ''));
  await choice.click();
  if (await page.locator('[data-days="' + days + '"]').first().getAttribute('aria-pressed') !== 'true') fail(label + ': ' + days + ' day control did not persist as active');
  return true;
}

async function assertItinerary(page, days, label) {
  const dayCount = await page.evaluate(() => new Set([
    ...document.querySelectorAll('.day-card'),
    ...document.querySelectorAll('[data-day-card]'),
    ...document.querySelectorAll('[data-day-id]')
  ]).size);
  if (dayCount !== days) fail(label + ': expected ' + days + ' diary cards, got ' + dayCount);
  const text = compact(await page.locator('body').innerText());
  if (!text.includes('1月16日')) fail(label + ': missing 1月16日 start date');
  if (!text.includes('1月' + dateEnds[days] + '日')) fail(label + ': missing 1月' + dateEnds[days] + '日 end date');
  const evNotes = page.locator('[data-ev-note]');
  if (!(await evNotes.count())) fail(label + ': missing [data-ev-note] diary note');
  const empty = await evNotes.evaluateAll((notes) => notes.filter((note) => !note.textContent.trim()).length);
  if (empty) fail(label + ': empty [data-ev-note] diary note');
  if (!/停车/.test(await page.locator('body').innerText())) fail(label + ': missing parking details');
  if (!/充电|电费/.test(await page.locator('body').innerText())) fail(label + ': missing charging details');
}

async function assertDriveLegs(page, plan, label) {
  const legs = page.locator('[data-drive-legs]');
  if (await legs.count() !== 1) {
    fail(label + ': missing [data-drive-legs] itinerary block');
    return;
  }
  const text = await legs.innerText();
  if (!/(?:1\.8|2(?:\.0)?|2\.5|满电直达|免中途)/u.test(text)) {
    fail(label + ': itinerary drive legs do not show a short cross-city span');
  }
  const legRows = legs.locator('li');
  if (await legRows.count() < 1) fail(label + ': itinerary drive legs are empty');
  if (await legRows.locator('a').count()) fail(label + ': itinerary lists a stop along a short cross-city leg');
  const rowText = await legRows.locator('p:first-child span').allInnerTexts();
  if (rowText.length !== await legRows.count()) fail(label + ': each cross-city leg should show its planning time');
  const maxHours = plan === 'liuzhou-nanning' ? 3 : 2.5;
  for (const row of rowText) {
    const matches = [...row.matchAll(/(\d+(?:\.\d+)?)\s*小时/gu)];
    if (matches.some((match) => Number(match[1]) > maxHours)) fail(label + ': cross-city drive exceeds ' + maxHours + ' hours: ' + row);
  }
  if (!guangxiCities[plan]) fail(label + ': unknown Guangxi plan city map');
}

async function assertItineraryNights(page, plan, days, label, expected) {
  const cityLabels = await page.locator('.day-card .day-meta span:nth-child(3)').allInnerTexts();
  if (!cityLabels.length) {
    fail(label + ': itinerary day cards do not expose city labels');
    return;
  }
  const cityName = { liuzhou: '柳州', yangshuo: '阳朔', hezhou: '贺州', nanning: '南宁' };
  const counts = guangxiCities[plan].map((city) => cityLabels.filter((name) => name.trim() === cityName[city]).length);
  if (counts.some((count, index) => count < expected[index])) {
    fail(label + ': itinerary city sequence is shorter than expected ' + expected.join('/'));
  }
}

async function assertMainExtraNight(page, label) {
  const choices = page.locator('[data-extra-night]');
  if (await choices.count() !== 2) {
    fail(label + ': main route must expose Hezhou/Yangshuo extra-night choices');
    return;
  }
  await page.locator('[data-extra-night="yangshuo"]').click();
  await assertItineraryNights(page, 'liuzhou-yangshuo-hezhou', 9, label + '/yangshuo', [2, 4, 2]);
  if (await page.locator('[data-extra-night="yangshuo"]').getAttribute('aria-pressed') !== 'true') {
    fail(label + ': Yangshuo extra-night choice did not persist');
  }
  await page.locator('[data-extra-night="hezhou"]').click();
  await assertItineraryNights(page, 'liuzhou-yangshuo-hezhou', 9, label + '/hezhou', [2, 3, 3]);
  if (await page.locator('[data-extra-night="hezhou"]').getAttribute('aria-pressed') !== 'true') {
    fail(label + ': Hezhou extra-night choice did not persist');
  }
}

async function tierSnapshot(page, label, requirePrices = false) {
  const controls = page.locator('[data-tier]');
  if (await controls.count() !== tiers.length) fail(label + ': expected exactly three budget tier controls');
  const snapshot = {};
  for (const tier of tiers) {
    const control = page.locator('[data-tier="' + tier + '"]').first();
    if (!(await control.count())) {
      fail(label + ': missing tier ' + tier);
      continue;
    }
    const text = (await control.innerText()).trim();
    const values = numbers(text);
    if (requirePrices && !values.length) fail(label + ': summary tier ' + tier + ' has no price values');
    const advice = await control.locator('[data-tier-advice], .tier-advice, small').allInnerTexts();
    snapshot[tier] = { text, values, advice: (advice.join(' ') || text).replace(/\s+/g, ' ').trim() };
  }
  return snapshot;
}

async function exerciseTiers(page, label, requirePrices = false) {
  const snapshot = await tierSnapshot(page, label, requirePrices);
  for (const tier of ['value', 'balanced', 'premium', 'balanced', 'value']) {
    const choice = page.locator('[data-tier="' + tier + '"]').first();
    if (!(await choice.count())) continue;
    await choice.click();
    for (const candidate of tiers) {
      const pressed = await page.locator('[data-tier="' + candidate + '"]').first().getAttribute('aria-pressed');
      if (pressed !== String(candidate === tier)) fail(label + ': aria-pressed mismatch for ' + candidate + ' after selecting ' + tier);
    }
  }
  const advice = tiers.map((tier) => snapshot[tier]?.advice || '');
  if (advice.some((value) => !value) || new Set(advice).size !== tiers.length) fail(label + ': tier advice is not distinct');
  return snapshot;
}

async function assertHotelStage(page, plan, label) {
  const cards = page.locator('[data-hotel-id][data-city-id]');
  const foodCards = page.locator('[data-food-id][data-city-id]');
  const count = await cards.count();
  const foodCount = await foodCards.count();
  if (count < 3) fail(label + ': expected at least three hotel cards');
  if (foodCount < 5) fail(label + ': expected at least five restaurant cards');
  const hotels = await cards.evaluateAll((elements) => elements.map((card) => ({
    id: card.getAttribute('data-hotel-id'),
    city: card.getAttribute('data-city-id'),
    tier: card.getAttribute('data-hotel-tier'),
    recommended: card.getAttribute('data-hotel-recommended')
  })));
  if (hotels.some((hotel) => !hotel.id || !hotel.city)) fail(label + ': hotel card missing data-hotel-id or data-city-id');
  if (hotels.some((hotel) => hotel.recommended !== null && hotel.recommended !== 'true')) fail(label + ': data-hotel-recommended must only be true when present');
  const expectedCities = guangxiCities[plan] || [];
  const foods = await foodCards.evaluateAll((elements) => elements.map((card) => ({ id: card.getAttribute('data-food-id'), city: card.getAttribute('data-city-id') })));
  if (hotels.some((hotel) => !hotel.tier)) fail(label + ': hotel card missing data-hotel-tier');
  if (foods.some((food) => !food.id) || new Set(foods.map((food) => food.id)).size !== foods.length) fail(label + ': restaurant IDs are missing or duplicated');
  for (const city of expectedCities) {
    const cityHotels = hotels.filter((hotel) => hotel.city === city);
    const cityFoods = foods.filter((food) => food.city === city);
    if (cityHotels.length < 3 || cityHotels.length > 4) fail(label + ': ' + city + ' must have 3–4 hotel cards, got ' + cityHotels.length);
    const minFood = city === 'hezhou' ? 4 : 5;
    if (cityFoods.length < minFood || cityFoods.length > 6) fail(label + ': ' + city + ' must have ' + minFood + '–6 restaurant cards, got ' + cityFoods.length);
  }
  if (!expectedCities.length) fail(label + ': missing expected city map for ' + plan);
  return hotels;
}

async function assertDateNightRestaurants(page, label) {
  const filter = page.locator('[data-food-filter="氛围约会"]').first();
  if (await filter.count() !== 1) {
    fail(label + ': missing 氛围约会 restaurant filter');
    return;
  }
  await filter.click();
  if (await filter.getAttribute('aria-pressed') !== 'true') fail(label + ': 氛围约会 restaurant filter did not become active');
  const cards = page.locator('[data-food-id][data-city-id]');
  const count = await cards.count();
  if (count < 2) fail(label + ': expected at least two real 氛围约会 restaurant venues, got ' + count);
  const venues = await cards.evaluateAll((elements) => elements.map((card) => ({
    id: card.getAttribute('data-food-id'),
    city: card.getAttribute('data-city-id')
  })));
  if (venues.some((venue) => !venue.id || !venue.city)) fail(label + ': filtered 氛围约会 venue is missing stable id or city');
  const all = page.locator('[data-food-filter="全部"]').first();
  if (await all.count() === 1) {
    await all.click();
    if (await all.getAttribute('aria-pressed') !== 'true') fail(label + ': 全部 restaurant filter did not restore after 氛围约会 check');
  }
}

async function assertRecommendedTier(page, plan, tier, label) {
  const expectedCities = guangxiCities[plan] || [];
  const hotels = await page.locator('[data-hotel-id][data-city-id]').evaluateAll((elements) => elements.map((card) => ({
    city: card.getAttribute('data-city-id'),
    tier: card.getAttribute('data-hotel-tier'),
    recommended: card.getAttribute('data-hotel-recommended')
  })));
  for (const city of expectedCities) {
    const stage = hotels.filter((hotel) => hotel.city === city);
    if (!stage.length) {
      fail(label + ': missing hotel stage ' + city);
      continue;
    }
    if (stage[0].recommended !== 'true') fail(label + ': first ' + city + ' hotel is not recommended for ' + tier);
    if (stage[0].tier !== tier) fail(label + ': first ' + city + ' hotel tier does not match ' + tier);
    if (stage.slice(1).some((hotel) => hotel.recommended !== null)) fail(label + ': non-first ' + city + ' hotel has recommendation marker');
  }
}

async function assertPair(page, plan, hotels, label) {
  const pair = page.locator('#hotel-pair');
  if (await pair.count() !== 1) {
    fail(label + ': missing #hotel-pair');
    return [];
  }
  const items = pair.locator('li[data-nights]');
  const count = await items.count();
  if (count < 2 || count > 3) fail(label + ': hotel pair must contain two or three li[data-nights] items');
  if (await pair.locator('[data-hotel-link]').count() !== count) fail(label + ': hotel link count does not match hotel pair item count');
  const rows = await items.evaluateAll((elements) => elements.map((item) => {
    const link = item.querySelector('[data-hotel-link]');
    return { nights: item.getAttribute('data-nights'), id: link?.getAttribute('data-hotel-link'), href: link?.getAttribute('href') };
  }));
  const currentUrl = await page.url();
  if (rows.some((row) => !row.id || !row.href)) fail(label + ': hotel pair item missing direct link');
  if (rows.some((row) => new URL(row.href, currentUrl).hash !== '#/stay-food?hotel=' + encodeURIComponent(row.id))) fail(label + ': hotel pair link is not exact #/stay-food?hotel=id');
  if (rows.some((row) => !Number.isFinite(Number(row.nights)) || Number(row.nights) <= 0)) fail(label + ': hotel pair has invalid data-nights');
  if (rows.some((row) => !hotels.some((hotel) => hotel.id === row.id))) fail(label + ': hotel pair ID does not correspond to a stay-food hotel card');
  const total = pair.locator('.hotel-pair-total');
  if (await total.count() !== 1) fail(label + ': missing .hotel-pair-total');
  const totalValues = await total.count() ? numbers(await total.innerText()) : [];
  if (totalValues.length < 2 || totalValues[0] > totalValues[1]) fail(label + ': hotel pair total is not a low/high range');
  return rows;
}

async function assertRegionComparison(page, label) {
  const comparison = page.locator('#region-comparison');
  if (await comparison.count() !== 1) {
    fail(label + ': missing #region-comparison');
    return;
  }
  const text = await comparison.innerText();
  if (!/广西/.test(text) || !/云南/.test(text)) fail(label + ': region comparison does not include Guangxi and Yunnan');
  const compactText = compact(text);
  if (!/1月16日/.test(compactText) || !/1月(22|23|24)日/.test(compactText)) fail(label + ': region comparison is missing travel date evidence');
  const metrics = page.locator('#budget-metrics');
  if (await metrics.count() !== 1) {
    fail(label + ': summary is missing #budget-metrics');
    return;
  }
  const metricText = await metrics.innerText();
  for (const key of ['高速过路费', '全程电费', '住处', '吃饭', '门票与体验', '行前预留']) {
    if (!metricText.includes(key)) fail(label + ': summary budget is missing exact cost label ' + key);
  }
}

async function switchRegionsOnRoute(page, base, route, viewport, resourceFailures) {
  const label = viewport.name + '/' + route.name + '/region-switch';
  await open(page, base, route, viewport, label + '/yunnan', resourceFailures, 'yunnan');
  for (const region of ['guangxi', 'yunnan']) {
    if (!(await chooseRegion(page, region, label))) continue;
    await waitForView(page, route.view, region);
    const activePlan = await page.locator('#main').getAttribute('data-active-plan');
    if (!activePlan || !regions[region].includes(activePlan)) fail(label + ': active plan ' + activePlan + ' is not valid for ' + region);
  }
}

async function crossRegionPlanRetention(page, base, viewport, resourceFailures) {
  const label = viewport.name + '/cross-region-plan-retention';
  await open(page, base, routes[1], viewport, label + '/yunnan', resourceFailures, 'yunnan');
  await choosePlan(page, 'tengchong', label + '/tengchong');
  await chooseRegion(page, 'guangxi', label + '/to-guangxi');
  await waitForView(page, 'itinerary', 'guangxi');
  await choosePlan(page, 'liuzhou-yangshuo', label + '/yangshuo');
  await chooseRegion(page, 'yunnan', label + '/back-to-yunnan');
  await waitForView(page, 'itinerary', 'yunnan');
  if (await page.locator('#main').getAttribute('data-active-plan') !== 'tengchong') fail(label + ': Tengchong plan was not retained after returning to Yunnan');
  await chooseRegion(page, 'guangxi', label + '/back-to-guangxi');
  await waitForView(page, 'itinerary', 'guangxi');
  if (await page.locator('#main').getAttribute('data-active-plan') !== 'liuzhou-yangshuo') fail(label + ': Yangshuo plan was not retained after returning to Guangxi');
  await chooseRegion(page, 'yunnan', label + '/reset-to-yunnan');
  await waitForView(page, 'itinerary', 'yunnan');
}

async function legacyUrlSmoke(page, base, viewport, resourceFailures) {
  const legacy = [
    ['#/plans', 'home'],
    ['#/plan/dali', 'itinerary'],
    ['#/itinerary/dali', 'itinerary'],
    ['#/hotels/dali', 'stay-food'],
    ['#/food', 'stay-food'],
    ['#/wishlist', 'summary'],
    ['#/budget/dali', 'summary']
  ];
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForView(page, 'summary', 'yunnan');
  for (const [hash, view] of legacy) {
    const label = viewport.name + '/legacy-' + hash.slice(2).replaceAll('/', '-');
    const before = resourceFailures.length;
    await page.goto(urlFor(base, hash), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitForView(page, view, 'yunnan');
    await ensureLocalImages(page, base, label);
    await assertMainRegion(page, 'yunnan', label);
    const main = page.locator('#main');
    if (await main.getAttribute('data-active-region') !== 'yunnan') fail(label + ': legacy URL did not retain Yunnan region');
    if (resourceFailures.length > before) fail(label + ': resource failures ' + resourceFailures.slice(before).join(' | '));
  }
  const legacyGuangxi = [
    ['#/itinerary/liuzhou-chongzuo', 'liuzhou-yangshuo-hezhou'],
    ['#/itinerary/liuzhou-beihai', 'liuzhou-nanning']
  ];
  for (const [hash, expectedPlan] of legacyGuangxi) {
    const label = viewport.name + '/legacy-' + hash.slice(2).replaceAll('/', '-');
    const before = resourceFailures.length;
    await page.goto(urlFor(base, hash), { waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitForView(page, 'itinerary', 'guangxi', expectedPlan);
    await ensureLocalImages(page, base, label);
    await assertArchivedNamesAbsent(page, label);
    if (resourceFailures.length > before) fail(label + ': resource failures ' + resourceFailures.slice(before).join(' | '));
  }
}

async function runGuangxiPlan(page, base, plan, viewport, resourceFailures) {
  const label = viewport.name + '/' + plan;
  await open(page, base, routes[1], viewport, label + '/itinerary', resourceFailures, 'guangxi');
  await choosePlan(page, plan, label + '/itinerary');
  await waitForView(page, 'itinerary', 'guangxi', plan);
  await assertDriveLegs(page, plan, label + '/itinerary');
  for (const days of daysOptions) {
    await chooseDays(page, days, label + '/itinerary-' + days);
    await assertItinerary(page, days, label + '/itinerary-' + days);
    await assertItineraryNights(page, plan, days, label + '/itinerary-' + days, guangxiNights[plan][days]);
  }
  if (plan === 'liuzhou-yangshuo-hezhou') await assertMainExtraNight(page, label + '/itinerary-9-extra');
  fs.mkdirSync(path.join(outputRoot, viewport.name), { recursive: true });
  await page.screenshot({ path: path.join(outputRoot, viewport.name, plan + '-itinerary.png'), fullPage: false });
  await open(page, base, routes[2], viewport, label + '/stay-food', resourceFailures, 'guangxi');
  await choosePlan(page, plan, label + '/stay-food');
  const hotels = await assertHotelStage(page, plan, label + '/stay-food');
  await assertDateNightRestaurants(page, label + '/stay-food');
  await page.screenshot({ path: path.join(outputRoot, viewport.name, plan + '-stay-food.png'), fullPage: false });
  await exerciseTiers(page, label + '/stay-food');
  for (const tier of tiers) {
    await page.locator('[data-tier="' + tier + '"]').click();
    await assertRecommendedTier(page, plan, tier, label + '/stay-food-' + tier);
    await ensureLocalImages(page, base, label + '/stay-food-' + tier + '-images');
  }
  await open(page, base, routes[3], viewport, label + '/summary', resourceFailures, 'guangxi');
  await choosePlan(page, plan, label + '/summary');
  await exerciseTiers(page, label + '/summary', true);
  await ensureLocalImages(page, base, label + '/summary-images');
  await assertRegionComparison(page, label + '/summary');
  await assertPair(page, plan, hotels, label + '/summary');
  fs.mkdirSync(path.join(outputRoot, viewport.name), { recursive: true });
  await page.screenshot({ path: path.join(outputRoot, viewport.name, plan + '-summary.png'), fullPage: false });
}

async function persistence(page, base, viewport) {
  const label = viewport.name + '/persistence';
  await open(page, base, routes[2], viewport, label + '/stay-food', []);
  await chooseRegion(page, 'yunnan', label);
  await chooseRegion(page, 'guangxi', label);
  await choosePlan(page, 'liuzhou-nanning', label);
  await page.locator('[data-tier="premium"]').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitForView(page, 'stay-food', 'guangxi', 'liuzhou-nanning');
  if (await page.locator('[data-tier="premium"]').getAttribute('aria-pressed') !== 'true') fail(label + ': premium tier did not persist');
  await page.goto(urlFor(base, '#/summary'), { waitUntil: 'domcontentloaded' });
  await waitForView(page, 'summary', 'guangxi', 'liuzhou-nanning');
  if (await page.locator('[data-tier="premium"]').getAttribute('aria-pressed') !== 'true') fail(label + ': region/plan/tier did not persist across route');
  for (const [oldId, expectedPlan] of [['liuzhou-chongzuo', 'liuzhou-yangshuo-hezhou'], ['liuzhou-beihai', 'liuzhou-nanning']]) {
    await page.evaluate(({ oldId }) => {
      localStorage.setItem('yunnanEscape2027:album', JSON.stringify({
        guangxiPlan: oldId, region: 'guangxi', days: 8, tier: 'balanced', favorites: []
      }));
    }, { oldId });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForView(page, 'summary', 'guangxi', expectedPlan);
    if (await page.locator('#main').getAttribute('data-active-plan') !== expectedPlan) {
      fail(label + ': old stored plan ' + oldId + ' did not migrate to ' + expectedPlan);
    }
  }
}

async function crossRegionReply(page, base) {
  await page.goto(urlFor(base, '#/home?region=yunnan'));
  await waitForView(page, 'home', 'yunnan');
  await page.locator('[data-favorite="dali"]').click();
  await page.goto(urlFor(base, '#/stay-food'));
  await waitForView(page, 'stay-food', 'yunnan');
  await page.locator('.region-switch [data-region-choice="guangxi"]').click();
  await waitForView(page, 'stay-food', 'guangxi');
  await page.locator('[data-choice-plan="liuzhou-nanning"]').first().click();
  await waitForView(page, 'stay-food', 'guangxi', 'liuzhou-nanning');
  await page.locator('[data-tier="premium"]').click();
  const hotel = page.locator('[data-hotel-id] [data-favorite], [data-hotel-id] button[data-favorite]').first();
  const food = page.locator('[data-food-id] [data-favorite], [data-food-id] button[data-favorite]').first();
  if (await hotel.count()) await hotel.click();
  else fail('Cross-region WeChat reply could not find a Guangxi hotel favorite');
  if (await food.count()) await food.click();
  else fail('Cross-region WeChat reply could not find a Guangxi food favorite');
  await page.goto(urlFor(base, '#/summary'));
  await waitForView(page, 'summary', 'guangxi', 'liuzhou-nanning');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
  });
  await page.locator('[data-copy-reply]').click();
  const copy = await page.locator('#reply-text').inputValue();
  for (const phrase of ['广西', '柳州＋南宁', '品质升级', '昆明＋大理']) {
    if (!copy.includes(phrase)) fail('Cross-region WeChat reply is missing ' + phrase);
  }
  if (!copy.includes('想住的地方是') || !copy.includes('也想一起去吃')) fail('Cross-region WeChat reply did not include selected hotel and food');
  await page.locator('[data-close-overlay]').click();
}

async function run() {
  const base = qaUrl || await startServer();
  browser = await launch();
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, isMobile: viewport.mobile, hasTouch: viewport.mobile });
    const page = await context.newPage();
    const resourceFailures = [];
    const runtimeErrors = [];
    attachResourceChecks(page, base, resourceFailures);
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') runtimeErrors.push(message.text()); });
    try {
      for (const route of routes) await switchRegionsOnRoute(page, base, route, viewport, resourceFailures);
      await crossRegionPlanRetention(page, base, viewport, resourceFailures);
      await open(page, base, routes[0], viewport, viewport.name + '/guangxi-home', resourceFailures, 'yunnan');
      await chooseRegion(page, 'guangxi', viewport.name + '/guangxi-home');
      await assertRouteDriveCards(page, viewport.name + '/guangxi-home');
      await assertArchivedNamesAbsent(page, viewport.name + '/guangxi-home');
      const controls = page.locator('.region-switch [data-region-choice]');
      if (await controls.count() !== 2) fail(viewport.name + ': region switch must expose exactly Yunnan and Guangxi');
      fs.mkdirSync(path.join(outputRoot, viewport.name), { recursive: true });
      await page.screenshot({ path: path.join(outputRoot, viewport.name, 'region-switch.png'), fullPage: false });
      for (const plan of regions.guangxi) {
        try {
          await runGuangxiPlan(page, base, plan, viewport, resourceFailures);
        } catch (error) {
          fail(viewport.name + '/' + plan + ': ' + error.message);
        }
      }
      await persistence(page, base, viewport);
      await crossRegionReply(page, base);
      await legacyUrlSmoke(page, base, viewport, resourceFailures);
    } catch (error) {
      fail(viewport.name + ': ' + error.message);
    }
    if (runtimeErrors.length) fail(viewport.name + ': runtime errors ' + runtimeErrors.join(' | '));
    await context.close();
  }
}

try {
  await run();
} catch (error) {
  fail(error.message);
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
    setTimeout(() => { if (server && server.exitCode === null) server.kill('SIGKILL'); }, 1000).unref();
  }
}

fs.mkdirSync(outputRoot, { recursive: true });
fs.writeFileSync(path.join(outputRoot, 'summary.json'), JSON.stringify({
  qaUrl: Boolean(qaUrl), regions,
  plans: regions.guangxi,
  viewports,
  failures,
  passed: failures.length === 0,
  generatedAt: new Date().toISOString()
}, null, 2) + '\n');
if (failures.length) process.exit(1);
console.log('guangxi acceptance: OK (' + regions.guangxi.length + ' plans, ' + viewports.length + ' viewports)');
