/*
 * Pure business logic for Yunnan Escape 2027.
 *
 * This module deliberately has no DOM, network, or framework dependency. It can
 * run in Vite, a browser WebView, Node's test runner, and the offline bundle.
 */

export const STATE_VERSION = 1;
export const STORAGE_KEY = 'yunnanEscape2027:state:v1';
// The UI reserves the remaining URL budget for the route, project base path,
// and query string. Tokens are deliberately much smaller than generic URL
// limits so a WeChat message remains practical to copy and send.
export const SHARE_MAX_URL_LENGTH = 1800;
export const SHARE_MAX_LENGTH = 1400;
export const TRIP_START = '2027-01-16';
export const VALID_DAYS = Object.freeze([7, 8, 9]);

const DEFAULT_WEIGHTS = Object.freeze({
  transport: 0.22,
  comfort: 0.18,
  nature: 0.15,
  wellness: 0.12,
  food: 0.12,
  climate: 0.10,
  hotels: 0.06,
  value: 0.05,
});

const STATUS_VALUES = new Set([
  'must',
  'consider',
  'low',
  'unset',
]);

const STATUS_CODES = Object.freeze({ must: 'm', consider: 'c', low: 'l', unset: 'u' });
const CODE_STATUS = Object.freeze(Object.fromEntries(Object.entries(STATUS_CODES).map(([status, code]) => [code, status])));
const RESERVED_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const STATE_FIELDS = new Set(['version', 'planId', 'days', 'wishes', 'votes', 'partner', 'budget', 'hotels', 'meals', 'checklist', 'activity', 'weights']);
const VOTE_FIELDS = new Set(['ranking', 'hotel', 'restaurant', 'experience']);
const SHARE_FIELDS = new Set(['v', 'p', 'd', 'w', 'r', 'h', 'm', 'e']);
const MAX_BACKUP_LENGTH = 200000;
const MAX_SHARED_WISHES = 80;

const MAX_NOTE_LENGTH = 280;

export class ShareValidationError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = 'ShareValidationError';
    this.details = details;
  }
}

export class ShareSizeError extends Error {
  constructor(message = `Share data exceeds ${SHARE_MAX_LENGTH} characters`) {
    super(message);
    this.name = 'ShareSizeError';
  }
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const finiteNumber = (value) => typeof value === 'number' && Number.isFinite(value);
const numberOr = (value, fallback) => finiteNumber(value) ? value : fallback;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const safeKey = (key) => typeof key === 'string' && !RESERVED_KEYS.has(key);

function clone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function cleanText(value, maxLength = MAX_NOTE_LENGTH) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLength);
}

function reservedKeys(value, limit = 5000) {
  const found = [];
  const stack = [{ value, depth: 0, path: '$' }];
  let visited = 0;
  while (stack.length && visited < limit) {
    const current = stack.pop();
    visited += 1;
    if (Array.isArray(current.value)) {
      current.value.forEach((child, index) => stack.push({ value: child, depth: current.depth + 1, path: `${current.path}[${index}]` }));
      continue;
    }
    if (!isObject(current.value) || current.depth > 12) continue;
    for (const [key, child] of Object.entries(current.value)) {
      if (!safeKey(key)) found.push(`${current.path}.${key}`);
      stack.push({ value: child, depth: current.depth + 1, path: `${current.path}.${key}` });
    }
  }
  if (stack.length) found.push('$:input-too-deep');
  return found;
}

function unknownKeys(value, allowed) {
  if (!isObject(value)) return [];
  return Object.keys(value).filter((key) => !allowed.has(key));
}

function validDays(value) {
  const days = Number(value);
  return VALID_DAYS.includes(days) ? days : 8;
}

function normalizeDateInput(value) {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? new Date(`${TRIP_START}T00:00:00Z`) : parsed;
}

function toIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

function weekday(date) {
  return new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' }).format(date);
}

function readScore(value) {
  if (finiteNumber(value)) return value;
  if (isObject(value)) return numberOr(value.score, numberOr(value.value, 0));
  return 0;
}

function destinationScores(destination) {
  return destination?.scores || destination?.scoring || destination?.dimensions || {};
}

