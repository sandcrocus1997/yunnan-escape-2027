import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { createGuangxi } from '../tooling/guangxi-data.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const album = createGuangxi(root);
const places = new Map(album.places.map((place) => [place.id, place]));
const photos = new Map(album.photos.map((photo) => [photo.id, photo]));
const tiers = ['value', 'balanced', 'premium'];
const plans = ['liuzhou-yangshuo-hezhou', 'liuzhou-yangshuo', 'liuzhou-nanning'];
const oldGuangxiNames = /崇左|北海|chongzuo|beihai/i;
const expectedStages = {
  'liuzhou-yangshuo-hezhou': ['liuzhou', 'yangshuo', 'hezhou'],
  'liuzhou-yangshuo': ['liuzhou', 'yangshuo'],
  'liuzhou-nanning': ['liuzhou', 'nanning'],
};
const expectedNights = {
  'liuzhou-yangshuo-hezhou': {
    7: [2, 2, 2],
    8: [2, 3, 2],
    9: [2, 3, 3],
  },
  'liuzhou-yangshuo': { 7: [2, 4], 8: [2, 5], 9: [2, 6] },
  'liuzhou-nanning': { 7: [2, 4], 8: [2, 5], 9: [2, 6] },
};

function daysFor(plan, count, extra = 'hezhou') {
  const key = plan.id === 'liuzhou-yangshuo-hezhou' && count === 9 && extra === 'yangshuo'
    ? '9-yangshuo'
    : String(count);
  assert.ok(plan.itineraries[key], `${plan.id} is missing ${key} itinerary`);
  return plan.itineraries[key].map((id) => plan.days.find((day) => day.id === id));
}

function overnightCounts(days, stages) {
  return stages.map((cityId) => days.filter((day) => day.overnight && day.cityId === cityId).length);
}

function assertShortDriveMetadata(plan) {
  assert.ok(plan.shortDrive, `${plan.id} is missing the short-drive route badge`);
  assert.match(plan.shortDrive, /1\.8|2(?:\.0)?|2\.5|满电直达|免中途/u, `${plan.id} short-drive copy`);
  assert.ok(Array.isArray(plan.driveLegs) && plan.driveLegs.length >= 1, `${plan.id} is missing drive legs`);

  for (const leg of plan.driveLegs) {
    const from = String(leg.from || '');
    const to = String(leg.to || '');
    assert.ok(from && to, `${plan.id} has an unnamed drive leg`);
    const legText = JSON.stringify(leg);
    assert.notEqual(to, '汕头', `${plan.id} includes a long-distance return in its local drive legs`);
    const time = String(leg.time || leg.duration || '');
    const maxHours = /南宁|nanning/i.test(`${from} ${to}`) ? 3 : 2.5;
    const rawMinutes = Array.isArray(leg.minutes) ? Math.max(...leg.minutes) : Number(leg.minutes);
    const hours = Number.isFinite(rawMinutes) ? rawMinutes / 60 : Number(leg.hours);
    if (Number.isFinite(hours)) assert.ok(hours <= maxHours, `${plan.id} leg exceeds ${maxHours}h: ${legText}`);
    else {
      const match = [...time.matchAll(/(\d+(?:\.\d+)?)\s*小时/gu)];
      assert.ok(match.length, `${plan.id} drive leg has no readable duration: ${legText}`);
      assert.ok(match.every((item) => Number(item[1]) <= maxHours), `${plan.id} leg exceeds ${maxHours}h: ${legText}`);
    }
  }
}

