import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEIGHTS,
  SHARE_MAX_LENGTH,
  calculateBudget,
  compareWishes,
  createStore,
  decodeShare,
  defaultState,
  encodeShare,
  mergeSnapshot,
  normalizeWeights,
  rankDestinations,
  tripDates,
  validateBackup,
} from '../scripts/core.mjs';

test('normalizeWeights returns a stable unit sum and uses defaults', () => {
  const result = normalizeWeights({ transport: 2, comfort: 2 }, DEFAULT_WEIGHTS);
  assert.equal(Object.keys(result).length, Object.keys(DEFAULT_WEIGHTS).length);
  assert.ok(Math.abs(Object.values(result).reduce((sum, value) => sum + value, 0) - 1) < 1e-10);
  assert.deepEqual(normalizeWeights({ transport: 0, comfort: 0 }, { transport: 0, comfort: 0 }), { transport: 0, comfort: 0 });
});

test('rankDestinations calculates weighted scores without mutating records', () => {
  const destinations = [
    { id: 'a', name: 'A', scores: { x: 90, y: 10 } },
    { id: 'b', name: 'B', scores: { x: 50, y: 80 } },
  ];
  const ranked = rankDestinations(destinations, { x: 0.5, y: 0.5 });
  assert.equal(ranked[0].id, 'b');
  assert.equal(ranked[0].rank, 1);
  assert.equal(destinations[0].weightedScore, undefined);
});

test('tripDates honors 7, 8 and 9 day versions', () => {
  const trip = tripDates(8);
  assert.equal(trip.startDate, '2027-01-16');
  assert.equal(trip.endDate, '2027-01-23');
  assert.equal(trip.nights, 7);
  assert.equal(trip.dates.length, 8);
  assert.equal(tripDates(9).endDate, '2027-01-24');
  assert.equal(tripDates(6).days, 8);
});

test('calculateBudget applies overrides and reports category and per-person totals', () => {
  const result = calculateBudget([
    { id: 'flight', label: '机票', category: 'transport', low: 1000, high: 1400, amount: 1200 },
    { id: 'hotel', label: '酒店', category: 'stay', low: 2000, high: 3000 },
  ], { flight: 1300 }, 8);
  assert.equal(result.total, 3800);
  assert.equal(result.range.low, 3000);
  assert.equal(result.range.high, 4400);
  assert.equal(result.perPerson, 1900);
  assert.equal(result.byCategory.transport, 1300);
  assert.equal(result.rows[1].amount, 2500);
});

test('defaultState returns independent complete state objects', () => {
  const first = defaultState();
  const second = defaultState();
  first.wishes.x = { status: 'must' };
  assert.deepEqual(second.wishes, {});
  assert.deepEqual(second.votes, { ranking: [], hotel: '', restaurant: '', experience: '' });
});

test('createStore persists and recovers state, with a safe in-memory API', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  };
  const first = createStore(storage);
  first.update({ planId: 'dali', days: 9 });
  const second = createStore(storage);
  assert.equal(second.getState().planId, 'dali');
  assert.equal(second.getState().days, 9);
  second.reset();
  assert.equal(second.getState().planId, '');
});

test('backup validation rejects unknown IDs and accepts normalized state', () => {
  const catalog = { plans: [{ id: 'plan-a' }], hotels: [{ id: 'hotel-a' }] };
  const bad = validateBackup({ version: 1, planId: 'bad', wishes: { 'hotel-x': { status: 'must' } } }, catalog);
  assert.equal(bad.ok, false);
  const good = validateBackup({ version: 1, planId: 'plan-a', days: 8, wishes: { 'hotel-a': { status: 'must', note: '晚餐' } } }, catalog);
  assert.equal(good.ok, true);
  assert.equal(good.state.wishes['hotel-a'].status, 'must');
});