/**
 * Convert arbitrary positive weights to fractions that sum to one.
 * Missing keys use defaults. Unknown keys are ignored to keep the scoring
 * contract stable when a caller has stale UI state.
 */
export function normalizeWeights(weights = {}, defaults = DEFAULT_WEIGHTS) {
  const source = isObject(weights) ? weights : {};
  const fallback = isObject(defaults) && Object.keys(defaults).length ? defaults : DEFAULT_WEIGHTS;
  const keys = Object.keys(fallback);
  const values = Object.fromEntries(keys.map((key) => {
    const value = Number(source[key]);
    const defaultValue = Number(fallback[key]);
    return [key, Number.isFinite(value) && value >= 0 ? value : (Number.isFinite(defaultValue) && defaultValue >= 0 ? defaultValue : 0)];
  }));
  let total = Object.values(values).reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    total = Object.values(fallback).reduce((sum, value) => sum + (Number(value) > 0 ? Number(value) : 0), 0) || 1;
    for (const key of keys) values[key] = Number(fallback[key]) > 0 ? Number(fallback[key]) : 0;
  }
  return Object.fromEntries(keys.map((key) => [key, values[key] / total]));
}

/**
 * Rank destinations by weighted 0-100 score. Missing dimension scores count as
 * zero, and the original destination records are never mutated.
 */
export function rankDestinations(destinations = [], weights = DEFAULT_WEIGHTS) {
  const list = Array.isArray(destinations) ? destinations : [];
  const customKeys = isObject(weights) && Object.keys(weights).some((key) => !Object.prototype.hasOwnProperty.call(DEFAULT_WEIGHTS, key));
  const normalized = normalizeWeights(weights, customKeys ? weights : DEFAULT_WEIGHTS);
  const ranked = list.map((destination, index) => {
    const scores = destinationScores(destination);
    const weightedScore = Object.entries(normalized).reduce((sum, [key, weight]) => {
      return sum + clamp(readScore(scores[key]), 0, 100) * weight;
    }, 0);
    return { ...destination, weightedScore: Number(weightedScore.toFixed(2)), _sourceIndex: index };
  });
  ranked.sort((a, b) => b.weightedScore - a.weightedScore || String(a.name || a.title || a.id || '').localeCompare(String(b.name || b.title || b.id || ''), 'zh-CN'));
  return ranked.map(({ _sourceIndex, ...destination }, index) => ({ ...destination, rank: index + 1 }));
}

/**
 * Return the canonical trip dates for the fixed 2027-01-16 departure.
 * Eight days means seven nights. `dates` is the UI-friendly day list.
 */
export function tripDates(days = 8) {
  const count = validDays(days);
  const start = normalizeDateInput(TRIP_START);
  const dates = Array.from({ length: count }, (_, offset) => {
    const date = new Date(start.getTime());
    date.setUTCDate(date.getUTCDate() + offset);
    return {
      day: offset + 1,
      date: toIsoDate(date),
      weekday: weekday(date),
      offset,
    };
  });
  return {
    days: count,
    nights: count - 1,
    startDate: dates[0].date,
    endDate: dates[dates.length - 1].date,
    dates,
  };
}

function overrideAmount(overrides, id) {
  const source = isObject(overrides?.overrides) ? overrides.overrides : overrides;
  const raw = isObject(source) ? source[id] : undefined;
  if (finiteNumber(raw)) return Math.max(0, raw);
  if (isObject(raw) && finiteNumber(raw.amount)) return Math.max(0, raw.amount);
  return null;
}

function money(value) {
  return Number(Math.max(0, value).toFixed(2));
}

/**
 * Calculate scenario totals. Each row can provide low/high bounds and an
 * optional amount. An override wins over amount, then midpoint(low, high).
 */