test('Guangxi exposes the three short-drive routes and correct 7/8/9 night splits', () => {
  assert.deepEqual(album.plans.map((plan) => plan.id), plans);
  for (const plan of album.plans) {
    const stages = expectedStages[plan.id];
    assert.ok(stages, `unexpected Guangxi plan ${plan.id}`);
    assert.ok(photos.has(plan.coverId), `${plan.id} is missing a local cover`);
    assert.deepEqual(plan.stays.map(({ cityId }) => cityId), stages);
    assertShortDriveMetadata(plan);

    for (const count of [7, 8, 9]) {
      const days = daysFor(plan, count);
      assert.equal(days.length, count, `${plan.id} has the wrong ${count}-day length`);
      assert.equal(new Set(days.map((day) => day.id)).size, count, `${plan.id} repeats a day`);
      assert.ok(days.every((day) => day.ev && photos.has(day.photoId)), `${plan.id} has an incomplete day`);
      assert.equal(days[0].cityId, 'liuzhou');
      assert.equal(days[1].cityId, 'liuzhou');
      assert.match(days[0].travel, /汕头/u);
      assert.match(days.at(-1).travel, /汕头/u);
      assert.doesNotMatch(days[0].travel + days[0].morning + days[0].afternoon, /飞机|航班|飞抵/u);
      assert.ok(days[0].chargeStops.length >= 2, `${plan.id} needs outbound charging stops`);
      assert.ok(days.at(-1).chargeStops.length >= 2, `${plan.id} needs return charging stops`);
      assert.deepEqual(overnightCounts(days, stages), expectedNights[plan.id][count],
        `${plan.id} ${count}-day overnight split`);

      const cityChanges = days.filter((day, index) => index > 0 && day.overnight && day.cityId !== days[index - 1].cityId);
      for (const day of cityChanges) {
        assert.deepEqual(day.chargeStops, [], `${plan.id} cross-city day ${day.id} should be a full-charge direct leg`);
      }
      for (const tier of tiers) {
        const budget = plan.budgets[count][tier];
        assert.ok(budget, `${plan.id} is missing ${count}-day ${tier} budget`);
        assert.deepEqual(budget.hotels.map((hotel) => hotel.nights), expectedNights[plan.id][count]);
        assert.deepEqual(budget.breakdown.map(({ label }) => label), [
          '高速过路费', '全程电费', '住处', '吃饭', '门票与体验', '行前预留',
        ]);
        for (const hotel of budget.hotels) {
          const place = places.get(hotel.id);
          assert.ok(place, `${plan.id} budget references unknown hotel ${hotel.id}`);
          assert.equal(place.tier, tier);
          assert.deepEqual([hotel.low, hotel.high], place.price.map((rate) => rate * hotel.nights));
        }
        assert.equal(budget.low, budget.breakdown.reduce((sum, item) => sum + item.low, 0));
        assert.equal(budget.high, budget.breakdown.reduce((sum, item) => sum + item.high, 0));
      }
    }

    if (plan.id === 'liuzhou-yangshuo-hezhou') {
      const yangshuoExtra = daysFor(plan, 9, 'yangshuo');
      assert.deepEqual(overnightCounts(yangshuoExtra, stages), [2, 4, 2],
        'main route Yangshuo extra-night option');
    }
    const dateNight = plan.dining.flatMap((stage) => stage.ids)
      .filter((id) => places.get(id)?.tag === '氛围约会');
    assert.ok(dateNight.length >= 2, `${plan.id} needs at least two date-night options across its route`);
  }
  assert.doesNotMatch(JSON.stringify(album), oldGuangxiNames,
    'archived Chongzuo/Beihai names must not leak into public Guangxi data');
});

test('all public Guangxi places have usable media, three hotel tiers and food choices', () => {
  const cityIds = ['liuzhou', 'yangshuo', 'hezhou', 'nanning'];
  for (const city of cityIds) {
    const local = album.places.filter((place) => place.cityId === city);
    const stays = local.filter((item) => item.type === 'hotel');
    const food = local.filter((item) => item.type === 'food');
    assert.ok(stays.length >= 3 && stays.length <= 4, `${city} must have 3–4 hotel choices`);
    assert.ok(food.length >= (city === 'hezhou' ? 4 : 5) && food.length <= 6,
      `${city} has an incomplete food selection`);
    for (const tier of tiers) assert.ok(stays.some((stay) => stay.tier === tier),
      `${city} must expose a hotel for the ${tier} budget tier`);
    assert.ok(food.filter((item) => item.tag === '氛围约会').length >= 1, `${city} needs a date-night option`);
    for (const stay of stays) {
      assert.ok(stay.parking && stay.charging && stay.heating && stay.room && stay.opened && stay.rating, stay.id);
      assert.doesNotMatch(stay.name, /民宿|客栈|农家乐/u);
      assert.match(new URL(stay.bookingUrl).hostname, /(?:^|\.)ctrip\.com$/);
    }
    for (const place of local) {
      assert.match(place.bookingUrl, /^https:\/\//);
      assert.ok(photos.has(place.photoId), place.id);
      assert.ok(place.price[0] > 0 && place.price[1] >= place.price[0], place.id);
    }
  }
  for (const photo of photos.values()) {
    assert.ok(photo.author && photo.license && photo.licenseUrl);
    for (const file of [photo.src, photo.jpeg]) {
      assert.match(file, /^assets\/images\/guangxi\//);
      assert.ok(fs.statSync(root + file).size < 768 * 1024, file);
    }
  }
  assert.doesNotMatch(JSON.stringify(album), /\b(?:null|SOC)\b|待核实|置信度|LOW-MEDIUM/i);
});
