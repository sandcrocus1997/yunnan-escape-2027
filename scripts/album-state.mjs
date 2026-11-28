const PLANS = new Set(['dali', 'tengchong', 'xishuangbanna']);
const GUANGXI_PLANS = new Set(['liuzhou-yangshuo-hezhou', 'liuzhou-yangshuo', 'liuzhou-nanning']);
const TIERS = new Set(['value', 'balanced', 'premium']);
const KEY = 'yunnanEscape2027:album';
const PREVIOUS_KEY = 'yunnanEscape2027:state:v1';

export function guangxiPlanId(id) {
  if (GUANGXI_PLANS.has(id)) return id;
  if (id === 'liuzhou-chongzuo') return 'liuzhou-yangshuo-hezhou';
  if (id === 'liuzhou-beihai') return 'liuzhou-nanning';
}

export function loadAlbumState() {
  const initial = {
    plan: 'dali',
    guangxiPlan: 'liuzhou-yangshuo-hezhou',
    guangxiExtraNight: 'hezhou',
    region: 'yunnan',
    days: 8,
    tier: 'balanced',
    favorites: new Set(),
  };
  try {
    const encoded = localStorage.getItem(KEY);
    if (!encoded) {
      const previous = JSON.parse(localStorage.getItem(PREVIOUS_KEY) || '{}');
      if (PLANS.has(previous?.planId)) initial.plan = previous.planId;
      for (const [id, wish] of Object.entries(previous?.wishes || {})) {
        if (['must', 'consider', 'special', 'maybe'].includes(wish?.status))
          initial.favorites.add(id);
      }
      return initial;
    }
    const saved = JSON.parse(encoded);
    if (PLANS.has(saved.plan)) initial.plan = saved.plan;
    initial.guangxiPlan = guangxiPlanId(saved.guangxiPlan) || initial.guangxiPlan;
    if (saved.guangxiExtraNight === 'yangshuo') initial.guangxiExtraNight = 'yangshuo';
    if (saved.region === 'guangxi') initial.region = 'guangxi';
    if ([7, 8, 9].includes(saved.days)) initial.days = saved.days;
    if (TIERS.has(saved.tier)) initial.tier = saved.tier;
    if (Array.isArray(saved.favorites))
      initial.favorites = new Set(
        saved.favorites.filter((id) => typeof id === 'string').slice(0, 100),
      );
  } catch {
    /* Keep the album usable without persistent storage. */
  }
  return initial;
}

export function saveAlbumState(state) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({ ...state, favorites: [...state.favorites] }),
    );
  } catch {
    /* The active page still holds the selection. */
  }
}