export function calculateBudget(rows = [], overrides = {}, days = 8) {
  const source = Array.isArray(rows) ? rows : [];
  const detail = source.map((row, index) => {
    const id = cleanText(row?.id, 80) || `row-${index + 1}`;
    const low = Math.max(0, numberOr(row?.low, numberOr(row?.amount, 0)));
    const high = Math.max(low, numberOr(row?.high, numberOr(row?.amount, low)));
    const midpoint = numberOr(row?.amount, (low + high) / 2);
    const override = overrideAmount(overrides, id);
    const amount = override === null ? midpoint : override;
    return {
      id,
      label: cleanText(row?.label, 120) || id,
      category: cleanText(row?.category, 60) || 'other',
      low: money(low),
      high: money(high),
      amount: money(amount),
      overridden: override !== null,
      includedByPackage: Boolean(row?.includedByPackage),
    };
  });
  const totalLow = detail.reduce((sum, row) => sum + row.low, 0);
  const totalHigh = detail.reduce((sum, row) => sum + row.high, 0);
  const total = detail.reduce((sum, row) => sum + row.amount, 0);
  const byCategory = {};
  for (const row of detail) byCategory[row.category] = money((byCategory[row.category] || 0) + row.amount);
  const count = validDays(days);
  return {
    rows: detail,
    total: money(total),
    totalLow: money(totalLow),
    totalHigh: money(totalHigh),
    range: { low: money(totalLow), high: money(totalHigh) },
    perPerson: money(total / 2),
    perDay: money(total / count),
    perPersonPerDay: money(total / 2 / count),
    byCategory,
    days: count,
  };
}

export function defaultState() {
  return {
    version: STATE_VERSION,
    planId: '',
    days: 8,
    wishes: {},
    votes: { ranking: [], hotel: '', restaurant: '', experience: '' },
    partner: null,
    budget: {},
    hotels: {},
    meals: {},
    checklist: {},
    activity: {},
    weights: {},
  };
}

function sanitizeWish(value, includeNotes = true) {
  const item = isObject(value) ? value : {};
  const status = STATUS_VALUES.has(item.status) ? item.status : 'unset';
  return {
    status,
    note: includeNotes ? cleanText(item.note) : '',
    done: Boolean(item.done),
  };
}

function sanitizeRanking(value, idSet) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.slice(0, 3).map((id) => {
    if (id === null || id === undefined || id === '') return null;
    if (typeof id !== 'string' || (idSet && !idSet.has(id)) || seen.has(id)) return null;
    seen.add(id);
    return cleanText(id, 120);
  });
}

function compositeKeyParts(key) {
  return typeof key === 'string' ? key.split(':') : [];
}

function matchesStoredKey(field, key) {
  const parts = compositeKeyParts(key);
  if (field === 'hotels') return parts.length === 2 && parts.every((part) => /^[A-Za-z0-9_-]{1,64}$/.test(part));
  if (field === 'meals') return parts.length === 3 && /^[A-Za-z0-9_-]{1,64}$/.test(parts[0]) && /^(?:[1-9])$/.test(parts[1]) && /^[A-Za-z0-9_-]{1,64}$/.test(parts[2]);
  if (field === 'budget') return parts.length === 3 && /^[A-Za-z0-9_-]{1,64}$/.test(parts[0]) && VALID_DAYS.includes(Number(parts[1])) && /^[A-Za-z0-9_-]{1,64}$/.test(parts[2]);
  if (field === 'checklist') return parts.length === 2 && parts.every((part) => /^[A-Za-z0-9_-]{1,64}$/.test(part));
  return false;
}

function validStoredKey(field, key, idSet) {
  if (!safeKey(key)) return false;
  if (!idSet) return true;
  if (idSet?.has(key)) return true;
  if (!matchesStoredKey(field, key)) return false;
  // Once the catalog contains a composite key for this field shape, use it as
  // an exact allowlist. This prevents a crafted but syntactically valid key
  // from becoming a new state entry after a catalog is loaded.
  const hasCompositeCatalog = [...idSet].some((candidate) => candidate !== key && matchesStoredKey(field, candidate));
  return !hasCompositeCatalog;
}