test('share round trip is URL safe, bounded, and strips partner/private state', () => {
  const state = defaultState();
  state.planId = 'plan-a';
  state.wishes = { 'hotel-a': { status: 'must', note: '阳台景观', done: true } };
  state.partner = { wishes: { secret: { status: 'must' } } };
  const catalog = { plans: [{ id: 'plan-a' }], hotels: [{ id: 'hotel-a' }] };
  const token = encodeShare(state, catalog);
  assert.ok(token.length <= SHARE_MAX_LENGTH);
  assert.match(token, /^[A-Za-z0-9_-]+$/);
  const decoded = decodeShare(token, catalog);
  assert.equal(decoded.planId, 'plan-a');
  assert.equal(decoded.partner, null);
  assert.equal(decoded.wishes['hotel-a'].note, '');
});

test('share payload uses compact wish tuples and preserves sparse vote positions', () => {
  const state = defaultState();
  state.votes.ranking = [null, 'plan-b', null];
  state.wishes = {
    'hotel-a': { status: 'must', note: '不应进入链接', done: true },
    'hotel-b': { status: 'unset', note: '不应进入链接', done: false },
  };
  const token = encodeShare(state);
  const decoded = decodeShare(token);
  assert.deepEqual(decoded.votes.ranking, [null, 'plan-b', null]);
  assert.equal(decoded.wishes['hotel-a'].note, '');
  assert.equal(decoded.wishes['hotel-b'], undefined);
  const payload = JSON.parse(Buffer.from(token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - token.length % 4) % 4), 'base64').toString('utf8'));
  assert.ok(Array.isArray(payload.w));
  assert.deepEqual(payload.w[0], ['hotel-a', 'm', 1]);
});

test('share decoder rejects malformed and oversized tokens', () => {
  assert.throws(() => decodeShare('not-a-valid-token'), /分享数据/);
  assert.throws(() => decodeShare('a'.repeat(SHARE_MAX_LENGTH + 1)), /长度/);
  const unknownField = Buffer.from(JSON.stringify({ v: 1, p: '', d: 8, x: 1 })).toString('base64url');
  assert.throws(() => decodeShare(unknownField), /未知字段/);
  assert.throws(() => decodeShare('abc$def'), /非法字符/);
});

test('backup validation rejects prototype keys and recursive partner snapshots', () => {
  const reserved = JSON.parse('{"version":1,"wishes":{"__proto__":{"status":"must"}}}');
  assert.equal(validateBackup(reserved).ok, false);
  const recursive = defaultState();
  recursive.partner = defaultState();
  recursive.partner.partner = defaultState();
  assert.equal(validateBackup(recursive).ok, false);
});

test('catalog composites are exact when any composite keys are supplied', () => {
  const catalog = { others: [{ id: 'plan-a:stay-a' }, { id: 'plan-a:1:breakfast' }, { id: 'plan-a:8:balanced' }, { id: 'rail-a' }] };
  const valid = validateBackup({ version: 1, hotels: { 'plan-a:stay-a': 'hotel-a' }, meals: { 'plan-a:1:breakfast': 'meal-a' }, budget: { 'plan-a:8:balanced': { overrides: { row: 100 }, selectedId: 'rail-a' } } }, catalog);
  assert.equal(valid.ok, true);
  const invalid = validateBackup({ version: 1, hotels: { 'plan-b:stay-a': 'hotel-a' } }, catalog);
  assert.equal(invalid.ok, false);
});

test('compareWishes separates common, exclusive and conflicting choices', () => {
  const result = compareWishes(
    { wishes: { a: { status: 'must' }, b: { status: 'consider' } } },
    { wishes: { a: { status: 'consider' }, c: { status: 'must' } } },
  );
  assert.equal(result.both.length, 1);
  assert.equal(result.selfOnly[0].id, 'b');
  assert.equal(result.partnerOnly[0].id, 'c');
  assert.equal(result.conflicts[0].id, 'a');
});

test('mergeSnapshot keeps local choices independent and attaches partner snapshot', () => {
  const local = defaultState();
  local.wishes = { a: { status: 'must', note: '本地', done: false } };
  const incoming = defaultState();
  incoming.wishes = { a: { status: 'consider', note: '对方', done: true }, b: { status: 'must' } };
  const merged = mergeSnapshot(local, incoming);
  assert.equal(merged.wishes.a.status, 'must');
  assert.equal(merged.partner.wishes.a.status, 'consider');
  assert.equal(merged.partner.wishes.b.status, 'must');
});
