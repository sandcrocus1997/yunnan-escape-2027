import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createAlbum } from '../tooling/album-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const album = createAlbum(root);
const photos = new Map(album.photos.map((photo) => [photo.id, photo]));
const places = new Map(album.places.map((place) => [place.id, place]));

test('the album contains three routes and corresponding 7/8/9-day editions', () => {
  assert.deepEqual(
    album.plans.map((plan) => plan.id),
    ['dali', 'tengchong', 'xishuangbanna'],
  );
  for (const plan of album.plans) {
    assert.ok(photos.has(plan.coverId));
    assert.notEqual(
      photos.get(plan.coverId).src,
      'assets/images/xishuangbanna-tropical.webp',
    );
    assert.equal(new Set(plan.days.map((day) => day.title)).size, 9);
    for (const day of plan.days) assert.ok(photos.has(day.photoId), day.id);
    for (const days of [7, 8, 9]) {
      const itinerary = plan.itineraries[days];
      assert.equal(itinerary.length, days);
      assert.ok(
        itinerary.every((id) => plan.days.some((day) => day.id === id)),
      );
      assert.equal(
        plan.days.find((day) => day.id === itinerary[days - 1]).stay,
        '今晚回家',
      );
      for (const tier of Object.values(plan.budgets[days])) {
        assert.equal(
          tier.low,
          tier.breakdown.reduce((sum, item) => sum + item.low, 0),
        );
        assert.equal(
          tier.high,
          tier.breakdown.reduce((sum, item) => sum + item.high, 0),
        );
      }
    }
  }
});

test('every card references a local photo with credit and permissible size', () => {
  for (const place of album.places) {
    const photo = photos.get(place.photoId);
    assert.ok(photo, place.id);
    assert.match(place.bookingUrl, /^https:\/\//);
    assert.ok(place.address && place.hook, place.id);
    assert.ok(place.price?.[0] > 0 && place.price[0] <= place.price[1], place.id);
    if (place.id === 'food-xishuangbanna-manfeilong') {
      assert.match(photo.title, /烤鸡/);
      assert.doesNotMatch(photo.title, /菠萝饭/);
    }
  }
  for (const photo of photos.values()) {
    assert.ok(photo.author && photo.sourceUrl && photo.license);
    for (const file of [photo.src, photo.jpeg]) {
      assert.ok(fs.statSync(path.join(root, file)).size < 768 * 1024, file);
      assert.doesNotMatch(file, /insects|xishuangbanna-tropical/);
    }
  }
  for (const plan of album.plans) {
    for (const id of [...plan.stays, ...plan.dining].flatMap(
      (stage) => stage.ids,
    )) {
      assert.ok(['kunming', plan.id].includes(places.get(id)?.cityId));
    }
    for (const day of plan.days) {
      if (day.foodId) assert.ok(plan.dining.some((stage) => stage.ids.includes(day.foodId)));
    }
  }
});

test('hotel recommendations, destination dining and the budget share one source', () => {
  for (const plan of album.plans) {
    for (const stage of plan.stays) {
      assert.ok(stage.ids.length >= 3 && stage.ids.length <= 4, stage.city);
      if (stage.cityId === 'kunming') assert.equal(stage.ids.length, 3);
      for (const id of stage.ids) {
        const hotel = places.get(id);
        assert.doesNotMatch(hotel.name, /民宿|客栈|古民居|喜林苑/);
        assert.match(String(hotel.opened), /20\d\d/);
        assert.ok(hotel.room, id);
        const ctrip = new URL(hotel.bookingUrl);
        assert.match(ctrip.hostname, /(?:^|\.)ctrip\.com$/);
        assert.match(ctrip.pathname, /\d+\.html$/);
      }
    }
    for (const stage of plan.dining) {
      assert.ok(stage.ids.length >= 5 && stage.ids.length <= 6, stage.city);
      const tags = new Set(stage.ids.map((id) => places.get(id).tag));
      assert.deepEqual(tags, new Set(['必吃正餐', '小吃甜品', '氛围约会']));
    }
    assert.equal(new Set(Object.values(plan.spending)).size, 3);
    for (const days of [7, 8, 9]) {
      for (const tier of ['value', 'balanced', 'premium']) {
        const budget = plan.budgets[days][tier];
        assert.deepEqual(budget.hotels.map((item) => item.nights), [2, days - 3]);
        for (const hotel of budget.hotels) {
          const place = places.get(hotel.id);
          assert.equal(place.tier, tier);
          assert.deepEqual([hotel.low, hotel.high], place.price.map((price) => price * hotel.nights));
        }
        const lodging = budget.breakdown.find((item) => item.label === '住处');
        assert.equal(lodging.low, budget.hotels.reduce((sum, item) => sum + item.low, 0));
        assert.equal(lodging.high, budget.hotels.reduce((sum, item) => sum + item.high, 0));
      }
    }
  }
});

test('the publication data excludes research labels and candidates', () => {
  const { guangxi, ...yunnan } = album;
  assert.doesNotMatch(
    JSON.stringify(yunnan, (key, value) =>
      key === 'author' ? undefined : value,
    ),
    /LOW.MEDIUM|\bnull\b|待核实|无法复核|待补充|high-speed rail|置信度|香格里拉|丽江|普洱|建水|芒市|·\s*·/i,
  );
});