function sanitizeStoredValue(value, field, idSet) {
  if (typeof value === 'boolean') return value;
  if (finiteNumber(value)) return clamp(value, 0, 100000000);
  if (typeof value === 'string') return cleanText(value, 160);
  if (!isObject(value)) return {};
  const output = {};
  if ('done' in value) output.done = Boolean(value.done);
  if ('note' in value) output.note = cleanText(value.note);
  if ('selectedId' in value && typeof value.selectedId === 'string' && (!idSet || idSet.has(value.selectedId))) output.selectedId = value.selectedId;
  if ('amount' in value && finiteNumber(value.amount)) output.amount = clamp(value.amount, 0, 100000000);
  if ('scenario' in value && typeof value.scenario === 'string') output.scenario = cleanText(value.scenario, 64);
  if (field === 'budget' && isObject(value.overrides)) {
    output.overrides = Object.fromEntries(Object.entries(value.overrides)
      .filter(([, amount]) => finiteNumber(amount))
      .slice(0, 80)
      .map(([id, amount]) => [cleanText(id, 80), clamp(amount, 0, 100000000)]));
  }
  return output;
}

function sanitizeIdMap(value, idSet, { wishes = false, includeNotes = true, field = '' } = {}) {
  if (!isObject(value)) return {};
  const output = {};
  for (const [id, record] of Object.entries(value)) {
    if ((!idSet || validStoredKey(field, id, idSet)) && cleanText(id, 120)) {
      output[cleanText(id, 120)] = wishes ? sanitizeWish(record, includeNotes) : sanitizeStoredValue(record, field, idSet);
    }
  }
  return output;
}

function catalogIds(catalog) {
  const ids = new Set();
  const visit = (value) => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!isObject(value)) return;
    if (typeof value.id === 'string') ids.add(value.id);
    Object.values(value).forEach(visit);
  };
  visit(catalog);
  return ids;
}

function sanitizeState(raw, catalog, { includeNotes = true, includePartner = true } = {}) {
  const base = defaultState();
  const source = isObject(raw) ? raw : {};
  const ids = catalog ? catalogIds(catalog) : null;
  const next = {
    ...base,
    version: STATE_VERSION,
    planId: cleanText(source.planId, 120),
    days: validDays(source.days),
    wishes: sanitizeIdMap(source.wishes, ids, { wishes: true, includeNotes }),
    votes: {
      ranking: sanitizeRanking(source.votes?.ranking, ids),
      hotel: typeof source.votes?.hotel === 'string' && (!ids || ids.has(source.votes.hotel)) ? source.votes.hotel : '',
      restaurant: typeof source.votes?.restaurant === 'string' && (!ids || ids.has(source.votes.restaurant)) ? source.votes.restaurant : '',
      experience: typeof source.votes?.experience === 'string' && (!ids || ids.has(source.votes.experience)) ? source.votes.experience : '',
    },
    partner: null,
    budget: sanitizeIdMap(source.budget, ids, { field: 'budget' }),
    hotels: sanitizeIdMap(source.hotels, ids, { field: 'hotels' }),
    meals: sanitizeIdMap(source.meals, ids, { field: 'meals' }),
    checklist: sanitizeIdMap(source.checklist, ids, { field: 'checklist' }),
    activity: sanitizeIdMap(source.activity, ids, { field: 'activity' }),
    weights: isObject(source.weights) ? clone(source.weights) : {},
  };
  if (includePartner && isObject(source.partner)) {
    // A partner snapshot is a peer snapshot, never a recursive state tree.
    next.partner = sanitizeState(source.partner, catalog, { includeNotes: false, includePartner: false });
  }
  return next;
}

/**
 * Validate and normalize a JSON backup. Unknown entity IDs are rejected when a
 * catalog is supplied. The result is safe to persist or merge.
 */
