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

test('Guangxi always starts with two Liuzhou nights and retains the coastal overnight', () => {
  assert.deepEqual(album.plans.map((p) => p.id), [
    'liuzhou-chongzuo', 'liuzhou-yangshuo', 'liuzhou-beihai',
  ]);
  for (const plan of album.plans) {
    assert.ok(photos.has(plan.coverId));
    assert.equal(plan.stays[0].cityId, 'liuzhou');
    const stages = plan.stays.map(({ cityId }) => cityId);
    assert.deepEqual(stages, plan.id === 'liuzhou-beihai'
      ? ['liuzhou', 'nanning', 'beihai']
      : ['liuzhou', plan.id.split('-')[1]]);
    for (const count of [7, 8, 9]) {
      const days = plan.itineraries[count].map((id) => plan.days.find((day) => day.id === id));
      assert.equal(days.length, count);
      assert.equal(new Set(days.map((day) => day.id)).size, count);
      assert.ok(days.every((day) => day.ev && photos.has(day.photoId)));
      assert.equal(days[0].cityId, 'liuzhou');
      assert.equal(days[1].cityId, 'liuzhou');
      assert.match(days[0].travel, /汕头/u);
      assert.match(days.at(-1).travel, /汕头/u);
      assert.doesNotMatch(days[0].travel + days[0].morning + days[0].afternoon, /飞机|航班|飞抵/u);
      assert.ok(days[0].chargeStops.length >= 3);
      assert.ok(days.at(-1).chargeStops.length >= 3);
      if (plan.id === 'liuzhou-beihai') {
        assert.match(days.at(-1).travel, /沈海|沿海/u);
        assert.doesNotMatch(days.at(-1).chargeStops.map((stop) => stop.name).join(' '), /贵港|玉林/u);
      }
      for (const tier of tiers) {
        const budget = plan.budgets[count][tier];
        assert.deepEqual(budget.hotels.map((hotel) => hotel.nights), stages.length === 3
          ? [2, 1, count - 4] : [2, count - 3]);
        assert.deepEqual(budget.breakdown.map(({ label }) => label), [
          '高速过路费', '全程电费', '住处', '吃饭', '门票与体验', '行前预留',
        ]);
        for (const hotel of budget.hotels) {
          const place = places.get(hotel.id);
          assert.equal(place.tier, tier);
          assert.deepEqual([hotel.low, hotel.high], place.price.map((rate) => rate * hotel.nights));
        }
        assert.equal(budget.low, budget.breakdown.reduce((sum, item) => sum + item.low, 0));
        assert.equal(budget.high, budget.breakdown.reduce((sum, item) => sum + item.high, 0));
      }
    }
  }
});

test('all public Guangxi places have attribution and all five cities have choices', () => {
  for (const plan of album.plans) {
    const dateNight = plan.dining.flatMap((stage) => stage.ids)
      .filter((id) => places.get(id).tag === '氛围约会');
    assert.ok(dateNight.length >= 2, plan.id);
  }
  const cityIds = ['liuzhou', 'chongzuo', 'yangshuo', 'nanning', 'beihai'];
  for (const city of cityIds) {
    const local = album.places.filter((place) => place.cityId === city);
    const stays = local.filter((item) => item.type === 'hotel');
    const food = local.filter((item) => item.type === 'food');
    assert.ok(stays.length >= 3 && stays.length <= 4, city);
    assert.ok(food.length >= 5 && food.length <= 6, city);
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
