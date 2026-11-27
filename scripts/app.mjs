import * as core from './core.mjs';
import {
  h,
  raw,
  render,
  attr,
  asList,
  text,
  link,
  btn,
  jump,
  field,
  select,
  details,
  list,
  facts,
  head,
  section,
  navIcon,
} from './view.mjs';

const main = document.querySelector('#main');
const nav = document.querySelector('#nav');
const notice = document.querySelector('#notice');
const overlay = document.querySelector('#overlay');
const rootUrl = new URL('./', location.href);
const files = [
  'destinations',
  'transport',
  'itineraries',
  'hotels',
  'restaurants',
  'attractions',
  'images',
];
const assetMap = globalThis.YUNNAN_IMAGES || {};
const offline =
  location.protocol === 'file:' || Boolean(globalThis.YUNNAN_DATA);
const version = '1.0.0';
const travelYear = 2027;
const statusLabels = {
  verified: '已核实',
  reference: '参考班次',
  historical: '历史参考',
  estimate: '预计价格',
  pending: '待核实',
  not_open: '尚未开放预订',
  assumed: '规划假设',
  planned: '规划假设',
};
const wishes = [
  ['unset', '尚未选择'],
  ['must', '特别想去'],
  ['consider', '可以考虑'],
  ['low', '不太感兴趣'],
];
const scenarios = [
  ['value', '高性价比'],
  ['balanced', '均衡度假'],
  ['premium', '品质升级'],
];
const tabs = [
  ['home', '首页'],
  ['plans', '方案'],
  ['itinerary', '行程'],
  ['wishlist', '心愿'],
  ['budget', '预算'],
];
const secondary = [
  ['hotels', '酒店'],
  ['food', '美食'],
  ['map', '地图'],
  ['checklist', '准备清单'],
  ['transport', '交通'],
];
const cities = {
  swa: '揭阳潮汕',
  kunming: '昆明',
  dali: '大理',
  tengchong: '腾冲',
  lijiang: '丽江',
  shangrila: '香格里拉',
  xishuangbanna: '西双版纳',
  puer: '普洱',
  mangshi: '芒市',
  jianshui: '建水',
};
const checklist = [
  [
    'outbound',
    '去程机票',
    '现在查 1 月 16 日目标日实际销售，优先舒适出发时段。',
    'https://www.csair.com/cn/',
    '按承运人实际销售',
  ],
  [
    'return',
    '返程机票',
    '按当前方案和天数查返程，核对联程、行李和延误处理。',
    'https://www.ceair.com/',
    '按承运人实际销售',
  ],
  [
    'rail',
    '城际动车',
    '目标乘车日前第 14 天，按发站起售时刻查询。',
    'https://www.12306.cn/',
    '按 12306 放票',
  ],
  [
    'flight',
    '省内航班',
    '仅当所选方案采用飞机时核对值机时间、含税票价和托运。',
    'https://www.ceair.com/',
    '按承运人实际销售',
  ],
  [
    'hotel',
    '酒店',
    '并排核对指定房型、供暖、私汤、取消期限和连住房态。',
    '',
    '按酒店页面',
  ],
  [
    'car',
    '租车',
    '仅自驾时查实际道路、保险、停车及异地还车费。',
    '',
    '按租车合同',
  ],
  [
    'spa',
    '温泉及私汤',
    '确认泡池是否独立、使用时段和房价是否包含。',
    '',
    '按门店确认',
  ],
  [
    'tickets',
    '景区门票',
    '临近出发查景区公示、天气停运及实名要求。',
    'https://lyfw.mct.gov.cn/',
    '营业和预约待复核',
  ],
  [
    'activity',
    '需预约的活动',
    '对高天气依赖体验，优先可取消时段。',
    '',
    '按活动方公告',
  ],
  [
    'dining',
    '特色餐厅',
    '有约会环境或固定班次需求时，复核营业并订位。',
    '',
    '按门店营业',
  ],
  ['identity', '身份证件', '提前一周核对两人携带的有效证件。', '', '出发前'],
  [
    'clothes',
    '分层衣物',
    '准备保暖外套和可叠穿衣物，临行核对最低气温。',
    '',
    '出发前',
  ],
  ['sun', '防晒用品', '户外备太阳镜、遮阳和防晒。', '', '出发前'],
  ['moist', '保湿用品', '干燥地区备润唇和保湿用品。', '', '出发前'],
  ['personal', '个人用品', '按个人习惯准备。', '', '出发前'],
  [
    'charge',
    '充电设备',
    '携带充电器和符合承运人及民航规定的设备。',
    '',
    '出发前',
  ],
  ['swim', '温泉用品', '拟泡温泉时准备泳衣和替换衣物。', '', '出发前'],
  ['shoes', '舒适鞋履', '优先防滑、方便长时间行走的鞋。', '', '出发前'],
  [
    'driver',
    '自驾证件',
    '按租车方要求核对驾驶证和有效身份证件。',
    '',
    '仅自驾',
  ],
];
const filter = {
  city: '',
  category: '',
  level: '',
  atmosphere: '',
  mapDay: '',
  mapType: '',
  hotelCity: '',
  hotelCategory: '',
  wishDone: false,
};
const expanded = new Set();
let model,
  state,
  store,
  route,
  pendingShare,
  lastShare = '',
  noticeTimer,
  gallery,
  returnFocus;
let budgetScenario = 'balanced';
let catalog;