export function validateBackup(raw, catalog = null) {
  let parsed = raw;
  if (typeof raw === 'string') {
    if (raw.length > MAX_BACKUP_LENGTH) return { ok: false, state: null, errors: ['备份文件过大'], warnings: [] };
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, state: null, errors: ['JSON 格式无效'], warnings: [] };
    }
  }
  if (!isObject(parsed)) return { ok: false, state: null, errors: ['备份必须是 JSON 对象'], warnings: [] };
  const errors = [];
  const warnings = [];
  errors.push(...reservedKeys(parsed).map((key) => `包含保留键: ${key}`));
  errors.push(...unknownKeys(parsed, STATE_FIELDS).map((key) => `未知字段: ${key}`));
  if (parsed.version !== undefined && Number(parsed.version) !== STATE_VERSION) errors.push(`不支持的数据版本 ${parsed.version}`);
  if (parsed.days !== undefined && !VALID_DAYS.includes(Number(parsed.days))) errors.push('旅行天数必须为 7、8 或 9 天');
  const ids = catalog ? catalogIds(catalog) : null;
  if (ids && typeof parsed.planId === 'string' && parsed.planId && !ids.has(parsed.planId)) errors.push(`未知方案 ID: ${parsed.planId}`);
  if (parsed.partner !== undefined && parsed.partner !== null && !isObject(parsed.partner)) errors.push('partner 必须是对象或 null');
  if (isObject(parsed.partner) && isObject(parsed.partner.partner)) errors.push('partner 只允许一层嵌套');
  for (const field of ['wishes', 'hotels', 'meals', 'checklist', 'activity', 'budget']) {
    if (parsed[field] !== undefined && !isObject(parsed[field])) errors.push(`${field} 必须是对象`);
    if (ids && isObject(parsed[field])) {
      for (const id of Object.keys(parsed[field])) if (!validStoredKey(field, id, ids)) errors.push(`${field} 含未知 ID: ${id}`);
    }
    if (isObject(parsed[field])) {
      for (const [id, value] of Object.entries(parsed[field])) {
        if (field === 'wishes' && isObject(value)) {
          errors.push(...unknownKeys(value, new Set(['status', 'note', 'done'])).map((key) => `${field}.${id} 未知字段: ${key}`));
        }
        if (['checklist', 'budget'].includes(field) && isObject(value)) {
          const allowed = field === 'checklist' ? new Set(['done', 'note']) : new Set(['overrides', 'selectedId', 'scenario', 'amount', 'done', 'note']);
          errors.push(...unknownKeys(value, allowed).map((key) => `${field}.${id} 未知字段: ${key}`));
          if (field === 'budget' && isObject(value.overrides)) {
            for (const [overrideId, amount] of Object.entries(value.overrides)) {
              if (!safeKey(overrideId) || !finiteNumber(amount) || amount < 0 || amount > 100000000) errors.push(`budget.${id}.overrides 含无效值: ${overrideId}`);
            }
          }
        }
        if (isObject(value) && 'selectedId' in value) {
          if (typeof value.selectedId !== 'string' || (ids && !ids.has(value.selectedId))) errors.push(`${field}.${id}.selectedId 无效`);
        }
      }
    }
  }
  if (errors.length) return { ok: false, state: null, errors: [...new Set(errors)], warnings };
  if (!isObject(parsed.votes) && parsed.votes !== undefined) errors.push('votes 必须是对象');
  if (isObject(parsed.votes)) {
    errors.push(...unknownKeys(parsed.votes, VOTE_FIELDS).map((key) => `votes 未知字段: ${key}`));
    if (!Array.isArray(parsed.votes.ranking ?? [])) errors.push('votes.ranking 必须是数组');
    if (Array.isArray(parsed.votes.ranking)) {
      if (parsed.votes.ranking.length > 3) errors.push('votes.ranking 最多 3 个位置');
      for (const id of parsed.votes.ranking) {
        if (id !== null && id !== undefined && id !== '' && typeof id !== 'string') errors.push('votes.ranking 含无效项目');
        if (ids && typeof id === 'string' && id && !ids.has(id)) errors.push(`votes.ranking 含未知 ID: ${id}`);
      }
    }
  }
  if (errors.length) return { ok: false, state: null, errors: [...new Set(errors)], warnings };
  const state = sanitizeState(parsed, catalog);
  if (!parsed.version) warnings.push('备份缺少版本号，已按当前版本导入');
  return { ok: true, state, errors: [], warnings };
}

function encodeBase64Url(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(token) {
  const base64 = token.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - token.length % 4) % 4);
  if (typeof atob === 'function') {
    const binary = atob(base64);
    return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
  }
  return Buffer.from(base64, 'base64').toString('utf8');
}

