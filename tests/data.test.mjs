import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tripDates, calculateBudget } from '../scripts/core.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, 'data', name), 'utf8'));
const itineraries = readJson('itineraries.json');
const destinations = readJson('destinations.json');
const transport = readJson('transport.json');

function variantDays(plan, days) {
  const base = [...plan.days];
  if (days === 7) return base.filter((day) => day.id !== plan.removeDayId);
  if (days === 9) {
    const index = base.findIndex((day) => day.id === plan.insertBeforeDayId);
    base.splice(index >= 0 ? index : base.length - 1, 0, plan.extraDay);
  }
  return base;
}

test('itinerary data has exactly three complete candidate plans', () => {
  assert.equal(itineraries.version, 1);
  assert.equal(itineraries.startDate, '2027-01-16');
  assert.equal(itineraries.defaultDays, 8);
  assert.equal(itineraries.plans.length, 3);
  for (const plan of itineraries.plans) {
    assert.equal(plan.days.length, 8, `${plan.id} must provide an 8-day baseline`);
    assert.equal(new Set(plan.days.map((day) => day.id)).size, 8, `${plan.id} day IDs must be unique`);
    assert.ok(plan.removeDayId && plan.insertBeforeDayId && plan.extraDay, `${plan.id} needs 7/9-day rules`);
    assert.ok(plan.lodging?.length, `${plan.id} needs lodging stages`);
    assert.deepEqual(Object.keys(plan.budgets).sort(), ['balanced', 'premium', 'value']);
  }
});

test('all nine travel variants have coherent dates, nights and daily rhythm', () => {
  for (const plan of itineraries.plans) {
    for (const days of [7, 8, 9]) {
      const variant = variantDays(plan, days);
      const calendar = tripDates(days);
      assert.equal(variant.length, days, `${plan.id} ${days}-day length`);
      assert.equal(calendar.nights, days - 1);
      assert.equal(calendar.startDate, '2027-01-16');
      assert.equal(calendar.endDate, `2027-01-${String(15 + days).padStart(2, '0')}`);
      assert.equal(variant.filter((day) => day.stayId).length, days - 1, `${plan.id} ${days}-day nights`);
      assert.equal(new Set(variant.map((day) => day.id)).size, days, `${plan.id} ${days}-day IDs`);
      assert.ok(variant.every((day) => Number.isInteger(day.intensity) && day.intensity >= 1 && day.intensity <= 5));
      assert.ok(variant.every((day) => Number.isFinite(day.minutes) && day.minutes >= 0));
      assert.ok(variant.every((day) => Number.isFinite(day.freeHours) && day.freeHours >= 0));
      assert.ok(variant.every((day) => Array.isArray(day.cost) && day.cost.length === 2 && day.cost[0] <= day.cost[1]));
      assert.ok(variant.every((day) => Array.isArray(day.activities) && day.activities.length >= 1 && day.activities.length <= 2));
      assert.ok(variant.some((day) => day.intensity === 1 && day.freeHours >= 7), `${plan.id} ${days}-day needs a visible rest window`);
    }
  }
});

test('each budget scenario is finite and remains calculable for all nine variants', () => {
  for (const plan of itineraries.plans) {
    for (const days of [7, 8, 9]) {
      for (const scenario of ['value', 'balanced', 'premium']) {
        const rows = plan.budgets[scenario];
        const result = calculateBudget(rows, {}, days);
        assert.ok(result.total >= 0);
        assert.ok(result.totalLow <= result.totalHigh);
        assert.equal(result.days, days);
        assert.ok(result.rows.every((row) => row.low <= row.high && row.amount >= 0));
      }
    }
  }
});

test('destination and transport research retain the eight required cities and status labels', () => {
  const required = ['dali', 'tengchong', 'lijiang', 'shangrila', 'xishuangbanna', 'puer', 'mangshi', 'jianshui'];
  const ids = new Set(destinations.destinations.map((destination) => destination.id));
  for (const id of required) assert.ok(ids.has(id), `missing candidate ${id}`);
  assert.ok(destinations.destinations.every((destination) => destination.sources?.every((source) => /^https?:\/\//.test(source.url))));
  const routes = [...(transport.outbound || []), ...Object.values(transport.cities || {}).flat()];
  const statuses = new Set(routes.map((route) => route.status).filter(Boolean));
  assert.ok(statuses.size >= 3, 'transport records should expose distinct verification states');
  assert.ok(routes.length >= 3);
});

test('source registry contains real, attributable image/license records', () => {
  const registry = fs.readFileSync(path.join(root, 'research', 'source_registry.md'), 'utf8');
  assert.match(registry, /commons\.wikimedia\.org\/wiki\/File:/);
  assert.match(registry, /CC BY-SA 3\.0/);
  assert.match(registry, /CC BY-SA 4\.0/);
  assert.match(registry, /作者/);
  assert.match(registry, /查询日期/);
});
