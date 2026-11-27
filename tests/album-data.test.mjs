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
  const sources = new Set();
  for (const place of album.places) {
    const photo = photos.get(place.photoId);
    assert.ok(photo, place.id);
    assert.ok(!sources.has(photo.src), `Repeated venue image: ${photo.src}`);
    sources.add(photo.src);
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
  }
});

test('the publication data excludes research labels and candidates', () => {
  assert.doesNotMatch(
    JSON.stringify(album, (key, value) =>
      key === 'author' ? undefined : value,
    ),
    /LOW.MEDIUM|\bnull\b|待核实|无法复核|待补充|high-speed rail|置信度|香格里拉|丽江|普洱|建水|芒市|·\s*·/i,
  );
  assert.equal(album.plans[0].budgets[8].balanced.low, 13610);
  assert.equal(album.plans[0].budgets[8].balanced.high, 23560);
});