function decodeSharedWishes(raw) {
  if (Array.isArray(raw)) {
    if (raw.length > MAX_SHARED_WISHES) throw new ShareValidationError('分享心愿数量过多');
    const wishes = {};
    for (const entry of raw) {
      if (!Array.isArray(entry) || (entry.length !== 2 && entry.length !== 3) || typeof entry[0] !== 'string' || !safeKey(entry[0]) || typeof entry[1] !== 'string' || !CODE_STATUS[entry[1]] || (entry.length === 3 && entry[2] !== 0 && entry[2] !== 1)) {
        throw new ShareValidationError('分享心愿格式无效');
      }
      if (Object.prototype.hasOwnProperty.call(wishes, entry[0])) throw new ShareValidationError('分享心愿含重复 ID');
      wishes[entry[0]] = { status: CODE_STATUS[entry[1]], done: entry[2] === 1 };
    }
    return wishes;
  }
  // Version 1 originally used an object map. Keep accepting it so existing
  // links remain readable, while all newly generated links use compact arrays.
  if (isObject(raw)) return raw;
  if (raw === undefined) return {};
  throw new ShareValidationError('分享心愿格式无效');
}

function compactWishes(wishes) {
  return Object.entries(wishes)
    .filter(([, wish]) => wish.status !== 'unset' || wish.done)
    .slice(0, MAX_SHARED_WISHES)
    .map(([id, wish]) => [id, STATUS_CODES[wish.status] || STATUS_CODES.unset, ...(wish.done ? [1] : [])]);
}

function validateShareKeys(parsed) {
  const unknown = unknownKeys(parsed, SHARE_FIELDS);
  if (unknown.length) throw new ShareValidationError(`分享包含未知字段: ${unknown.join(', ')}`);
}

function shareProjection(state) {
  const source = sanitizeState(state, null, { includeNotes: false, includePartner: false });
  const projection = {
    v: STATE_VERSION,
    p: source.planId,
    d: source.days,
  };
  const wishes = compactWishes(source.wishes);
  if (wishes.length) projection.w = wishes;
  if (source.votes.ranking.some(Boolean)) projection.r = source.votes.ranking;
  if (source.votes.hotel) projection.h = source.votes.hotel;
  if (source.votes.restaurant) projection.m = source.votes.restaurant;
  if (source.votes.experience) projection.e = source.votes.experience;
  return projection;
}

/** Encode a non-sensitive choice snapshot as a URL-safe token. */
export function encodeShare(state, catalog = null) {
  const projection = shareProjection(state);
  const token = encodeBase64Url(JSON.stringify(projection));
  if (token.length > SHARE_MAX_LENGTH) throw new ShareSizeError();
  if (catalog) {
    const validation = validateBackup({ version: STATE_VERSION, planId: projection.p, days: projection.d, wishes: decodeSharedWishes(projection.w), votes: { ranking: projection.r || [], hotel: projection.h || '', restaurant: projection.m || '', experience: projection.e || '' } }, catalog);
    if (!validation.ok) throw new ShareValidationError('无法生成有效分享快照', validation.errors);
  }
  return token;
}

/** Decode and validate a share token. Throws a typed error on malformed input. */
export function decodeShare(token, catalog = null) {
  if (typeof token !== 'string' || token.length === 0 || token.length > SHARE_MAX_LENGTH) throw new ShareValidationError('分享链接长度无效');
  if (!/^[A-Za-z0-9_-]+$/.test(token)) throw new ShareValidationError('分享链接包含非法字符');
  let parsed;
  try {
    parsed = JSON.parse(decodeBase64Url(token));
  } catch {
    throw new ShareValidationError('分享数据无法解析');
  }
  if (!isObject(parsed) || Number(parsed.v) !== STATE_VERSION) throw new ShareValidationError('分享数据版本不受支持');
  validateShareKeys(parsed);
  if (parsed.p !== undefined && typeof parsed.p !== 'string') throw new ShareValidationError('分享方案 ID 无效');
  if (parsed.d !== undefined && !VALID_DAYS.includes(Number(parsed.d))) throw new ShareValidationError('分享旅行天数无效');
  if (parsed.r !== undefined && (!Array.isArray(parsed.r) || parsed.r.length > 3 || parsed.r.some((id) => id !== null && id !== '' && typeof id !== 'string'))) throw new ShareValidationError('分享排序格式无效');
  for (const field of ['h', 'm', 'e']) if (parsed[field] !== undefined && (typeof parsed[field] !== 'string' || !safeKey(parsed[field]))) throw new ShareValidationError('分享投票格式无效');
  const wishes = decodeSharedWishes(parsed.w);
  const result = validateBackup({
    version: parsed.v,
    planId: parsed.p,
    days: parsed.d,
    wishes,
    votes: { ranking: parsed.r || [], hotel: parsed.h || '', restaurant: parsed.m || '', experience: parsed.e || '' },
  }, catalog);
  if (!result.ok) throw new ShareValidationError('分享数据校验失败', result.errors);
  return sanitizeState(result.state, catalog, { includeNotes: false, includePartner: false });
}