function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => {
    notice.hidden = true;
  }, 3800);
}
function status(value) {
  return statusLabels[value] || value || '待核实';
}
function confidence(value) {
  return (
    { high: '高置信度', medium: '中等置信度', low: '低置信度' }[value] ||
    value ||
    '置信度参见依据'
  );
}
function city(id) {
  return cities[id] || id || '回家';
}
function yuan(value) {
  return `¥${Math.round(Number(value) || 0).toLocaleString('zh-CN')}`;
}
function moneyRange(values) {
  return Array.isArray(values)
    ? `${yuan(values[0])}–${yuan(values[1])}`
    : values
      ? yuan(values)
      : '待核实';
}
function get(id) {
  return model.entities.get(id);
}
function photoFor(id, cityId, kind = '') {
  return (
    model.photoMap.get(id) ||
    model.photos.find(
      (photo) => photo.cityId === cityId && (!kind || photo.kind === kind),
    )
  );
}
function photoSource(photo) {
  return photo
    ? h`${photo.title} · ${photo.author || '作者见来源'} · ${photo.season || '季节未知'} · ${link(photo.sourceUrl, '来源', '')}${photo.licenseUrl ? h` · ${link(photo.licenseUrl, photo.license || '许可', '')}` : ` · ${photo.license || ''}`}`
    : '';
}
function picture(photo, priority = false, className = 'card-photo') {
  if (!photo) return h`<div class="${className}" aria-hidden="true"></div>`;
  const src = assetMap[photo.src] || photo.src;
  const jpg = assetMap[photo.jpeg] || photo.jpeg || src;
  return h`<picture class="${className}">${String(photo.src).endsWith('.webp') ? h`<source type="image/webp" srcset="${src}">` : ''}<img src="${jpg}" alt="${photo.alt || photo.title}" width="${photo.width || 1200}" height="${photo.height || 750}" loading="${priority ? 'eager' : 'lazy'}" decoding="${priority ? 'sync' : 'async'}"${priority ? raw(' fetchpriority="high"') : ''}></picture>`;
}
function photoButton(photo, group = '') {
  return photo
    ? h`<button class="photo-button" type="button" data-action="photo" data-value="${photo.id}" data-group="${group}" aria-label="查看照片：${photo.title}">${picture(photo)}</button>`
    : '';
}
function plan() {
  return (
    model.planMap.get(route.id) ||
    model.planMap.get(state.planId) ||
    model.plans[0]
  );
}
function path(view, id, query = {}) {
  const params = new URLSearchParams(query);
  return `#/${view}${id ? `/${encodeURIComponent(id)}` : ''}${params.size || params.toString() ? `?${params}` : ''}`;
}
function parseRoute() {
  const [pathname, query = ''] = location.hash.slice(1).split('?');
  const [, view, id] = pathname.split('/');
  const params = new URLSearchParams(query);
  const permitted = [
    'home',
    'plans',
    'plan',
    'itinerary',
    'wishlist',
    'budget',
    'hotels',
    'food',
    'map',
    'checklist',
    'transport',
    'sources',
    'print',
  ];
  return {
    view: permitted.includes(view) ? view : 'home',
    id: model?.planMap.has(id) ? id : '',
    params,
  };
}
function save() {
  store.setState(state);
  if (!store.isPersistent())
    notify('当前浏览器无法保存。此页面仍可使用，离开前可复制或导出备份。');
}
function changeState(mutator, redraw = true) {
  mutator(state);
  save();
  if (redraw) draw(false);
}
function daysFor(current) {
  if (Array.isArray(current.variants?.[state.days]))
    return current.variants[state.days];
  const base = current.days.slice();
  if (state.days === 7)
    return base.filter((day) => day.id !== current.removeDayId);
  if (state.days === 9) {
    const index = base.findIndex((day) => day.id === current.insertBeforeDayId);
    base.splice(index >= 0 ? index : base.length - 1, 0, current.extraDay);
  }
  return base.filter(Boolean);
}
function calendar(days = state.days) {
  const format = new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'Asia/Shanghai',
  });
  return Array.from({ length: days }, (_, index) =>
    format.format(new Date(Date.UTC(travelYear, 0, 16 + index))),
  );
}
function choosePlan(current, view = route.view) {
  const label = view === 'plan' ? '查看其他双城方案' : '旅行方案';
  return h`<div class="toolbar">${select(
    label,
    'plan',
    model.plans.map((p) => [p.id, `昆明＋${city(p.id)}`]),
    current.id,
  )}${select(
    '旅行天数',
    'days',
    [
      [7, '7 天 6 晚'],
      [8, '8 天 7 晚'],
      [9, '9 天 8 晚'],
    ],
    state.days,
  )}</div>`;
}
function selected(current, stay) {
  if (!stay) return null;
  const chosen = model.hotelMap.get(state.hotels[`${current.id}:${stay.id}`]);
  const options = model.hotels.filter(
    (hotel) =>
      hotel.cityId === stay.cityId &&
      (!stay.hotelIds?.length || stay.hotelIds.includes(hotel.id)),
  );
  const comfortable = options
    .filter((hotel) => Number(hotel.price?.[0] || 0) > 0)
    .sort((a, b) => a.price[0] - b.price[0]);
  return chosen && options.some((hotel) => hotel.id === chosen.id)
    ? chosen
    : model.hotelMap.get(stay.defaultHotelId) ||
        (stay.cityId === 'kunming'
          ? comfortable[0]
          : comfortable[Math.floor(comfortable.length / 2)]) ||
        options[0];
}
function wishButton(item) {
  const activeStatus = state.wishes[item]?.status;
  const active = activeStatus && activeStatus !== 'unset' ? activeStatus : '';
  return btn(
    active
      ? `已收藏 · ${wishes.find(([key]) => key === active)?.[1] || ''}`
      : '收藏到心愿',
    'wish',
    item,
    { pressed: Boolean(active) },
  );
}
function modeChoices(current) {
  return asList(model.transport.cities[current.id])
    .map((entry) => ({
      ...entry,
      id:
        entry.id ||
        `transport-${current.id}-${String(entry.mode)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')}`,
    }))
    .filter(
      (entry) =>
        entry.from?.includes('昆明') &&
        Array.isArray(entry.cost) &&
        !entry.to?.includes('SWA'),
    );
}
function budgetRows(current, scenario = budgetScenario) {
  const stops = daysFor(current);
  const base = asList(current.budgets?.[scenario]);
  const preference = state.budget[budgetKey(current, scenario)]?.selectedId;
  const alternative = preference
    ? modeChoices(current).find((entry) => entry.id === preference)
    : null;
  return base.map((row) => {
    if (alternative && ['intercity', 'rental'].includes(row.id)) {
      const driving = /self.drive|自驾|租车/i.test(alternative.mode);
      const range =
        (row.id === 'rental') === driving ? alternative.cost : [0, 0];
      return {
        ...row,
        low: range[0],
        high: range[1],
        amount: (range[0] + range[1]) / 2,
      };
    }
    if (!alternative && row.id === 'rental' && !row.amount)
      return { ...row, low: 0, high: 0, amount: 0 };
    const key = row.stayId;
    const nights = key
      ? stops.filter((day) => day.stayId === key).length
      : Math.max(0, state.days - 1);
    const multiplier = row.perDay ? state.days : row.perNight ? nights : 1;
    const stay = current.lodging?.find((place) => place.id === key);
    const hotel =
      stay && state.hotels[`${current.id}:${key}`]
        ? selected(current, stay)
        : null;
    const range = hotel?.price;
    const unitLow =
      range?.[0] ??
      row.nightlyLow ??
      row.dailyLow ??
      row.low ??
      row.amount ??
      0;
    const unitHigh =
      range?.[1] ??
      row.nightlyHigh ??
      row.dailyHigh ??
      row.high ??
      row.amount ??
      0;
    const low = Number(unitLow) * multiplier;
    const high = Number(unitHigh) * multiplier;
    const unitAmount =
      range || multiplier !== 1
        ? (Number(unitLow) + Number(unitHigh)) / 2
        : Number(row.amount ?? (Number(unitLow) + Number(unitHigh)) / 2);
    const amount = Math.round(unitAmount * multiplier);
    return {
      ...row,
      low,
      high,
      amount,
      label: hotel ? `${row.label} · ${hotel.name}` : row.label,
    };
  });
}
function budgetKey(current, scenario = budgetScenario) {
  return `${current.id}:${state.days}:${scenario}`;
}
function total(current, scenario = budgetScenario) {
  const overrides = state.budget[budgetKey(current, scenario)]?.overrides || {};
  const rows = budgetRows(current, scenario).map((row) => {
    const override = overrides[row.id];
    return override === undefined
      ? row
      : { ...row, low: override, high: override, amount: override };
  });
  return rows.reduce(
    (summary, row) => ({
      rows,
      low: summary.low + row.low,
      high: summary.high + row.high,
      amount: summary.amount + row.amount,
    }),
    { rows, low: 0, high: 0, amount: 0 },
  );
}
function footer() {
  return h`<footer class="shell footer"><div class="actions">${jump('来源与更新', path('sources'))}${jump('准备清单', path('checklist', plan()?.id))}${jump('打印版', path('print'))}</div><p class="fineprint">Yunnan Escape 2027 · v${version} · 最近核对 ${model.updated}${offline ? ' · 离线版，外部预订和地图需要联网' : ''}</p></footer>`;
}
function downloadUrl(filename) {
  return new URL(`./deliverables/${filename}`, rootUrl).href;
}
function planGrid() {
  return h`<div class="plan-grid">${model.plans.map((current, index) => {
    const photo = photoFor(
      current.imageId || `cover-${current.id}`,
      current.id,
    );
    return h`<article class="plan-card"><a class="plan-link" href="${path('plan', current.id)}">${picture(photo)}<p class="eyebrow spaced">昆明 ＋ ${city(current.id)} · 综合第 ${index + 1}</p><h3>${current.name}</h3></a><p>${current.summary}</p><p class="muted small">双人 · ${moneyRange([total(current, 'balanced').low, total(current, 'balanced').high])}</p>${wishButton(current.id)}</article>`;
  })}</div>`;
}
function home() {
  const hero = photoFor('hero', 'kunming');
  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Shanghai',
  });
  const local = new Date(`${today}T00:00:00+08:00`).getTime();
  const difference = Math.round(
    (Date.parse('2027-01-16T00:00:00+08:00') - local) / 86400000,
  );
  const countdown = !Number.isFinite(difference)
    ? '2027 年 1 月 16 日'
    : difference > 0
      ? `距离出发 ${difference} 天`
      : difference === 0
        ? '今天出发'
        : difference >= -8
          ? '旅途中'
          : '留住这段慢时光';
  return h`<section class="hero">${picture(hero, true, 'hero-media')}<div class="shell hero-inner"><p class="eyebrow">我们的云南双城度假计划</p><p class="english">Yunnan Escape 2027</p><h1>山野、烟火与慢时光</h1><p>从揭阳到昆明。给风景留一整个下午，也给两个人留一顿慢慢吃的晚饭。</p><div class="actions">${jump('看看三套方案', path('plans'), true)}${jump('翻开每日行程', path('itinerary'))}</div><p class="hero-foot">2027 年 1 月 16 日出发 · 8 天 7 晚 · 两人 · ${countdown}</p></div></section>${hero ? h`<div class="photo-credit">${photoSource(hero)}</div>` : ''}${section('从昆明出发，选一种度假方式', planGrid(), '先看三处目的地的差别，再慢慢挑喜欢的酒店、餐厅和体验。')}${section('把喜欢的留给彼此', h`<div class="grid two-col"><div class="accent-panel"><h3>我们的旅行心愿清单</h3><p>标记特别想去的地方，交换各自的选择，再一起决定。</p>${jump('打开旅行心愿', path('wishlist'))}</div><div class="accent-panel"><h3>给旅程留出余地</h3><p>看三档双人预算、交通预订窗口及天气变化的备选。</p><div class="actions">${jump('看看预算', path('budget'))}${jump('出发准备', path('checklist'))}</div></div></div>`)}${footer()}`;
}
function ranked(weights = state.weights) {
  const defaults = Object.fromEntries(
    model.dimensions.map((dimension) => [dimension.id, dimension.weight]),
  );
  const normalized = core.normalizeWeights(weights, defaults);
  const entries = model.destinations.map((destination) => ({
    ...destination,
    scores: Object.fromEntries(
      Object.entries(destination.scores).map(([id, score]) => [id, score * 10]),
    ),
  }));
  return {
    weights: normalized,
    rows: core.rankDestinations(entries, normalized),
  };
}
function climateFacts(destination) {
  const climate = destination.climateSummary;
  if (!climate) return '';
  const temperatures = climate.janTemperatureC || {};
  const description = [
    temperatures.mean != null ? `均温 ${temperatures.mean}℃` : '',
    temperatures.low != null && temperatures.high != null
      ? `${temperatures.low}–${temperatures.high}℃`
      : '',
    temperatures.extremeLow != null
      ? `历史极端低温 ${temperatures.extremeLow}℃`
      : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const wind =
    typeof climate.wind === 'string'
      ? climate.wind
      : climate.wind?.meanMps != null
        ? `均值 ${climate.wind.meanMps} m/s`
        : text(climate.wind);
  return h`<h4 class="spaced">历史气候参考</h4>${facts([
    ['冬季温度', description || '同口径数据待核实'],
    ['数据口径', temperatures.status],
    ['降水', text(climate.rainfall)],
    ['风', wind],
    ['城市海拔', climate.elevation?.city],
    ['活动点海拔', climate.elevation?.attraction],
  ])}<p class="fineprint">${link(climate.sourceUrl, '气候和海拔来源', '')} · ${climate.checkedAt}</p>`;
}
function rankList() {
  const { weights, rows } = ranked();
  return h`<p class="fineprint">归一化权重 · ${model.dimensions.map((dimension) => `${dimension.label} ${Math.round((weights[dimension.id] || 0) * 100)}%`).join(' ／ ')}</p><div>${rows.map(
    (destination, index) => {
      const photo = photoFor(
        destination.imageId || destination.id,
        destination.id,
      );
      return h`<article class="details ranking-row">${photoButton(photo, destination.id)}<div><p class="eyebrow">综合第 ${index + 1} · ${confidence(destination.confidence)}</p><h3>${destination.name} <span class="ranking-score">${destination.weightedScore}</span></h3><p>${destination.summary}</p>${details(
        '评分依据与取舍',
        h`${facts([
          ['优势', text(destination.pros)],
          ['不足', text(destination.cons)],
          ['入选 / 未入选', destination.elimination],
          ['冬季气候', text(destination.climate)],
          ['海拔', text(destination.elevation)],
        ])}<div>${model.dimensions.map((dimension) => h`<p><strong>${dimension.label} · ${typeof destination.scores?.[dimension.id] === 'number' ? destination.scores[dimension.id] / 10 : '待核实'}/10</strong><br><span class="muted">${text(destination.evidence?.[dimension.id])}</span></p>`)}</div>${climateFacts(destination)}${sourceLinks(destination.sources)}`,
      )}${model.planMap.has(destination.id) ? h`<div class="actions">${jump('看完整方案', path('plan', destination.id))}</div>` : ''}</div></article>`;
    },
  )}</div>`;
}
function plansView() {
  const presets = [
    ['default', '默认偏好'],
    ['spa', '想泡私汤'],
    ['nature', '更想看自然'],
    ['warm', '更想避寒'],
  ];
  return h`${head('Choose a route', '三套双城方案', '旅行目的地按默认权重和证据筛选。你可以用下面的权重调整看看排名怎么变。')}${section('完整行程', planGrid())}${section('目的地决策中心', h`<div class="actions">${presets.map(([id, label]) => btn(label, 'preset', id))}</div><div class="grid two-col">${model.dimensions.map((dimension) => field(`${dimension.label} · 默认 ${dimension.weight}%`, h`<input aria-label="${dimension.label}" data-weight="${dimension.id}" type="range" min="0" max="50" value="${state.weights[dimension.id] ?? dimension.weight}">`))}</div><div id="rank-list" class="spaced">${rankList()}</div>`, '滑块数值按总和归一化。评分变化只用于比较，完整行程保持研究完成时的三套。')}${footer()}`;
}
function subnav(current) {
  return h`<div class="actions">${secondary.map(([view, label]) => jump(label, path(view, current.id)))}</div>`;
}
function gotoDays(title, current, body) {
  return h`${head(city(current.id), title, current.summary)}<div class="shell">${choosePlan(current)}</div>${body}${footer()}`;
}
function planView(current) {
  const days = daysFor(current);
  const amounts = total(current, 'balanced');
  const photo = photoFor(current.imageId || `cover-${current.id}`, current.id);
  return gotoDays(
    `昆明＋${city(current.id)}`,
    current,
    h`<section class="shell section"><div class="grid two-col"><div>${photoButton(photo, current.id)}<p class="fineprint">${photoSource(photo)}</p></div><div><p class="eyebrow">${current.theme}</p><h2>${current.name}</h2><p>${current.summary}</p>${facts(
      [
        ['路线', text(current.route)],
        ['城际与返程', text(current.transit)],
        [
          '住宿',
          current.lodging
            .map(
              (stay) =>
                `${stay.label} ${days.filter((day) => day.stayId === stay.id).length} 晚`,
            )
            .join(' · '),
        ],
        ['双人均衡预算', moneyRange([amounts.low, amounts.high])],
        ['舒适度', text(current.comfort) || '低强度起步 · 预留连住时段'],
        ['旅行日期', `${calendar()[0]} 至 ${calendar()[state.days - 1]}`],
      ],
    )}<div class="actions">${jump('查看每日行程', path('itinerary', current.id), true)}${wishButton(current.id)}${btn('设为首选方案', 'preferred', current.id, { pressed: state.planId === current.id })}</div>${subnav(current)}</div></div></section>${section('这趟旅行的取舍', h`<div class="grid"><div class="panel"><h3>值得体验</h3>${list(current.highlights)}${list(current.pros)}</div><div class="panel"><h3>要考虑的事</h3>${list(current.cons)}${list(current.risks)}</div></div>`)}${section('天气和交通预案', contingencies(current))}`,
  );
}
function contingencies(current) {
  const buffer = current.returnBufferOption;
  return h`${asList(current.contingencies).map((item) => details(item.title, h`<p>${item.detail}</p>`))}${buffer ? details(buffer.title, h`<p>${buffer.detail}</p><p><span class="badge">${buffer.status}</span> · ${moneyRange(buffer.cost)}</p>`) : ''}`;
}
function sourceLinks(sources) {
  return asList(sources).map((source) =>
    typeof source === 'string'
      ? link(source, '来源', '')
      : h`<p class="fineprint">${link(source.url || source.sourceUrl, source.label || source.title || '来源', '')} ${source.checkedAt || ''}</p>`,
  );
}
function activity(item) {
  const label =
    {
      core: '核心体验',
      recommended: '推荐活动',
      optional: '可选',
      rest: '自由休息',
    }[item.type] ||
    item.type ||
    '活动';
  return h`<article class="stack"><p><span class="badge">${label}</span> <strong>${item.title || item.name}</strong> ${item.duration || ''}<br>${item.detail || ''}</p>${get(item.id) ? wishButton(item.id) : ''}</article>`;
}
function meal(current, day, key, label, value, printing) {
  const id = `${current.id}:${day.id}:${key}`;
  const replacement = model.restaurantMap.get(state.meals[id]);
  const options = model.restaurants.filter(
    (place) => place.cityId === day.cityId,
  );
  return h`<div><strong>${label}</strong> ${replacement ? h`${replacement.name} · ${replacement.address}` : text(value)}${!printing && options.length ? details('换一家备选', select('同城餐厅', 'meal', [['', '按行程建议'], ...options.map((item) => [item.id, item.name])], replacement?.id || '', id)) : ''}</div>`;
}
function dayDetails(current, day, index, printing = false) {
  const photo = photoFor(day.imageId, day.cityId);
  const stay = current.lodging.find((lodging) => lodging.id === day.stayId);
  const hotel = selected(current, stay);
  const id = `day-${day.id}`;
  return details(
    h`<span class="summary-date">Day ${index + 1} · ${calendar()[index]}</span> <span class="summary-title">${day.title}</span>`,
    h`<div class="day-body"><div>${photoButton(photo, day.cityId)}<p class="fineprint">${photoSource(photo)}</p>${facts(
      [
        ['所在城市', city(day.cityId)],
        ['起床 / 出发', `${text(day.wake)} ／ ${text(day.depart)}`],
        ['主要交通', h`${text(day.transport)} · ${text(day.minutes)} 分钟`],
        ['自由时间', `${day.freeHours ?? '视当天状况'} 小时`],
        ['强度', `${day.intensity || 1} / 5`],
        ['预计费用', moneyRange(day.cost)],
        [
          '住宿',
          stay
            ? h`${hotel?.name || stay.label} ${!printing ? jump('查看酒店', path('hotels', current.id)) : hotel?.address || ''}`
            : '返程，无住宿',
        ],
      ],
    )}${!printing ? btn(state.activity[day.id] ? '行程已完成' : '标记这天已完成', 'day-done', day.id, { pressed: Boolean(state.activity[day.id]) }) : ''}</div><div class="stack">${meal(current, day, 'breakfast', '早餐', day.breakfast, printing)}<p><strong>上午</strong> ${text(day.morning)}</p>${meal(current, day, 'lunch', '午餐', day.lunch, printing)}<p><strong>下午</strong> ${text(day.afternoon)}</p>${meal(current, day, 'dinner', '晚餐', day.dinner, printing)}<p><strong>夜间与自由活动</strong> ${text(day.evening)}</p>${asList(day.activities).map(activity)}<p class="note"><strong>天气不佳时</strong> ${text(day.rain)}</p><p><strong>可以取消</strong> ${text(day.optional)}</p></div></div>`,
    { id, open: expanded.has(id) || printing, className: 'day' },
  );
}
function itinerary(current) {
  const days = daysFor(current);
  const stays = days
    .map(
      (day) =>
        (day.stayId &&
          selected(
            current,
            current.lodging.find((item) => item.id === day.stayId),
          )?.id) ||
        day.stayId,
    )
    .filter(Boolean);
  const changes = stays.filter(
    (stay, index) => index && stay !== stays[index - 1],
  ).length;
  return gotoDays(
    '把一周过慢一点',
    current,
    section(
      `${state.days} 天 ${state.days - 1} 晚 · 每日行程`,
      h`<p class="muted">酒店更换 ${changes} 次。强度 1 为休息，2 为轻松散步，3 为一般游览或城际移动，4–5 为长时或高负荷活动。</p><div class="day-strip" aria-label="旅行节奏">${days.map((day, index) => h`<a href="${path('itinerary', current.id, { day: day.id })}"><strong>Day ${index + 1}</strong><span class="meter"><span style="width:${Math.min(100, Number(day.intensity || 1) * 20)}%"></span></span><span>${text(day.minutes)} 分钟交通 · ${day.freeHours} 小时自由</span></a>`)}</div>${days.map((day, index) => dayDetails(current, day, index))}`,
    ),
  );
}
function placeLinks(item) {
  const point = item.address ? `${item.name} ${item.address}` : item.name;
  const amap =
    item.mapUrl ||
    (item.gcj02 && item.gcj02.length === 2
      ? `https://uri.amap.com/marker?position=${encodeURIComponent(item.gcj02.join(','))}&name=${encodeURIComponent(item.name)}&coordinate=gaode&callnative=0`
      : `https://www.amap.com/search?query=${encodeURIComponent(point)}`);
  const baidu = `https://map.baidu.com/search/${encodeURIComponent(point)}`;
  return h`<div class="actions">${link(amap, '高德地图')}${link(baidu, '百度地图')}${item.address ? btn('复制地址', 'copy', item.address) : ''}</div>`;
}
function placeCard(item, kind) {
  const photo =
    photoFor(item.imageId || item.id) ||
    model.photos.find((image) => image.objectId === item.id);
  const images = [
    ...asList(item.imageIds)
      .map((id) => photoFor(id))
      .filter(Boolean),
    ...model.photos.filter(
      (image) => image.objectId === item.id && image.id !== photo?.id,
    ),
  ];
  const isHotel = kind === 'hotels';
  const isFood = kind === 'food';
  const dishExampleId =
    isFood &&
    (/过桥米线/.test(text(item.dish))
      ? 'food-crossing-noodles'
      : /乳扇/.test(text(item.dish))
        ? 'food-rushan'
        : /大救驾/.test(text(item.dish))
          ? 'food-dajiujia'
          : '');
  const dishExample = dishExampleId ? photoFor(dishExampleId) : null;
  const detail = isHotel
    ? [
        ['推荐房型', text(item.room)],
        ['供暖', text(item.heating)],
        [
          '面积 / 隔音 / 床品',
          text(
            item.roomDetails || [item.area, item.soundproofing, item.bedding],
          ),
        ],
        ['温泉与私汤', text(item.spa)],
        ['早餐', text(item.breakfast)],
        ['适住日期', text(item.fitDates)],
        ['取消条件', text(item.cancellation)],
        ['近期反馈', text(item.review)],
        ['优点', text(item.pros)],
        ['留意', text(item.cons)],
      ]
    : isFood
      ? [
          ['招牌菜', text(item.dish)],
          ['两人点单', text(item.order)],
          [
            '人均参考',
            Array.isArray(item.price)
              ? moneyRange(item.price.map((value) => value / 2))
              : '待核实',
          ],
          ['适合时段', text(item.period)],
          ['环境', text(item.atmosphere)],
          ['排队', text(item.queue)],
          ['是否专程前往', text(item.worth)],
          ['周边关系', text(item.nearby)],
        ]
      : [
          ['建议停留', text(item.duration)],
          ['天气与备选', text(item.weather)],
        ];
  return h`<article class="place-card" id="place-${item.id}">${photoButton(photo || images[0] || dishExample, item.id)}${dishExample && !photo && !images.length ? h`<p class="fineprint">菜式实拍示例 · 供应及摆盘以门店为准</p>` : ''}<p class="eyebrow">${city(item.cityId)} · ${item.category}</p><h3>${item.name}</h3><p>${item.summary}</p><p class="meta-line"><span class="badge">${status(item.status)}</span> <strong>${moneyRange(item.price || item.cost)}</strong> <span class="muted small">${isHotel ? '每间每晚' : '双人参考'} · ${item.checkedAt || model.updated}</span></p><p class="muted small">${item.address || '地址待复核'}</p><div class="actions">${wishButton(item.id)}${isFood ? btn(state.wishes[item.id]?.done ? '已体验' : '标记已体验', 'item-done', item.id, { pressed: Boolean(state.wishes[item.id]?.done) }) : ''}</div>${details(isHotel ? '房型、私汤与住客反馈' : isFood ? '点单、环境与用餐建议' : '停留和天气备选', h`${facts(detail)}${photo || images.length ? h`<div class="grid">${[photo, ...images].filter(Boolean).map((image) => h`<figure>${photoButton(image, item.id)}<figcaption class="fineprint">${photoSource(image)}</figcaption></figure>`)}</div>` : h`<p class="fineprint">${isFood && item.dishImageId ? '相关菜品图片见下方图集。' : '此条目可转载照片待补充，可查看来源图库。'}</p>`}<div class="actions">${link(item.bookingUrl, '预订或查房态')}${link(item.galleryUrl, '查看图库')}${link(item.sourceUrl, '信息源')}</div>${sourceLinks(item.sources)}${placeLinks(item)}`)}</article>`;
}
function hotelView(current) {
  const days = daysFor(current);
  const hotelCities = [...new Set(current.lodging.map((item) => item.cityId))];
  const directory = model.hotels.filter((item) =>
    hotelCities.includes(item.cityId),
  );
  const filtered = directory.filter(
    (item) =>
      (!filter.hotelCity || filter.hotelCity === item.cityId) &&
      (!filter.hotelCategory || filter.hotelCategory === item.category),
  );
  return gotoDays(
    '选一个想多住一晚的地方',
    current,
    section(
      '住宿阶段与房型',
      h`<div class="grid">${current.lodging.map((stay) => {
        const nights = days.filter((day) => day.stayId === stay.id).length;
        if (!nights) return '';
        const options = (
          stay.hotelIds?.length
            ? stay.hotelIds.map((id) => model.hotelMap.get(id))
            : model.hotels.filter((item) => item.cityId === stay.cityId)
        ).filter(Boolean);
        const hotel = selected(current, stay);
        return h`<div class="panel"><p class="eyebrow">${city(stay.cityId)} · 连住 ${nights} 晚</p><h3>${stay.label}</h3><p>${stay.summary || stay.note || '按当天节奏选交通便利或适合留在酒店的房型。'}</p>${select('替换酒店并同步预算', 'hotel', [['', '按方案预算'], ...options.map((item) => [item.id, `${item.name} · ${moneyRange(item.price)}`])], state.hotels[`${current.id}:${stay.id}`] || '', `${current.id}:${stay.id}`)}<p class="fineprint">行程显示：${hotel?.name || '待选酒店'}</p></div>`;
      })}</div><h3 class="spaced">酒店目录</h3><div class="toolbar">${select('酒店城市', 'hotel-city', optionsFor(directory, 'cityId', '全程城市'), filter.hotelCity)}${select('住宿类型', 'hotel-category', optionsFor(directory, 'category', '全部住宿'), filter.hotelCategory)}</div><div class="grid">${filtered.map((item) => placeCard(item, 'hotels'))}</div>${filtered.length ? '' : h`<p class="empty">当前条件下没有酒店，换一个住宿类型看看。</p>`}`,
      '价格以参考区间呈现。冬季房型、私汤和取消日期请在预订前再核对。',
    ),
  );
}
function optionsFor(items, key, allLabel) {
  return [
    ['', allLabel],
    ...Array.from(
      new Set(items.map((item) => text(item[key])).filter(Boolean)),
    ).map((item) => [item, key === 'cityId' ? city(item) : item]),
  ];
}
function food(current) {
  const items = model.restaurants;
  const filtered = items.filter(
    (item) =>
      (!filter.city || filter.city === item.cityId) &&
      (!filter.category || filter.category === text(item.category)) &&
      (!filter.level || filter.level === foodLevel(item)) &&
      (!filter.atmosphere || text(item.atmosphere).includes(filter.atmosphere)),
  );
  const category = optionsFor(items, 'category', '所有类别');
  const atmospheres = optionsFor(items, 'atmosphere', '所有氛围');
  const photos = model.photos.filter(
    (photo) =>
      ['food', 'dish'].includes(photo.kind) &&
      (!filter.city || photo.cityId === filter.city),
  );
  return h`${head('Taste of Yunnan', '在地风味', '按城市、用餐场景和花费选择。价格与营业状态请临近出发复查。')}<section class="shell section"><div class="toolbar">${select('城市', 'food-city', optionsFor(items, 'cityId', '全部城市'), filter.city)}${select('类别', 'food-category', category, filter.category)}${select(
    '消费水平',
    'food-level',
    [
      ['', '所有价位'],
      ['小吃轻食', '小吃轻食'],
      ['日常正餐', '日常正餐'],
      ['约会升级', '约会升级'],
    ],
    filter.level,
  )}${select('用餐氛围', 'food-atmosphere', atmospheres, filter.atmosphere)}</div><p class="fineprint">找到 ${filtered.length} 家 · ${jump('回到当前行程', path('itinerary', current.id))}</p><div class="grid">${filtered.map((item) => placeCard(item, 'food'))}</div>${filtered.length ? '' : h`<p class="empty">没有符合这些条件的餐厅。换个城市或清除一项筛选看看。</p>`}</section>${photos.length ? section('菜品图集', h`<div class="grid">${photos.map((photo) => h`<figure>${photoButton(photo, 'food')}${photoSource(photo)}</figure>`)}</div>`, '图集标明实际拍摄的菜品，部分菜品照片为当地风味介绍。') : ''}${footer()}`;
}
function foodLevel(item) {
  if (['小吃轻食', '日常正餐', '约会升级'].includes(item.priceLevel))
    return item.priceLevel;
  const upper = Number(item.price?.[1] || 0);
  return upper <= 100 ? '小吃轻食' : upper <= 240 ? '日常正餐' : '约会升级';
}
function budgetMetrics(current) {
  const calculated = total(current);
  return h`<div class="grid">${[
    [
      '两人预计',
      calculated.amount,
      moneyRange([calculated.low, calculated.high]),
    ],
    ['每人预计', calculated.amount / 2, '两人合计 ÷ 2'],
    ['双人日均', calculated.amount / state.days, `${state.days} 天`],
  ].map(
    ([label, amount, extra]) =>
      h`<div class="accent-panel"><p>${label}</p><p class="budget-value">${yuan(amount)}</p><p class="fineprint">${extra}</p></div>`,
  )}</div>`;
}
function budgetComparison(current) {
  const calculated = total(current);
  return h`<div class="grid">${model.plans.map((candidate) => {
    const other = total(candidate);
    const difference = other.amount - calculated.amount;
    return h`<div class="panel"><h3>昆明＋${city(candidate.id)}</h3><p>${yuan(other.amount)} · ${moneyRange([other.low, other.high])}</p><p class="fineprint">${candidate.id === current.id ? '当前方案' : `${difference >= 0 ? '约多' : '约少'} ${yuan(Math.abs(difference))}`}</p></div>`;
  })}</div>`;
}
function categoryTotals(current) {
  const calculated = total(current);
  return h`<dl class="facts">${calculated.rows.map((row) => h`<dt>${row.label}</dt><dd>${yuan(row.amount)} · ${calculated.amount ? ((100 * row.amount) / calculated.amount).toFixed(0) : 0}%</dd>`)}</dl>`;
}
function budgetView(current) {
  const calculated = total(current);
  const blurbs = {
    value: '保留核心体验，优先用便利舒适的基础房型。',
    balanced: '把预算增量留给景观、私汤或一顿好饭。',
    premium: '升级关键夜房型与舒适接送，按实际体验选择。',
  };
  const estimates = asList(model.itineraryRaw.budgetNotes);
  return gotoDays(
    '把钱花在想记住的地方',
    current,
    h`${section('双人预算计算器', h`<div class="actions">${scenarios.map(([id, label]) => btn(label, 'scenario', id, { pressed: id === budgetScenario }))}</div><p class="muted">${blurbs[budgetScenario]}</p><div class="toolbar">${select('比较城际交通成本', 'budget-mode', [['', '按行程推荐交通'], ...modeChoices(current).map((entry) => [entry.id, `${entry.title} · ${moneyRange(entry.cost)}`])], state.budget[budgetKey(current)]?.selectedId || '')}</div><div id="budget-metrics">${budgetMetrics(current)}</div><div class="grid two-col spaced"><div class="panel"><h3>调整分类金额</h3><p class="fineprint">输入双人总价，清空恢复参考值。住宿替换和停留晚数会影响未手动覆盖的金额。</p>${calculated.rows.map((row) => h`<label class="budget-row"><span><strong>${row.label}</strong><br><span class="fineprint">参考 ${moneyRange([row.low, row.high])}</span></span><input aria-label="${row.label}" data-budget="${row.id}" type="number" min="0" max="1000000" step="1" inputmode="decimal" placeholder="${Math.round(row.amount)}" value="${state.budget[budgetKey(current)]?.overrides?.[row.id] ?? ''}"></label>`)}<div class="actions">${btn('恢复本档方案参考', 'budget-reset')}</div></div><div class="panel"><h3>分类支出及占比</h3><div id="budget-categories">${categoryTotals(current)}</div>${estimates.length ? details('估算范围与套餐口径', list(estimates)) : ''}</div></div>`, '以下为计划估算，实际购买价格受日期、航班、房型和取消政策影响。')}${section('其他方案花费对比', h`<div id="budget-comparison">${budgetComparison(current)}</div>`)}`,
  );
}
function wishLabel(value) {
  return wishes.find(([id]) => id === value)?.[1] || '尚未选择';
}
function entityName(id) {
  return get(id)?.name || get(id)?.title || id;
}
function voteSummary(currentState) {
  const votes = currentState.votes || {};
  const order = (votes.ranking || [])
    .filter(Boolean)
    .map((id) => `昆明＋${city(id)}`);
  return facts([
    ['方案顺序', order.join(' → ') || '还没排序'],
    ['心仪酒店', entityName(votes.hotel) || '尚未选择'],
    ['想吃的美食', entityName(votes.restaurant) || '尚未选择'],
    ['想体验', entityName(votes.experience) || '尚未选择'],
  ]);
}
function compare() {
  if (!state.partner)
    return h`<p class="empty">收到对方的分享链接后，预览并导入，就能在这里查看两人的选择。</p>`;
  const result = core.compareWishes(state, state.partner);
  const common = result.common.filter(
    (row) =>
      ['must', 'consider'].includes(row.self.status) &&
      ['must', 'consider'].includes(row.partner.status),
  );
  const sharedPlans = state.votes.ranking
    .filter(Boolean)
    .filter((id) => state.partner.votes.ranking.includes(id));
  const groups = [
    ...['方案', '酒店', '餐厅', '景点', '体验'].map((group) => [
      `共同喜欢 · ${group}`,
      common
        .filter((row) => get(row.id)?.group === group)
        .map((row) => entityName(row.id)),
    ]),
    [
      '你特别想去，对方尚未选',
      [
        ...result.selfOnly,
        ...result.both.filter((row) => row.partner.status === 'unset'),
      ]
        .filter((row) => row.self?.status === 'must')
        .map((row) => entityName(row.id)),
    ],
    [
      '对方特别想去，你尚未选',
      [
        ...result.partnerOnly,
        ...result.both.filter((row) => row.self.status === 'unset'),
      ]
        .filter((row) => row.partner?.status === 'must')
        .map((row) => entityName(row.id)),
    ],
    [
      '偏好有差异',
      result.conflicts
        .filter(
          (row) =>
            row.self.status !== row.partner.status &&
            row.self.status !== 'unset' &&
            row.partner.status !== 'unset',
        )
        .map(
          (row) =>
            `${entityName(row.id)} · 你：${wishLabel(row.self.status)} ／ 对方：${wishLabel(row.partner.status)}`,
        ),
    ],
  ];
  if (sharedPlans.length)
    groups.unshift([
      '双方列入偏好的方案',
      sharedPlans.map((id) => `昆明＋${city(id)}`),
    ]);
  return h`<div class="grid two-col"><div class="panel"><h3>你的偏好</h3>${voteSummary(state)}</div><div class="panel"><h3>对方的这次快照</h3>${voteSummary(state.partner)}${btn('清除对方快照', 'remove-partner')}</div></div><div class="grid spaced">${groups.map(([label, items]) => h`<div class="panel"><h3>${label}</h3>${items.length ? list(items) : h`<p class="muted">暂时没有</p>`}</div>`)}</div>`;
}
function wishlist() {
  const entries = [...model.entities.values()]
    .filter((item) => state.wishes[item.id])
    .filter(
      (item) =>
        (!filter.city || item.cityId === filter.city) &&
        (!filter.category || item.group === filter.category) &&
        (!filter.wishDone || state.wishes[item.id].done),
    );
  const rankOptions = [
    ['', '尚未选择'],
    ...model.plans.map((p) => [p.id, `昆明＋${city(p.id)}`]),
  ];
  const options = (items) => [
    ['', '尚未选择'],
    ...items.map((item) => [item.id, `${item.name || item.title}`]),
  ];
  return h`${head('Our Travel Wishlist', '我们的旅行心愿清单', '留下一句为什么喜欢，或用分享链接把你的选择交给对方。')}${section('先说说偏好', h`<div class="panel"><div class="grid">${['第一选择', '第二选择', '第三选择'].map((title, index) => select(title, 'vote-rank', rankOptions, state.votes.ranking[index] || '', index))}${select('最喜欢的酒店', 'vote-hotel', options(model.hotels), state.votes.hotel)}${select('最想吃的美食', 'vote-restaurant', options(model.restaurants), state.votes.restaurant)}${select('最想体验的活动', 'vote-experience', options([...model.entities.values()].filter((item) => ['景点', '体验'].includes(item.group))), state.votes.experience)}</div><div class="actions">${btn('生成分享链接', 'share', '', { primary: true })}${btn('查看心愿文字摘要', 'summary')}${btn('粘贴对方的分享链接', 'paste-share')}</div><p class="fineprint">分享快照只含选择和完成标记，可由任何拿到链接的人查看。个人备注留在本机。</p></div>`)}${section(
    '已收藏的地方',
    h`<div class="toolbar">${select('城市', 'wish-city', optionsFor([...model.entities.values()], 'cityId', '全部城市'), filter.city)}${select('类别', 'wish-group', optionsFor([...model.entities.values()], 'group', '所有类别'), filter.category)}<label class="check"><input type="checkbox" data-field="wish-done"${attr(filter.wishDone, 'checked')}>只看已完成</label></div>${
      entries.length
        ? h`<div class="grid">${entries.map((item) => {
            const saved = state.wishes[item.id];
            return h`<div class="panel"><p class="eyebrow">${city(item.cityId)} · ${item.group}</p><h3>${item.name || item.title}</h3>${select('旅行心愿', 'wish-status', wishes, saved.status, item.id)}${field('个人备注', h`<textarea data-field="wish-note" data-item="${item.id}" maxlength="280">${saved.note}</textarea>`)}<div class="actions">${btn(saved.done ? '标记未完成' : '标记已完成', 'item-done', item.id, { pressed: saved.done })}${btn('移出心愿', 'wish-remove', item.id)}</div></div>`;
          })}</div>`
        : h`<p class="empty">这里还没有符合条件的收藏。${jump('去看三套方案', path('plans'))}</p>`
    }`,
  )}${section('两个人的选择', compare())}${section('在设备之间保留记录', h`<div class="actions">${btn('导出 JSON 备份', 'export')}${btn('导入 JSON 备份', 'import')}${btn('清空心愿', 'clear-wishes')}${btn('重置本机旅行记录', 'reset')}</div><p class="fineprint">备份可包含个人备注，请自行保管。浏览器清理缓存、更换设备或微信环境变化都可能丢失本地记录。</p>`)}${footer()}`;
}
const mapNodes = [
  ['kunming', 305, 119],
  ['dali', 193, 100],
  ['tengchong', 77, 131],
  ['lijiang', 178, 61],
  ['shangrila', 140, 28],
  ['xishuangbanna', 208, 220],
  ['puer', 220, 180],
  ['mangshi', 65, 163],
  ['jianshui', 321, 171],
];
function diagram(current, showAll = false) {
  const nodes = showAll
    ? mapNodes
    : [
        ['swa', 357, 105],
        ...mapNodes.filter((node) => ['kunming', current.id].includes(node[0])),
      ];
  const origin = nodes.find(([id]) => id === 'kunming');
  return h`<svg class="route-map" viewBox="0 0 430 256" role="img" aria-label="${showAll ? '云南候选目的地分布示意图' : '揭阳至昆明双城路线示意图'}">${nodes.filter(([id]) => id !== 'kunming').map(([, x, y]) => h`<path d="M${origin[1]} ${origin[2]}L${x} ${y}"></path>`)}${nodes.map(([id, x, y]) => h`<g><circle cx="${x}" cy="${y}" r="5"></circle><text x="${x + 9}" y="${y + 4}">${id === 'swa' ? '揭阳 SWA' : city(id)}</text></g>`)}</svg>`;
}
const terminals = [
  {
    id: 'swa',
    name: '揭阳潮汕国际机场',
    address: '广东省揭阳市榕城区登岗镇',
    cityId: 'swa',
  },
  {
    id: 'kmg',
    name: '昆明长水国际机场',
    address: '云南省昆明市官渡区长水街道',
    cityId: 'kunming',
  },
  {
    id: 'kunming-south',
    name: '昆明南站',
    address: '云南省昆明市呈贡区吴家营',
    cityId: 'kunming',
  },
  {
    id: 'kunming-rail',
    name: '昆明站',
    address: '云南省昆明市官渡区北京路',
    cityId: 'kunming',
  },
  {
    id: 'dali-station',
    name: '大理站',
    address: '云南省大理白族自治州大理市下关',
    cityId: 'dali',
  },
  {
    id: 'tcg',
    name: '腾冲驼峰机场',
    address: '云南省保山市腾冲市清水镇',
    cityId: 'tengchong',
  },
  {
    id: 'banna-rail',
    name: '西双版纳站',
    address: '云南省西双版纳傣族自治州景洪市',
    cityId: 'xishuangbanna',
  },
  {
    id: 'jhg',
    name: '西双版纳嘎洒国际机场',
    address: '云南省西双版纳傣族自治州景洪市嘎洒街道',
    cityId: 'xishuangbanna',
  },
];
function mapView(current) {
  const days = daysFor(current);
  const day = days.find((item) => item.id === filter.mapDay);
  const relevant = (item) =>
    day
      ? [day.cityId].includes(item.cityId)
      : ['kunming', current.id, 'swa'].includes(item.cityId);
  const places = [
    ...terminals.map((item) => ({ ...item, group: '交通' })),
    ...model.hotels.map((item) => ({ ...item, group: '酒店' })),
    ...model.restaurants.map((item) => ({ ...item, group: '美食' })),
    ...model.attractions.map((item) => ({
      ...item,
      group: String(item.category).includes('温泉') ? '温泉' : '景点',
    })),
  ].filter(
    (item) =>
      relevant(item) && (!filter.mapType || item.group === filter.mapType),
  );
  return gotoDays(
    '看一眼两座城怎么走',
    current,
    h`${section('双城与每日路线', h`<div class="grid two-col"><figure>${diagram(current)}<figcaption class="fineprint">方位与线段为示意，实际路线请通过地点卡片查询。</figcaption></figure><figure>${diagram(current, true)}<figcaption class="fineprint">候选目的地分布</figcaption></figure></div><div class="toolbar spaced">${select('筛选日期', 'map-day', [['', '全程'], ...days.map((item, index) => [item.id, `Day ${index + 1} · ${item.title}`])], filter.mapDay)}${select('筛选地点', 'map-type', [['', '全部地点'], ...['交通', '酒店', '美食', '景点', '温泉'].map((label) => [label, label])], filter.mapType)}</div>${day ? h`<div class="accent-panel"><h3>${day.title}</h3><p>${day.morning} → ${day.afternoon}</p><p>交通：${day.transport}，${day.minutes} 分钟参考</p></div>` : ''}`)}${day ? section('同城活动备选', h`<div class="grid">${model.attractions.filter((item) => item.cityId === day.cityId).map((item) => placeCard(item, 'attractions'))}</div>`) : ''}${section('地点与导航', h`<div class="grid">${places.map((item) => h`<article class="panel"><p class="eyebrow">${city(item.cityId)} · ${item.group}</p><h3>${item.name}</h3><p>${item.address || '地址待核实'}</p>${placeLinks(item)}${get(item.id) ? wishButton(item.id) : ''}</article>`)}</div>`)}`,
  );
}
function transportCard(entry) {
  return h`<article class="panel"><p class="eyebrow">${text(entry.mode)}</p><h3>${entry.title}</h3><p><span class="badge">${status(entry.status)}</span></p>${facts(
    [
      ['起终点', `${entry.from} → ${entry.to}`],
      [
        '门到门',
        `${entry.minutes ? `${asList(entry.minutes).join('–')} 分钟` : '目标日待核实'}`,
      ],
      ['双人估算', moneyRange(entry.cost)],
      ['行李', text(entry.baggage)],
      ['查核时间', entry.checkedAt],
    ],
  )}<p>${entry.detail}</p>${entry.doorToDoorBreakdown ? details('门到门时间拆分', facts(Object.entries(entry.doorToDoorBreakdown).map(([key, value]) => [{ airportAccessAndCheckInMinutes: '机场接驳及提前到达', airborneMinutes: '飞行', arrivalAndTransferMinutes: '抵达与酒店接驳' }[key] || key, `${asList(value).join('–')} 分钟`]))) : ''}${entry.referenceSameWeekday ? details('近期同星期参考班次', h`<p class="fineprint">时间按当地时区，仅供比较。</p><ul class="compact-list">${entry.referenceSameWeekday.map((item) => h`<li>${item.date} ${item.weekday} · ${item.flightNo} ${item.operator} · ${item.depart}–${item.arrive} · ${item.durationMinutes} 分钟 · ${link(item.sourceUrl, '来源', '')}</li>`)}</ul>`) : ''}<div class="actions">${link(entry.officialQueryUrl, '航司查询')}${link(entry.sourceUrl, '信息来源')}</div>${sourceLinks(entry.sources)}</article>`;
}
function transportView(current) {
  const selectedCity = filter.transportCity || current.id;
  const all = model.transport.cities[selectedCity] || [];
  return gotoDays(
    '交通怎么走更舒适',
    current,
    h`${section('揭阳飞昆明', h`<div class="grid">${asList(model.transport.outbound).map(transportCard)}</div>`, '2027 年 1 月 16 日，优先选择抵达后还来得及休息的时段。')}${section(
      '城际交通与返程',
      h`<div class="toolbar">${select(
        '查看候选城市',
        'transport-city',
        model.destinations.map((item) => [item.id, item.name]),
        selectedCity,
      )}</div><div class="grid">${asList(all).map(transportCard)}</div>`,
    )}${model.transport.returnOptions?.[selectedCity]?.length ? section('三种返程路径', h`<div class="grid">${model.transport.returnOptions[selectedCity].map(transportCard)}</div>`, '分别核对 1 月 22、23、24 日的总耗时、行李和联程条件。') : ''}${section('查询与缓冲', h`${list(model.transport.notes)}<div class="actions">${link('https://kyfw.12306.cn/index/view/infos/sale_time.html', '核对铁路起售时间')}${jump('加入旅行准备', path('checklist', current.id))}</div>`)}`,
  );
}
function queryDate(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 14);
  return date.toISOString().slice(0, 10);
}
function checklistView(current) {
  const dates = core.tripDates(state.days).dates;
  const transfer = daysFor(current).findIndex(
    (day, index, array) =>
      index &&
      day.cityId !== 'kunming' &&
      array[index - 1].cityId === 'kunming',
  );
  return gotoDays(
    '出发前，把这些准备好',
    current,
    section(
      '预订及旅行准备',
      h`<p class="note">勾选只表示你的记录。车票、航班、房态和预约结果在各自服务页面确认。当前行程返程 ${dates[dates.length - 1].date}。</p><ul class="check-list">${checklist.map(
        ([id, label, detail, url, status]) => {
          const item = state.checklist[id] || {};
          const rail =
            id === 'rail' && transfer >= 0
              ? ` 这套路线预计跨城日 ${dates[transfer].date}，如乘动车预计 ${queryDate(dates[transfer].date)} 查询。返程若乘动车，预计 ${queryDate(dates[dates.length - 1].date)} 查询。`
              : '';
          return h`<li><label class="check"><input type="checkbox" data-field="check-done" data-item="${id}"${attr(item.done, 'checked')}><strong>${label}</strong> <span class="badge">${status}</span></label><p class="muted small">${detail}${rail}</p>${link(url, '查询入口')}${details('个人备注', field('个人备注', h`<input data-field="check-note" data-item="${id}" value="${item.note || ''}" maxlength="280">`))}</li>`;
        },
      )}</ul>`,
    ),
  );
}
function sourceView() {
  const entries = [
    ...model.destinations.flatMap((item) => asList(item.sources)),
    ...model.hotels.map((item) => ({
      label: item.name,
      url: item.sourceUrl,
      checkedAt: item.checkedAt,
    })),
    ...model.restaurants.map((item) => ({
      label: item.name,
      url: item.sourceUrl,
      checkedAt: item.checkedAt,
    })),
    ...model.attractions.map((item) => ({
      label: item.name,
      url: item.sourceUrl,
      checkedAt: item.checkedAt,
    })),
  ];
  const relevant = [
    ...new Map(
      entries.filter((item) => item?.url).map((item) => [item.url, item]),
    ).values(),
  ];
  return h`${head('Field notes', '来源、版本与待核实', '行程中的估算用于比较与准备。临近出发以航空公司、12306、酒店及景区当日信息复核。')}${section('最近更新', h`<p>v${version} · ${model.updated} · 首次整理八城比较和三套双城行程。</p><ul class="compact-list"><li>目标日期航空公司实际销售、直飞与联程窗口、票价和行李。</li><li>12306 初始发售及跨城接驳。按 15 天预售规则复核。</li><li>指定客房的房态、取暖、景观、独立私汤与取消政策。</li><li>冬季开放、交通管制、温泉及景区预约。出发前 7–10 天查预报，出行当天查预警。</li></ul>`)}${!offline ? section('下载旅行资料', h`<div class="actions">${link(downloadUrl('Yunnan_Escape_2027_Offline.html'), '单文件离线版')}${link(downloadUrl('Yunnan_Escape_2027_Print.pdf'), '旅行手册 PDF')}${link(downloadUrl('cover.png'), '项目封面图')}${link(new URL('assets/site-qr.png', rootUrl).href, '网站二维码')}${model.plans.map((current, index) => link(downloadUrl(`share-cards/plan-${index + 1}-${current.id}.png`), `${city(current.id)}分享卡`))}</div>`) : ''}${section('外部来源', sourceLinks(relevant), '参考价格、历史气候、规划假设和已核实事实在对应条目上标注。')}${section('照片署名', h`<div class="stack">${model.photos.map((photo) => h`<p>${photoSource(photo)}</p>`)}</div>`)}${footer()}`;
}
function printView() {
  return h`${head('Yunnan Escape 2027', '云南双城度假手册', `山野、烟火与慢时光 · 两人 · ${calendar()[0]} 至 ${calendar()[state.days - 1]}`)}${model.plans.map(
    (current) =>
      section(
        `昆明＋${city(current.id)}｜${current.name}`,
        h`<figure class="print-cover">${picture(photoFor(current.imageId || `cover-${current.id}`, current.id))}<figcaption class="fineprint">${photoSource(photoFor(current.imageId || `cover-${current.id}`, current.id))}</figcaption></figure><p>${current.summary}</p><p><strong>主要交通</strong> ${text(current.transit)}</p><p><strong>均衡双人预算</strong> ${moneyRange([total(current, 'balanced').low, total(current, 'balanced').high])}</p><ol class="print-days">${daysFor(
          current,
        ).map(
          (day, index) =>
            h`<li><strong>${calendar()[index]} ${day.title}</strong> · ${city(day.cityId)} · ${day.transport} · ${day.minutes} 分钟<br>${day.morning}。${day.afternoon}。${day.dinner}。<br>${
              day.stayId
                ? `住宿 ${
                    selected(
                      current,
                      current.lodging.find((item) => item.id === day.stayId),
                    )?.name || city(day.cityId)
                  }`
                : '返程'
            }。备选 ${day.rain}。</li>`,
        )}</ol>${details(
          '住宿和美食地址',
          h`<ul class="compact-list">${[...model.hotels, ...model.restaurants]
            .filter((item) => item.cityId === current.id)
            .slice(0, 8)
            .map((item) => h`<li>${item.name} · ${item.address}</li>`)}</ul>`,
          { open: true },
        )}<p class="fineprint">航班、铁路、住宿及营业安排以目标日核实为准。最近核实 ${model.updated}。</p>`,
      ),
  )}<section class="shell section"><h2>昆明住宿与美食地址</h2><ul>${[
    ...model.hotels,
    ...model.restaurants,
  ]
    .filter((item) => item.cityId === 'kunming')
    .slice(0, 12)
    .map(
      (item) => h`<li>${item.name} · ${item.address}</li>`,
    )}</ul><div class="actions">${btn('打印或存为 PDF', 'print')}</div></section>${footer()}`;
}
function navFor(view) {
  if (
    view === 'plan' ||
    view === 'plans' ||
    secondary.some(([name]) => name === view)
  )
    return 'plans';
  return view;
}
function draw(pushFocus = false) {
  const current = plan();
  const pages = {
    home,
    plans: plansView,
    plan: planView,
    itinerary,
    wishlist,
    budget: budgetView,
    hotels: hotelView,
    food,
    map: mapView,
    checklist: checklistView,
    transport: transportView,
    sources: sourceView,
    print: printView,
  };
  render(main, pages[route.view](current));
  main.setAttribute('aria-busy', 'false');
  render(
    nav,
    tabs.map(
      ([id, label]) =>
        h`<a class="nav-item" href="${path(id, ['itinerary', 'budget'].includes(id) ? current.id : '')}"${navFor(route.view) === id ? raw(' aria-current="page"') : ''}>${navIcon(id)}<span>${label}</span></a>`,
    ),
  );
  if (pushFocus) {
    const day = route.params.get('day');
    const line = day && document.getElementById(`day-${day}`);
    if (line) {
      line.open = true;
      expanded.add(line.id);
      line.scrollIntoView({ block: 'start' });
      line.querySelector('summary')?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      main.focus({ preventScroll: true });
    }
  }
}
function openModal(title, body) {
  if (!overlay.open && !overlay.classList.contains('fallback-open'))
    returnFocus = document.activeElement;
  render(
    overlay,
    h`<div class="overlay-head"><h2 id="overlay-title">${title}</h2>${btn('关闭', 'modal-close')}</div>${body}`,
  );
  if (!overlay.open && !overlay.classList.contains('fallback-open')) {
    if (typeof overlay.showModal === 'function') overlay.showModal();
    else {
      overlay.setAttribute('open', '');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.classList.add('fallback-open');
    }
  }
  overlay.querySelector('button')?.focus();
}
function closeModal() {
  gallery = null;
  if (overlay.classList.contains('fallback-open')) {
    overlay.classList.remove('fallback-open');
    overlay.removeAttribute('open');
  } else if (overlay.open) overlay.close();
  returnFocus?.focus?.();
}
function galleryView() {
  const { photos, index } = gallery;
  const photo = photos[index];
  openModal(
    photo.title,
    h`<div id="gallery-viewer">${picture(photo, true, 'viewer-media')}</div><p class="fineprint">${photoSource(photo)}</p><div class="actions">${btn('上一张', 'photo-step', -1, { disabled: photos.length < 2 })}<span>${index + 1} / ${photos.length}</span>${btn('下一张', 'photo-step', 1, { disabled: photos.length < 2 })}</div>`,
  );
}
function fieldText(label, value) {
  return field(label, h`<textarea id="copy-text" readonly>${value}</textarea>`);
}
async function copy(value, label = '复制成功') {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      notify(label);
      return;
    }
  } catch {
    /* On constrained WebViews, use text selection instead. */
  }
  openModal(
    '手动复制',
    h`<p>长按下面文字，选择复制。</p>${fieldText('可复制内容', value)}${btn('选中全部', 'select-text')}`,
  );
  const area = document.querySelector('#copy-text');
  area?.focus();
  area?.select();
}
function wishlistText(optionalState = state) {
  const order = optionalState.votes.ranking
    .filter(Boolean)
    .map((id) => `昆明＋${city(id)}`)
    .join(' → ');
  const items = Object.entries(optionalState.wishes)
    .filter(([, entry]) => entry.status !== 'unset' || entry.done)
    .map(
      ([id, entry]) =>
        `${entityName(id)}｜${wishLabel(entry.status)}${entry.done ? '｜已完成' : ''}`,
    );
  return [
    '我们的旅行心愿清单',
    `旅行 ${optionalState.days} 天`,
    order ? `偏好：${order}` : '',
    ...['hotel', 'restaurant', 'experience'].map((type) =>
      optionalState.votes[type] ? entityName(optionalState.votes[type]) : '',
    ),
    ...items,
  ]
    .filter(Boolean)
    .join('\n');
}
function publicRoot() {
  return offline
    ? globalThis.YUNNAN_PUBLIC_URL ||
        document.querySelector('meta[property="og:url"]')?.content ||
        ''
    : new URL('./', location.href).href;
}
function shareView() {
  const current = plan();
  const base = publicRoot();
  const id = state.planId || state.votes.ranking[0] || current.id;
  const direct = base
    ? new URL(path('plan', id, { days: state.days }), base).href
    : '';
  let share = '';
  if (base) {
    try {
      const token = core.encodeShare({ ...state, planId: id }, catalog);
      share = new URL(path('wishlist', id, { share: token }), base).href;
      if (share.length > core.SHARE_MAX_URL_LENGTH) share = '';
    } catch {
      /* A text summary remains available on oversized data. */
    }
  }
  openModal(
    '分享你的旅行选择',
    h`<p>这是你当前偏好的快照。复制链接后，可通过微信发给对方。</p>${share ? h`${fieldText('分享链接', share)}<div class="actions">${btn('复制分享链接', 'copy', share, { primary: true })}</div>` : h`<p class="note">${base ? '选择较多，链接超出长度上限。可以发送文字摘要与方案链接。' : '离线版缺少已发布的网站地址。可以发送文字摘要。'}</p>`}${direct ? field('首选方案直接访问链接', h`<input readonly aria-label="方案链接" value="${direct}">`) : ''}<div class="actions">${btn('复制文字摘要', 'copy', wishlistText())}${direct ? btn('复制方案链接', 'copy', direct) : ''}</div>`,
  );
}
function sharePreview(token) {
  try {
    pendingShare = core.decodeShare(token, catalog);
    openModal(
      '预览对方的旅行选择',
      h`<p>你可以把这次选择并入对比面板。已有的个人选择会保留。</p>${voteSummary(pendingShare)}${list(Object.entries(pendingShare.wishes).map(([id, entry]) => `${entityName(id)} · ${wishLabel(entry.status)}`))}<div class="actions">${btn('合并到两人对比', 'accept-share', '', { primary: true })}${btn('取消', 'cancel-share')}</div>`,
    );
  } catch {
    pendingShare = null;
    openModal(
      '无法读取分享链接',
      h`<p>链接可能不完整，或来自此站点不支持的版本。可请对方重新复制，或发送文字摘要。</p>${btn('返回心愿清单', 'cancel-share')}`,
    );
  }
}
function clearShare() {
  closeModal();
  pendingShare = null;
  lastShare = '';
  if (route.params.has('share')) {
    const url = new URL(location.href);
    url.hash = path('wishlist', route.id).slice(1);
    history.replaceState(null, '', url);
    route = parseRoute();
    draw(false);
  }
}
function exportBackup() {
  const data = JSON.stringify(state, null, 2);
  try {
    const url = URL.createObjectURL(
      new Blob([data], { type: 'application/json' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'Yunnan_Escape_2027_Backup.json';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    openModal(
      '备份已准备',
      h`<p>若浏览器未保存下载，请手动复制下面的备份文本。</p>${fieldText('备份文本', data)}${btn('选中全部', 'select-text')}`,
    );
  } catch {
    openModal(
      '复制备份文本',
      h`${fieldText('备份文本', data)}${btn('选中全部', 'select-text')}`,
    );
  }
}
let approvedBackup;
function previewBackup(value) {
  if (value.length > 300000) {
    notify('文件太大，请使用本站导出的 JSON 备份。');
    return;
  }
  const result = core.validateBackup(value, catalog);
  if (!result.ok) {
    notify(`无法导入：${result.errors[0]}`);
    return;
  }
  approvedBackup = result.state;
  openModal(
    '预览备份',
    h`<p>${approvedBackup.days} 天 · ${Object.keys(approvedBackup.wishes).length} 条心愿 · ${Object.keys(approvedBackup.checklist).length} 条准备记录</p><p>恢复此备份会替换本机记录。若要保留本机记录，可以先导出。</p><div class="actions">${btn('确认恢复', 'restore-backup', '', { primary: true })}${btn('取消', 'modal-close')}</div>`,
  );
}
function handleClick(event) {
  const element = event.target.closest('[data-action]');
  if (!element) return;
  const { action, value, group } = element.dataset;
  switch (action) {
    case 'wish': {
      if (!get(value)) break;
      const existing = state.wishes[value];
      changeState((data) => {
        data.wishes[value] = {
          ...existing,
          status:
            existing?.status && existing.status !== 'unset'
              ? existing.status
              : 'consider',
          note: existing?.note || '',
          done: Boolean(existing?.done),
        };
      });
      notify('已留在你的旅行心愿里');
      break;
    }
    case 'item-done':
      changeState((data) => {
        const entry = data.wishes[value] || { status: 'unset', note: '' };
        data.wishes[value] = { ...entry, done: !entry.done };
      });
      break;
    case 'wish-remove':
      changeState((data) => {
        delete data.wishes[value];
      });
      break;
    case 'day-done':
      changeState((data) => {
        data.activity[value] = !data.activity[value];
      });
      break;
    case 'preferred':
      changeState((data) => {
        data.planId = value;
      });
      notify('已设为首选方案');
      break;
    case 'scenario':
      budgetScenario = value;
      draw(false);
      break;
    case 'budget-reset':
      changeState((data) => {
        delete data.budget[budgetKey(plan())];
      });
      break;
    case 'preset': {
      const current = model.dimensions.map((item) => item.weight);
      const weightValues = {
        spa: [17, 19, 12, 25, 9, 8, 6, 4],
        nature: [17, 14, 30, 8, 9, 11, 6, 5],
        warm: [20, 18, 12, 8, 10, 23, 5, 4],
      };
      changeState((data) => {
        data.weights = Object.fromEntries(
          model.dimensions.map((item, index) => [
            item.id,
            (weightValues[value] || current)[index],
          ]),
        );
      });
      break;
    }
    case 'photo': {
      const photo = model.photoMap.get(value);
      if (!photo) break;
      const photos = model.photos.filter(
        (item) =>
          item.id !== photo.id &&
          (item.cityId === group ||
            item.kind === group ||
            item.objectId === group),
      );
      gallery = { photos: [photo, ...photos], index: 0 };
      galleryView();
      break;
    }
    case 'photo-step':
      stepPhoto(Number(value));
      break;
    case 'copy':
      copy(value);
      break;
    case 'select-text': {
      const area = document.querySelector('#copy-text');
      area?.focus();
      area?.select();
      break;
    }
    case 'share':
      shareView();
      break;
    case 'summary':
      openModal(
        '我们的旅行心愿清单',
        h`${fieldText('心愿文字摘要', wishlistText())}${btn('复制摘要', 'copy', wishlistText(), { primary: true })}`,
      );
      break;
    case 'paste-share':
      openModal(
        '粘贴分享链接',
        h`${field('对方发送的链接', h`<textarea id="paste-input" maxlength="1800"></textarea>`)}${btn('预览', 'preview-paste', '', { primary: true })}`,
      );
      break;
    case 'preview-paste': {
      const source = document.querySelector('#paste-input').value.trim();
      try {
        const url = new URL(source);
        const query = url.hash.split('?')[1] || '';
        sharePreview(new URLSearchParams(query).get('share'));
      } catch {
        sharePreview('');
      }
      break;
    }
    case 'accept-share':
      if (pendingShare) {
        try {
          state = core.mergeSnapshot(state, pendingShare, {
            mode: 'partner',
            catalog,
          });
          save();
          clearShare();
          draw(false);
          notify('已加入两人选择对比');
        } catch {
          notify('无法导入该快照');
        }
      }
      break;
    case 'cancel-share':
      clearShare();
      break;
    case 'remove-partner':
      changeState((data) => {
        data.partner = null;
      });
      break;
    case 'modal-close':
      if (route.params.has('share')) clearShare();
      else closeModal();
      break;
    case 'print':
      window.print();
      break;
    case 'export':
      exportBackup();
      break;
    case 'import':
      openModal(
        '导入本站的 JSON 备份',
        h`<input type="file" accept=".json,application/json" aria-label="选择备份文件" data-field="import-file">${field('也可粘贴 JSON', h`<textarea id="backup-input" maxlength="300000"></textarea>`)}${btn('预览备份', 'preview-backup', '', { primary: true })}`,
      );
      break;
    case 'preview-backup':
      previewBackup(document.querySelector('#backup-input').value);
      break;
    case 'restore-backup':
      if (approvedBackup) {
        state = approvedBackup;
        approvedBackup = null;
        save();
        closeModal();
        draw(false);
        notify('备份已恢复');
      }
      break;
    case 'clear-wishes':
      openModal(
        '清空本机心愿？',
        h`<p>会清除本设备的收藏、心愿备注和已体验标记。其他旅行记录仍可用。</p><div class="actions">${btn('确认清空心愿', 'confirm-clear-wishes')}${btn('保留心愿', 'modal-close')}</div>`,
      );
      break;
    case 'confirm-clear-wishes':
      closeModal();
      changeState((data) => {
        data.wishes = {};
      });
      notify('已清空本机心愿');
      break;
    case 'reset':
      openModal(
        '清除本机旅行记录？',
        h`<p>这会清除本设备的预算改动、心愿、对方快照及准备状态。可以先导出 JSON 备份。</p><div class="actions">${btn('确认清除', 'confirm-reset')}${btn('保留记录', 'modal-close', '', { primary: true })}</div>`,
      );
      break;
    case 'confirm-reset':
      state = store.reset();
      closeModal();
      draw(false);
      notify('本机旅行记录已重置');
      break;
  }
}
function syncBudget(current) {
  for (const [id, template] of [
    ['budget-metrics', budgetMetrics],
    ['budget-comparison', budgetComparison],
    ['budget-categories', categoryTotals],
  ]) {
    const target = document.getElementById(id);
    if (target) render(target, template(current));
  }
}
function handleInput(event) {
  const element = event.target;
  const {field, item} = element.dataset;
  if (field === 'wish-note' && state.wishes[item]) {
    changeState(data => { data.wishes[item].note = element.value.slice(0,280); },false);
  }
  if (field === 'check-note') {
    changeState(data => {
      data.checklist[item] ||= {done:false,note:''};
      data.checklist[item].note = element.value.slice(0,280);
    },false);
  }
  if (element.dataset.weight !== undefined) {
    const id = element.dataset.weight;
    changeState((data) => {
      data.weights[id] = Number(element.value);
    }, false);
    render(document.querySelector('#rank-list'), rankList());
  }
  if (element.dataset.budget !== undefined) {
    const current = plan();
    const key = budgetKey(current);
    if (
      element.value !== '' &&
      (!element.validity.valid || !Number.isFinite(element.valueAsNumber))
    )
      return;
    changeState((data) => {
      data.budget[key] ||= {};
      data.budget[key].overrides ||= {};
      if (element.value === '')
        delete data.budget[key].overrides[element.dataset.budget];
      else
        data.budget[key].overrides[element.dataset.budget] =
          element.valueAsNumber;
    }, false);
    syncBudget(current);
  }
}
async function handleChange(event) {
  const element = event.target;
  const { field: key, item } = element.dataset;
  const { value, checked } = element;
  if (!key) return;
  const lookup = {
    'food-city': 'city',
    'food-category': 'category',
    'food-level': 'level',
    'food-atmosphere': 'atmosphere',
    'wish-city': 'city',
    'wish-group': 'category',
    'map-day': 'mapDay',
    'map-type': 'mapType',
    'transport-city': 'transportCity',
    'hotel-city': 'hotelCity',
    'hotel-category': 'hotelCategory',
  };
  if (key in lookup) {
    filter[lookup[key]] = value;
    draw(false);
    return;
  }
  switch (key) {
    case 'days':
      changeState((data) => {
        data.days = Number(value);
      });
      if (route.params.has('days'))
        history.replaceState(
          null,
          '',
          path(route.view, route.id, { days: value }),
        );
      break;
    case 'plan':
      location.hash = path(route.view, value);
      break;
    case 'budget-mode':
      changeState((data) => {
        const budget = (data.budget[budgetKey(plan())] ||= {});
        if (value) budget.selectedId = value;
        else delete budget.selectedId;
      });
      break;
    case 'hotel':
      changeState((data) => {
        if (value) data.hotels[item] = value;
        else delete data.hotels[item];
      });
      break;
    case 'meal':
      changeState((data) => {
        if (value) data.meals[item] = value;
        else delete data.meals[item];
      });
      break;
    case 'wish-status':
      changeState((data) => {
        data.wishes[item].status = value;
      });
      break;
    case 'wish-note':
      changeState((data) => {
        data.wishes[item].note = value.slice(0, 280);
      }, false);
      break;
    case 'wish-done':
      filter.wishDone = checked;
      draw(false);
      break;
    case 'vote-rank':
      changeState((data) => {
        const index = Number(item);
        const ranking = [0, 1, 2].map((i) => data.votes.ranking[i] || '');
        const duplicate =
          value && ranking.findIndex((id, i) => i !== index && id === value);
        if (value && duplicate >= 0) ranking[duplicate] = ranking[index];
        ranking[index] = value;
        data.votes.ranking = ranking;
      });
      break;
    case 'vote-hotel':
    case 'vote-restaurant':
    case 'vote-experience':
      changeState((data) => {
        data.votes[key.slice(5)] = value;
      });
      break;
    case 'check-done':
    case 'check-note':
      changeState((data) => {
        data.checklist[item] ||= { done: false, note: '' };
        if (key === 'check-done') data.checklist[item].done = checked;
        else data.checklist[item].note = value.slice(0, 280);
      }, false);
      break;
    case 'import-file': {
      const file = element.files?.[0];
      if (!file) break;
      if (file.size > 300000) {
        notify('备份文件超过大小限制');
        break;
      }
      try {
        previewBackup(await file.text());
      } catch {
        notify('无法读取备份，请粘贴 JSON 文本');
      }
      break;
    }
  }
}
function readPage(initial = false) {
  const previous = route?.view;
  route = parseRoute();
  if (route.view !== previous)
    Object.assign(filter, {
      city: '',
      category: '',
      level: '',
      atmosphere: '',
      mapDay: '',
      mapType: '',
      transportCity: '',
      hotelCity: '',
      hotelCategory: '',
    });
  const days = Number(route.params.get('days'));
  if ([7, 8, 9].includes(days))
    changeState((data) => {
      data.days = days;
    }, false);
  draw(!initial || route.params.has('day'));
  const share = route.params.get('share');
  if (share && share !== lastShare) {
    lastShare = share;
    sharePreview(share);
  } else if (!share) {
    lastShare = '';
  }
}
function stepPhoto(delta) {
  if (!gallery || gallery.photos.length < 2) return;
  gallery.index =
    (gallery.index + delta + gallery.photos.length) % gallery.photos.length;
  galleryView();
}
let touchStart;
function assetFailure(event) {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || image.dataset.failed) return;
  image.dataset.failed = 'true';
  image.alt = `图片暂未载入：${image.alt}`;
  image
    .closest('picture')
    ?.querySelectorAll('source')
    .forEach((source) => source.remove());
  const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750"><rect width="1200" height="750" fill="#d9e2d7"/><path fill="#bac9bf" d="M0 600 280 320l178 182 230-325 512 389v184H0Z"/><path fill="#8daba1" d="M0 619q280-88 600 0t600 0v131H0Z"/></svg>`;
  image.src = `data:image/svg+xml,${encodeURIComponent(placeholder)}`;
}
async function readData(file) {
  const embedded =
    globalThis.YUNNAN_DATA?.[`${file}.json`] ?? globalThis.YUNNAN_DATA?.[file];
  if (embedded) return embedded;
  const response = await fetch(new URL(`./data/${file}.json`, rootUrl));
  if (!response.ok) throw new Error(`${file}.json ${response.status}`);
  return response.json();
}
function records(value, key) {
  return Array.isArray(value) ? value : asList(value?.[key]);
}
function indexed(entries) {
  return new Map(entries.map((item) => [item.id, item]));
}
async function init() {
  const [
    destinationsRaw,
    transport,
    itineraryRaw,
    hotelData,
    foodData,
    attractionData,
    imageData,
  ] = await Promise.all(files.map(readData));
  const destinations = records(destinationsRaw, 'destinations');
  const defaultScores = new Map(
    destinations.map((item) => [item.id, item.overallScoreDefault || 0]),
  );
  const plans = records(itineraryRaw, 'plans').sort(
    (a, b) => (defaultScores.get(b.id) || 0) - (defaultScores.get(a.id) || 0),
  );
  if (plans.length !== 3) throw new Error('三套行程数据未完整载入');
  const hotels = records(hotelData, 'hotels');
  const restaurants = records(foodData, 'restaurants');
  const attractions = records(attractionData, 'attractions');
  const photos = records(imageData, 'images');
  const planMap = indexed(plans);
  const hotelMap = indexed(hotels);
  const restaurantMap = indexed(restaurants);
  const hotelEntries = hotels.map((item) => ({ ...item, group: '酒店' }));
  const restaurantEntries = restaurants.map((item) => ({
    ...item,
    group: '餐厅',
  }));
  const attractionEntries = attractions.map((item) => ({
    ...item,
    group: String(item.category).includes('温泉') ? '体验' : '景点',
  }));
  const planEntries = plans.map((p) => ({
    id: p.id,
    name: `昆明＋${city(p.id)} · ${p.name}`,
    cityId: p.id,
    group: '方案',
  }));
  const allDays = plans.flatMap((p) => [...p.days, p.extraDay].filter(Boolean));
  const activities = allDays.flatMap((day) =>
    asList(day.activities)
      .filter(
        (item) => !['rest', '自由休息', '自由休息时间'].includes(item.type),
      )
      .map((item) => ({
        ...item,
        name: item.title,
        cityId: day.cityId,
        group: '体验',
      })),
  );
  const entities = indexed([
    ...planEntries,
    ...hotelEntries,
    ...restaurantEntries,
    ...attractionEntries,
    ...activities,
  ]);
  const updated =
    [
      transport.verifiedAt,
      ...hotels.map((item) => item.checkedAt),
      ...restaurants.map((item) => item.checkedAt),
    ]
      .filter(Boolean)
      .sort()
      .pop() || '2026-11-27';
  model = {
    destinations,
    dimensions: destinationsRaw.dimensions,
    transport,
    itineraryRaw,
    plans,
    hotels,
    restaurants,
    attractions,
    photos,
    planMap,
    hotelMap,
    restaurantMap,
    photoMap: indexed(photos),
    entities,
    updated,
  };
  const keys = plans
    .flatMap((current) => [
      ...current.lodging.map((stay) => `${current.id}:${stay.id}`),
      ...[...current.days, current.extraDay]
        .filter(Boolean)
        .flatMap((day) =>
          ['breakfast', 'lunch', 'dinner'].map(
            (meal) => `${current.id}:${day.id}:${meal}`,
          ),
        ),
      ...[7, 8, 9].flatMap((days) =>
        scenarios.map(([scenario]) => `${current.id}:${days}:${scenario}`),
      ),
      ...modeChoices(current).map((entry) => entry.id),
    ])
    .map((id) => ({ id }));
  catalog = {
    plans: planEntries,
    hotels: hotelEntries,
    restaurants: restaurantEntries,
    attractions: attractionEntries,
    experiences: [...activities, ...attractionEntries],
    activities,
    days: allDays,
    checklist: checklist.map(([id]) => ({ id })),
    others: [...entities.values(), ...keys],
  };
  store = core.createStore(undefined, catalog);
  state = store.getState();
  if (!store.isPersistent())
    notify('当前浏览器无法持久保存，可使用 JSON 备份。');
  readPage(true);
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', (event) => {
    void handleChange(event);
  });
  document.addEventListener('error', assetFailure, true);
  document.addEventListener(
    'toggle',
    (event) => {
      const target = event.target;
      if (!target.classList?.contains('day') || !target.id) return;
      if (target.open) expanded.add(target.id);
      else expanded.delete(target.id);
    },
    true,
  );
  window.addEventListener('hashchange', () => {
    closeModal();
    readPage();
  });
  overlay.addEventListener('cancel', (event) => {
    event.preventDefault();
    if (route.params.has('share')) clearShare();
    else closeModal();
  });
  overlay.addEventListener('keydown', (event) => {
    if (gallery && (event.key === 'ArrowRight' || event.key === 'ArrowLeft'))
      stepPhoto(event.key === 'ArrowRight' ? 1 : -1);
    if (event.key === 'Escape' && overlay.classList.contains('fallback-open'))
      closeModal();
  });
  overlay.addEventListener(
    'touchstart',
    (event) => {
      touchStart = event.touches[0]?.clientX;
    },
    { passive: true },
  );
  overlay.addEventListener(
    'touchend',
    (event) => {
      const distance = event.changedTouches[0]?.clientX - touchStart;
      if (Math.abs(distance) > 48) stepPhoto(distance > 0 ? -1 : 1);
    },
    { passive: true },
  );
}
init().catch((error) => {
  main.setAttribute('aria-busy', 'false');
  console.error('Yunnan Escape content failed to open', error);
  render(
    main,
    h`${head('Yunnan Escape 2027', '旅行资料暂时无法载入', '2027 年 1 月 16 日出发 · 揭阳潮汕 → 昆明 · 双人旅行')}${section('可以重试', '如果网络较弱，请稍后刷新。')} `,
  );
});