function wishMap(value) {
  if (isObject(value?.wishes)) return value.wishes;
  return isObject(value) ? value : {};
}

/** Compare two wish maps without mutating either input. */
export function compareWishes(self, partner) {
  const left = wishMap(self);
  const right = wishMap(partner);
  const ids = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
  const both = [];
  const selfOnly = [];
  const partnerOnly = [];
  const conflicts = [];
  for (const id of ids) {
    const hasSelf = Object.prototype.hasOwnProperty.call(left, id);
    const hasPartner = Object.prototype.hasOwnProperty.call(right, id);
    const entry = { id, self: hasSelf ? sanitizeWish(left[id]) : null, partner: hasPartner ? sanitizeWish(right[id]) : null };
    if (hasSelf && hasPartner) {
      both.push(entry);
      if (entry.self.status !== entry.partner.status || entry.self.done !== entry.partner.done) conflicts.push(entry);
    } else if (hasSelf) selfOnly.push(entry);
    else partnerOnly.push(entry);
  }
  return { both, common: both, selfOnly, partnerOnly, conflicts };
}

/**
 * Attach an imported snapshot as `partner` while preserving local choices.
 * `mode: 'merge'` additionally fills absent local records and never overwrites
 * existing records. The default mode is `partner`, which is safest for sharing.
 */
export function mergeSnapshot(local, incoming, { mode = 'partner', catalog = null } = {}) {
  const localResult = validateBackup(local, catalog);
  if (!localResult.ok) throw new ShareValidationError('本地状态无效', localResult.errors);
  const incomingResult = validateBackup(incoming, catalog);
  if (!incomingResult.ok) throw new ShareValidationError('导入状态无效', incomingResult.errors);
  const state = localResult.state;
  const snapshot = sanitizeState(incomingResult.state, catalog, { includeNotes: false });
  if (mode === 'merge') {
    for (const [id, wish] of Object.entries(snapshot.wishes)) if (!state.wishes[id]) state.wishes[id] = wish;
    if (!state.planId && snapshot.planId) state.planId = snapshot.planId;
    if (state.days === 8 && snapshot.days !== 8) state.days = snapshot.days;
  }
  state.partner = snapshot;
  return state;
}

export const mergeShare = mergeSnapshot;

function safeStorage(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage; } catch { return null; }
}

/** Create a resilient local state store with in-memory fallback. */
export function createStore(storage = undefined, catalog = null) {
  const backend = safeStorage(storage);
  let current = defaultState();
  let persistent = false;
  if (backend) {
    try {
      const saved = backend.getItem(STORAGE_KEY);
      if (saved) {
        const result = validateBackup(saved, catalog);
        if (result.ok) current = result.state;
      }
      backend.setItem(STORAGE_KEY, JSON.stringify(current));
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  const persist = () => {
    if (!backend) return false;
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(current));
      return true;
    } catch {
      persistent = false;
      return false;
    }
  };
  return {
    getState: () => clone(current),
    setState: (next) => { current = sanitizeState(next, catalog); persist(); return clone(current); },
    update: (patchOrUpdater) => {
      const draft = clone(current);
      const result = typeof patchOrUpdater === 'function' ? patchOrUpdater(draft) : { ...draft, ...(isObject(patchOrUpdater) ? patchOrUpdater : {}) };
      current = sanitizeState(result === undefined ? draft : result, catalog);
      persist();
      return clone(current);
    },
    reset: () => { current = defaultState(); persist(); return clone(current); },
    remove: () => { current = defaultState(); try { backend?.removeItem(STORAGE_KEY); } catch { /* memory fallback remains valid */ } return clone(current); },
    isPersistent: () => persistent,
    key: STORAGE_KEY,
  };
}

export { DEFAULT_WEIGHTS };
