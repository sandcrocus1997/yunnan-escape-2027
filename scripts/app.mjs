import { h, render, link, navIcon } from './view.mjs';
import { tripDates } from './core.mjs';
import { guangxiPlanId, loadAlbumState, saveAlbumState } from './album-state.mjs';

const main = document.querySelector('#main');
const overlay = document.querySelector('#overlay');
const notice = document.querySelector('#notice');
const state = loadAlbumState();
const tiers = [
  ['value', '高性价比'],
  ['balanced', '均衡推荐'],
  ['premium', '品质升级'],
];
const filters = ['全部', '必吃正餐', '小吃甜品', '氛围约会'];
const views = new Set([
  'home',
  'itinerary',
  'stay-food',
  'summary',
  'notes',
  'print',
]);
const olderRoutes = new Map(
  Object.entries({
    plans: 'home',
    plan: 'itinerary',
    hotels: 'stay-food',
    food: 'stay-food',
    wishlist: 'summary',
    budget: 'summary',
    sources: 'notes',
    transport: 'notes',
    checklist: 'notes',
    map: 'notes',
  }),
);
const icons = {
  home: 'home',
  itinerary: 'itinerary',
  'stay-food': 'plans',
  summary: 'wishlist',
};
const segmentColors = ['#42564a', '#82917c', '#b8936e', '#d4bfa1', '#e3d9c6', '#ece5d8'];
const cities = { dali: '大理', tengchong: '腾冲', xishuangbanna: '版纳' };
const regionCopy = {
  yunnan: {
    label: '云南 · 飞去慢游',
    travel: '揭阳飞昆明，省内再乘车',
    feel: '湖光、私汤或雨林。把长途驾驶的时间留给休息。',
    lede: '想和你去云南。看水、吃饭，午后不用赶路。',
  },
  guangxi: {
    label: '广西 · 纯电自驾',
    travel: '从汕头开自家电车，往返都留足补能时间',
    feel: '柳州住两晚，再去阳朔看山、贺州泡汤，或在南宁慢慢吃。',
    lede: '从汕头出发，在柳州吃碗热粉，再慢慢开。',
  },
};
const publicUrl = document.querySelector('meta[property="og:url"]').content;
const assets = globalThis.YUNNAN_IMAGES || {};
let groups, planIndex, places, photos, route;
let foodFilter = '全部';
let noticeTimer;
let lastFocus;

const yuan = (amount) => `¥${Math.round(amount).toLocaleString('zh-CN')}`;
const priceRange = (low, high) =>
  low === high ? yuan(low) : `${yuan(low)}–${yuan(high)}`;
const dayWord = (iso) =>
  `${Number(iso.slice(5, 7))} 月 ${Number(iso.slice(8, 10))} 日`;
const midpoint = (row) => (row.low + row.high) / 2;
const planFor = (id) => planIndex.get(id) || planIndex.get(guangxiPlanId(id));
const isDrive = () => state.region === 'guangxi';
const selectedPlan = (region) => planFor(region === 'guangxi' ? state.guangxiPlan : state.plan);
const currentPlan = () => selectedPlan(state.region);
const currentGroup = () => groups[state.region];
const routeName = (plan) => plan.routeLabel || `昆明 ＋ ${plan.city}`;
const edition = (plan, count = state.days) =>
  count === 9 && state.guangxiExtraNight === 'yangshuo' && plan.itineraries['9-yangshuo']
    ? '9-yangshuo' : count;
const currentBudget = (plan) => plan.budgets[edition(plan)][state.tier];
const tierLabel = (tier) => tiers.find(([id]) => id === tier)?.[1];
const findDays = (plan, count = state.days) =>
  plan.itineraries[edition(plan, count)].map((id) => plan.days.find((day) => day.id === id));

function picture(id, className, priority = false, print = false) {
  const photo = photos.get(id);
  if (!photo) return '';
  const jpeg = assets[photo.jpeg] || `./${photo.jpeg}`;
  const webp = assets[photo.src] || `./${photo.src}`;
  return h`<picture class="${className}">${!print && photo.src.endsWith('.webp') ? h`<source type="image/webp" srcset="${webp}">` : ''}<img src="${jpeg}" data-photo="${photo.id}" alt="${photo.alt}" width="${photo.width}" height="${photo.height}" loading="${priority ? 'eager' : 'lazy'}" fetchpriority="${priority ? 'high' : 'auto'}"></picture>`;
}

function button(label, attributes, classes = 'button') {
  return h`<button type="button" class="${classes}" ${attributes}>${label}</button>`;
}

function favorite(id, name) {
  const active = state.favorites.has(id);
  return button(
    h`<span aria-hidden="true">${active ? '♥' : '♡'}</span> <span>${active ? '已心动' : '心动'}</span>`,
    h`data-favorite="${id}" aria-label="${name} · 心动" aria-pressed="${active}"`,
    'favorite',
  );
}

function heading(title, kicker = '') {
  return h`<div class="section-heading">${kicker ? h`<p class="kicker">${kicker}</p>` : ''}<h2>${title}</h2></div>`;
}

function planSwitch() {
  const active = currentPlan();
  return h`<div class="plan-switch" role="group" aria-label="查看哪条路线">${currentGroup().plans.map((plan) => button(plan.shortLabel || cities[plan.id], h`data-choice-plan="${plan.id}" aria-pressed="${active.id === plan.id}"`))}</div>`;
}

function pageHead(title, caption = '', choice = true) {
  return h`<div class="page-head wrap"><div><p class="kicker">${caption}</p><h1 id="page-title">${title}</h1></div>${choice ? planSwitch() : ''}</div>`;
}

function daysChoice() {
  const extraChoice = state.days === 9 && currentPlan().itineraries['9-yangshuo'];
  return h`<details class="day-details flexible-days"><summary>想多留一天，或早一点回家？</summary><div class="flexible-inner"><p>默认八天，把时间留给沿途想停下的地方。</p><div class="filter-tabs" role="group" aria-label="旅行天数">${[7, 8, 9].map((days) => button(`${days} 天 ${days - 1} 晚`, h`data-days="${days}" aria-pressed="${state.days === days}"`))}</div>${extraChoice ? h`<div class="filter-tabs extra-night" role="group" aria-label="广西主推路线加住地点">${[['hezhou', '贺州多一晚'], ['yangshuo', '阳朔多一晚']].map(([id, label]) => button(label, h`data-extra-night="${id}" aria-pressed="${state.guangxiExtraNight === id}"`))}</div>` : ''}</div></details>`;
}

function cover() {
  const remaining = Math.ceil(
    (Date.parse('2027-01-16T00:00:00+08:00') - Date.now()) / 86400000,
  );
  return h`<section class="hero" aria-labelledby="cover-title">
    ${picture(currentGroup().heroId, 'hero-image', true)}
    <div class="hero-content wrap"><p class="hero-kicker">Winter Escape 2027 · ${isDrive() ? '广西' : '云南'}</p>
      <h1 class="hero-title" id="cover-title"><span>山野、烟火</span><span>与慢时光</span></h1>
      <p class="hero-copy">${regionCopy[state.region].lede}</p>
      <p class="hero-date"><span>1 月 16 日出发</span><span>${state.days} 天 ${state.days - 1} 晚</span>${remaining > 0 ? h`<span>还有 ${remaining} 天</span>` : h`<span>两个人</span>`}</p>
      <div class="hero-actions"><a href="#/itinerary" class="button button-primary">翻开我们的行程</a><a href="#/home?section=routes" class="button button-quiet">先看看三条路线</a></div>
    </div>
  </section>`;
}

function routeCard(plan) {
  const budget = plan.budgets[edition(plan)].balanced;
  const tags = plan.tags.length ? plan.tags : plan.highlights;
  return h`<article class="plan-card">
    <a class="plan-card-link" href="#/itinerary" data-choice-plan="${plan.id}" aria-label="查看${routeName(plan)}的行程">${picture(plan.coverId, 'plan-image')}</a>
    <div class="plan-body">${plan === currentGroup().plans[0] ? h`<span class="recommendation">我的首选推荐</span>` : ''}<h3><a href="#/itinerary" data-choice-plan="${plan.id}">${plan.title}</a></h3><p class="plan-route">${routeName(plan)}</p>
      ${plan.shortDrive ? h`<p class="plan-drive" data-short-drive>${plan.shortDrive}</p>` : ''}
      <p class="tags">${tags.join(' · ')}</p>
      ${plan.tags.length ? h`<p class="plan-highlights">${plan.highlights.join(' · ')}</p>` : ''}
      <div class="plan-card-bottom"><p class="plan-price"><small>两人 · 均衡舒适</small><br><strong>${priceRange(budget.low, budget.high)}</strong></p>${favorite(plan.id, plan.city)}</div>
    </div>
  </article>`;
}

function home() {
  return h`${cover()}<section class="wrap section" id="routes">${heading('这一趟，想怎么过？', isDrive() ? '从柳州开始的三个冬日' : '云南的三个冬日')}
    <div class="plans-grid">${currentGroup().plans.map(routeCard)}</div>
    ${daysChoice()}
  </section>`;
}

function dayCard(day, date, index, driveHotel) {
  const photo = photos.get(day.photoId);
  return h`<article class="day-card" id="day-${day.id}">
    <figure>${picture(day.photoId, 'day-media', index === 0)}${photo ? h`<figcaption class="image-caption">${photo.title}</figcaption>` : ''}</figure>
    <div class="day-body"><p class="day-meta"><span>Day ${String(index + 1).padStart(2, '0')}</span><span>${dayWord(date.date)} · ${date.weekday}</span><span>${day.city}</span></p>
      <h2 class="day-title">${day.title}</h2>
      <dl class="day-slots">${[
        ['上午', day.morning],
        ['下午', day.afternoon],
        ['晚上', day.evening],
      ].map(
        ([label, value]) => h`<div><dt>${label}</dt><dd>${value}</dd></div>`,
      )}</dl>
      <div class="day-footer"><p><span>住</span> ${day.stay}</p><p><span>吃</span> ${day.foodId ? h`<a href="#/stay-food?food=${day.foodId}">${day.food}</a>` : day.food}</p></div>
      ${day.ev ? driveNote(day, driveHotel) : ''}
      <details class="day-details"><summary>怎么走 · 天气变化时</summary><div><p><strong>路上</strong> ${day.travel}${day.minutes && !day.ev ? h` <span class="travel-time">约 ${day.minutes} 分钟</span>` : ''}</p><p><strong>天气一变</strong> ${day.rain}</p></div></details>
    </div>
  </article>`;
}

function driveNote(day, hotel) {
  return h`<aside class="drive-note" data-ev-note>
    <p><strong>停车与补能</strong> ${day.ev}</p>
    ${day.chargeStops.length || hotel ? h`<details class="day-details"><summary>${day.chargeStops.length ? '沿途快充与休息点' : '今晚在哪儿停车补电'}</summary>
      <ul>${day.chargeStops.map((stop) => h`<li>${link(`https://www.amap.com/search?query=${encodeURIComponent(stop.name)}`, stop.name, 'text-link')}<p>${stop.detail}</p></li>`)}</ul>
      ${hotel ? h`<p><a href="#/stay-food?hotel=${hotel.id}" class="text-link">${hotel.name}</a><br>${hotel.parking}。 ${hotel.charging}。</p>` : ''}
    </details>` : ''}
  </aside>`;
}

function driveLegs(plan) {
  return h`<section class="drive-legs" data-drive-legs aria-label="广西境内跨城车程">
    <p><strong>${plan.shortDrive}</strong></p>
    <ul>${plan.driveLegs.map(({ from, to, distanceKm, minutes, time, note }) => h`<li>
      <p><strong>${from} → ${to}</strong><span>${time || `约 ${minutes / 60} 小时`}</span></p>
      <p class="muted">${Array.isArray(distanceKm) ? distanceKm.join('–') : distanceKm} 公里${note ? ` · ${note}` : ''}</p>
    </li>`)}</ul>
    <p class="muted">出发先充足电，车机预计到店还剩 20% 以上，就直达住处再补电。</p>
  </section>`;
}

function itinerary() {
  const plan = currentPlan();
  const dates = tripDates(state.days).dates;
  const driveHotels = isDrive() ? Object.fromEntries(currentBudget(plan).hotels.map(
    (hotel, index) => [plan.stays[index].cityId, places.get(hotel.id)],
  )) : {};
  return h`${pageHead('一天只留几件事', `${routeName(plan)} · ${state.days} 天 ${state.days - 1} 晚`)}
    ${isDrive() ? h`<div class="wrap drive-brief">
      ${driveLegs(plan)}
      ${plan.climate ? h`<p class="lede">${plan.climate}</p>` : ''}
      <details class="day-details"><summary>汕头往返怎么补电</summary>
        <p>去程与返程另算充电、用餐和休息。按标称续航的七至七五折先估冬季高速续航，到了下一站仍留至少 20% 电量。出门前看车机和「e路畅通」，按行车方向选站。</p>
        <p>比如标称 500 公里，按七五折估，从 80% 开到 20% 约能走 225 公里。遇到冷雨、逆风或桩位紧张就提早停。</p>
      </details>
    </div>` : ''}
    <section class="timeline wrap" aria-label="每日慢行程">${findDays(plan).map((day, index) => dayCard(day, dates[index], index, day.overnight ? driveHotels[day.cityId] : undefined))}</section>
    <div class="section wrap itinerary-tail"><a class="button button-primary" href="#/stay-food">看看住哪、吃什么</a>${daysChoice()}</div>`;
}

function placeCard(place, recommended = false) {
  const photo = photos.get(place.photoId);
  const [low, high] = place.price || [];
  const point = `${place.name} ${place.address}`;
  const isHotel = place.type === 'hotel';
  const destination = (isHotel ? route.hotel : route.food) === place.id;
  const mapUrl = `https://www.amap.com/search?query=${encodeURIComponent(point)}`;
  const description = isHotel ? h`<p class="place-room"><span>推荐房型</span> ${place.room}</p>` : '';
  return h`<article class="place-card" data-city-id="${place.cityId}" id="place-${place.id}" tabindex="-1"
    ${isHotel ? h`data-hotel-id="${place.id}" data-hotel-tier="${place.tier}"` : h`data-food-id="${place.id}"`}
    ${recommended ? h`data-hotel-recommended="true"` : ''} ${destination ? h`data-place-target="true"` : ''}>
    <figure>${picture(place.photoId, 'place-image')}${place.caption ? h`<figcaption class="image-caption">${place.caption} · ${photo.title}</figcaption>` : ''}</figure>
    <div class="place-body">
      ${recommended ? h`<span class="recommendation">当前预算推荐</span>` : ''}
      <p class="kicker">${[isHotel ? tierLabel(place.tier) : place.tag, place.area].filter(Boolean).join(' · ')}</p>
      <h3>${place.name}</h3>${description}
      <p class="place-hook">${place.hook}</p>
      ${isHotel ? h`<p class="place-facts">${[place.opened, place.rating].filter(Boolean).join(' · ')}</p>` : ''}
      ${isHotel && place.parking ? h`<dl class="stay-drive-facts"><div><dt>停车</dt><dd>${place.parking}</dd></div><div><dt>补能</dt><dd>${place.charging}</dd></div><div><dt>冬夜</dt><dd>${place.heating}</dd></div></dl>` : ''}
      ${low != null ? h`<p class="place-price">${priceRange(low, high)} <small>${isHotel ? '1 月每晚估算' : '两人参考'}</small></p>` : ''}
      <div class="place-actions">${favorite(place.id, place.name)}</div>
      <div class="place-actions place-links">${link(mapUrl, '高德导航', 'text-link')}${link(place.bookingUrl, isHotel ? '携程实拍与评价' : '实拍与评价', 'text-link')}</div>
      <details class="day-details place-location" ${destination ? h`open` : ''}>
        <summary>${isHotel ? '位置与入住提示' : '餐厅地址'}</summary>
        <p>${place.address}</p>${place.reviewNote ? h`<p>${place.reviewNote}</p>` : ''}
        <div class="place-actions">${button('复制地址', h`data-copy-address="${place.id}"`, 'text-link')}</div>
      </details>
    </div>
  </article>`;
}

function stayFood() {
  const plan = currentPlan();
  const picks = currentBudget(plan).hotels;
  return h`${pageHead('住下来，也吃得好', routeName(plan))}
    <section class="section wrap"><div class="section-heading hotel-heading"><h2>想住哪里</h2><a href="#/stay-food?section=food" class="text-link">先看看吃什么</a></div>
      <div class="filter-tabs hotel-tiers" role="group" aria-label="住宿预算档位">${tiers.map(([id, label]) => button(label, h`data-tier="${id}" aria-pressed="${state.tier === id}"`))}</div>
      ${plan.stays.map((stage, index) => {
        const pick = picks[index];
        const ordered = [pick.id, ...stage.ids.filter((id) => id !== pick.id)];
        return h`<div class="place-stage"><h3>${stage.city} · ${stage.area}</h3><p class="lede">连住 ${pick.nights} 晚，${stage.comfort}</p>
          <div class="stays-grid hotel-grid">${ordered.map((id) => placeCard(places.get(id), id === pick.id))}</div></div>`;
      })}
    </section>
    <section class="section wrap food-section" id="food">${heading('想吃这几口')}
      <div class="filter-tabs" aria-label="按口味看餐厅">${filters.map((filter) => button(filter, h`data-food-filter="${filter}" aria-pressed="${foodFilter === filter}"`))}</div>
      ${plan.dining.map((stage) => {
        const items = stage.ids
          .map((id) => places.get(id))
          .filter((place) => foodFilter === '全部' || place.tag === foodFilter);
        return items.length
          ? h`<div class="place-stage"><h3>${stage.city}</h3><div class="stays-grid">${items.map((place) => placeCard(place))}</div></div>`
          : '';
      })}
      ${plan.dining.some((stage) => stage.ids.some((id) => foodFilter === '全部' || places.get(id).tag === foodFilter)) ? '' : h`<p class="lede">这个口味留到路上慢慢挑。</p>`}
    </section>
    <div class="wrap section"><a class="button button-primary" href="#/summary">看看我的选择和预算</a></div>`;
}

function hotelPair(active) {
  const lodging = active.breakdown.find((row) => row.label === '住处');
  return h`<section class="hotel-pair" id="hotel-pair" aria-labelledby="hotel-pair-title">
    <h3 id="hotel-pair-title">这几晚住哪里</h3>
    <ul>${active.hotels.map((pick) => {
      const hotel = places.get(pick.id);
      return h`<li data-nights="${pick.nights}">
        <p class="kicker">${pick.city} · ${pick.nights} 晚</p>
        <a href="#/stay-food?hotel=${pick.id}" data-hotel-link="${pick.id}" class="text-link">${hotel.name}</a>
        <p class="muted">${hotel.room}</p>
        <strong>${priceRange(pick.low, pick.high)}</strong>
      </li>`;
    })}</ul>
    <p class="hotel-pair-total">住宿合计 <strong>${priceRange(lodging.low, lodging.high)}</strong></p>
  </section>`;
}

function budgetView(plan) {
  const budget = plan.budgets[edition(plan)];
  const active = budget[state.tier];
  const total = midpoint(active);
  const values = active.breakdown.map((row) => ({
    ...row,
    amount: Math.round(midpoint(row)),
    percent: (midpoint(row) / total) * 100,
  }));
  const diff = (tier) =>
    Math.round(midpoint(budget[tier]) - midpoint(budget.balanced));
  const delta = (tier) =>
    tier === 'balanced'
      ? '推荐的花法'
      : `比均衡${diff(tier) < 0 ? '少' : '多'}约 ${yuan(Math.abs(diff(tier)))}`;
  return h`<section class="wrap section budget-section" id="budget">${heading('两个人的花费', `${state.days} 天 ${state.days - 1} 晚`)}
    <div class="budget-tiers" role="group" aria-label="选择预算档位">${tiers.map(([id, label]) => h`<button type="button" class="tier-card" data-tier="${id}" aria-pressed="${state.tier === id}"><span>${label}</span><strong>${priceRange(budget[id].low, budget[id].high)}</strong><small>${delta(id)}</small></button>`)}</div>
    ${hotelPair(active)}
    <div class="budget-composition" id="budget-metrics"><div class="budget-heading"><h3>花在哪里</h3><p>${plan.spending[state.tier]}</p></div>
      <div class="budget-bar" aria-hidden="true">${values.map((row, index) => h`<span style="--share:${row.percent}%;--color:${segmentColors[index]}"></span>`)}</div>
      <ul class="budget-breakdown">${values.map((row, index) => h`<li class="budget-line"><span><i style="--color:${segmentColors[index]}" aria-hidden="true"></i>${row.label}</span><strong>${yuan(row.amount)}</strong><small>${Math.round(row.percent)}%</small></li>`)}</ul>
      <p class="muted budget-caption">${plan.driveBudgetNote || '各项按价格区间的中间值估算。房价与机票以预订时为准，体验额留给另行付费的活动。'}</p>
    </div>${daysChoice()}
  </section>`;
}

function selections() {
  const planFavorites = [...planIndex.values()].filter((plan) =>
    state.favorites.has(plan.id),
  );
  const favoritePlaces = [...places.values()].filter((place) =>
    state.favorites.has(place.id),
  );
  return [
    [
      '路线',
      planFavorites.map((plan) => ({
        id: plan.id,
        name: routeName(plan).replaceAll(' ', ''),
      })),
    ],
    ['想住', favoritePlaces.filter((place) => place.type === 'hotel')],
    ['想吃', favoritePlaces.filter((place) => place.type === 'food')],
  ];
}

function selectionList() {
  const sections = selections().filter(([, entries]) => entries.length);
  return h`<div class="selection-list">${sections.length ? sections.map(([label, entries]) => h`<section><h3>${label}</h3><ul>${entries.map((entry) => h`<li><span>${entry.name}</span>${favorite(entry.id, entry.name)}</li>`)}</ul></section>`) : h`<p class="lede">沿途遇到喜欢的，就点一颗心。它们会在这里等你。</p><a class="text-link" href="#/stay-food">去看看住处和风味</a>`}</div>`;
}

function summary() {
  const plan = currentPlan();
  return h`${pageHead('这趟旅行，我们这样选', routeName(plan))}${budgetView(plan)}${regionComparison()}
    <section class="wrap section selections" id="my-choices">${heading('我的心动清单')}
      <div id="selections">${selectionList()}</div>
      ${button('复制微信回复', h`data-copy-reply`, 'button button-primary')}
    </section>`;
}

function regionComparison() {
  const { dates } = tripDates(state.days);
  return h`<section class="wrap region-comparison" id="region-comparison" aria-labelledby="region-comparison-title">
    <h2 id="region-comparison-title">飞去慢游，还是一路开过去？</h2>
    <div class="region-compare-grid">${Object.entries(regionCopy).map(([id, copy]) => {
      const plan = selectedPlan(id);
      const budget = currentBudget(plan);
      const active = state.region === id;
      return h`<article>
        <h3>${copy.label}</h3>
        <p>${copy.travel}。 ${copy.feel}</p>
        <p class="comparison-amount"><span>${routeName(plan)}</span><strong>${priceRange(budget.low, budget.high)}</strong></p>
        ${active ? h`<span class="comparison-current">现在在看</span>` : button('切到这边看看', h`data-region-choice="${id}" aria-label="切到${copy.label}"`, 'text-link')}
      </article>`;
    })}</div>
    <p class="muted budget-caption">${dayWord(dates[0].date)}至 ${dayWord(dates.at(-1).date)} · ${state.days} 天 ${state.days - 1} 晚 · ${tierLabel(state.tier)} · 两人估算</p>
  </section>`;
}

function noteLink(path, label) {
  return link(new URL(path, publicUrl).href, label, 'text-link');
}

function notes() {
  return h`${pageHead('行前备忘与资料来源', '出发前翻一眼', false)}
    <section class="section wrap notes-grid"><div>${heading('该提前看什么')}
      ${isDrive()
        ? h`<ul class="reminder-list"><li><strong>电车</strong> · 出发前检查胎压、充电口、车机导航和支付方式。微信打开「e路畅通」查汕头往返快充，保存同向备选。</li><li><strong>短途</strong> · 广西境内转场先在出发地充足电，确认预计到店至少还有两成。冷雨、排队或累了就按当天情况调整。</li><li><strong>住处</strong> · 提前问免费停车、充电车位、冬夜制热和温泉票是否随房含。</li><li><strong>天气</strong> · 出发前再看寒潮、山路与水上项目。竹筏和水上公交按当天的航运安排。</li></ul>
          <div class="place-actions">${link('https://www.mot.gov.cn/zhuanti/2024chunyun/chunyungonglue/202401/t20240130_4000801.html', '高速充电查询说明', 'text-link')}</div>`
        : h`<ul class="reminder-list"><li><strong>机票</strong> · 先查 1 月 16 日揭阳飞昆明，再看所选路线的返程。分开买的车票和机票之间留足时间。</li><li><strong>动车</strong> · 1 月 18 日跨城可从 1 月 4 日留意放票，按车站当天时间为准。</li><li><strong>住处</strong> · 下单前确认房型景观、取暖，温泉房也问一声泡池是不是独用。</li><li><strong>出门前</strong> · 查一次风雨和景区安排。给湖边带防风衣，给版纳带防晒。</li></ul>
          <div class="place-actions">${link('https://www.12306.cn/', '铁路 12306', 'text-link')}${link('https://www.ceair.com/', '东方航空', 'text-link')}${link('https://www.csair.com/cn/', '南方航空', 'text-link')}</div>`}</div>
      <div>${heading('带在手机里')}
      <p>离线版可以随时翻看。也可以把图片存下来发给对方。</p><div class="download-list">${noteLink('deliverables/Yunnan_Escape_2027_Offline.html', '单文件离线画册')}${noteLink(`deliverables/${isDrive() ? 'Guangxi' : 'Yunnan'}_Escape_2027_Print.pdf`, 'A4 旅行手册')}${currentGroup().plans.map((plan, index) => noteLink(`deliverables/share-cards/plan-${index + 1}-${plan.id}.png`, `${plan.city}分享图`))}</div></div>
    </section>
    <section class="section wrap">${heading('照片和资料')}
      <details class="day-details"><summary>旅行资料</summary><p>路线和房价会随日期变化。${isDrive() ? '补能、气候与路费都以出发前可查信息为准。' : '行程调研记录最后核对于 2026 年 11 月 27 日。'}</p><div class="download-list">${link('https://github.com/sandcrocus1997/yunnan-escape-2027/tree/main/research', '查看调研记录', 'text-link')}${isDrive() ? link('https://github.com/sandcrocus1997/yunnan-escape-2027/blob/main/research/guangxi-short-drives.md', '广西路线与充电来源', 'text-link') : link('https://lyfw.mct.gov.cn/site/special/province?pkey=yunnan&type=1', '云南旅行服务', 'text-link')}</div></details>
      <details class="day-details"><summary>这本画册里的照片</summary><p>照片均在本地缩放、压缩或裁切。卡片标注的氛围与菜品参考用于了解片区与风味，房型实拍可从酒店详情查看。</p><ul class="photo-sources">${currentGroup().photos.map((photo) => h`<li><strong>${photo.title}</strong> · ${photo.author}${photo.season ? ` · ${photo.season}` : ''} · ${link(photo.sourceUrl, '照片出处', 'text-link')} ${link(photo.licenseUrl, photo.license, 'text-link')}</li>`)}</ul></details>
    </section>`;
}

function printView() {
  const dates = tripDates(8).dates;
  return h`${pageHead(isDrive() ? '广西纯电旅行手册' : '云南冬日旅行手册', '1 月 16 日至 23 日 · 两个人', false)}${currentGroup().plans.map(
    (plan) => h`<section class="section wrap print-chapter">
    ${heading(plan.title, routeName(plan))}
    <figure class="print-cover">${picture(plan.coverId, 'plan-image', true, true)}<figcaption>${photos.get(plan.coverId)?.title} · ${photos.get(plan.coverId)?.author} · ${link(photos.get(plan.coverId)?.sourceUrl, '照片出处')} ${link(photos.get(plan.coverId)?.licenseUrl, photos.get(plan.coverId)?.license)}</figcaption></figure>
    <p>${plan.intro} · 两人均衡预算 ${priceRange(plan.budgets[8].balanced.low, plan.budgets[8].balanced.high)}</p>
    <ol class="print-days">${findDays(plan, 8).map((day, index) => h`<li><strong>${dayWord(dates[index].date)} · ${day.title}</strong> ${day.morning} ${day.afternoon} ${day.evening} ${day.stay}${day.ev ? h` · ${day.ev} ${day.chargeStops.map((stop) => stop.name).join('、')}` : ''}</li>`)}</ol>
  </section>`,
  )}`;
}

function activeRoute() {
  const [pathname, query = ''] = location.hash.slice(1).split('?');
  const [, name, id] = pathname.split('/');
  const params = new URLSearchParams(query);
  const view = views.has(name) ? name : olderRoutes.get(name) || 'home';
  return {
    view,
    name,
    planId: id || params.get('plan'),
    region: params.get('region'),
    section: name === 'plans' ? 'routes' : params.get('section'),
    day: params.get('day'),
    hotel: view === 'stay-food' ? params.get('hotel') : null,
    food: view === 'stay-food' ? params.get('food') : null,
  };
}

function draw({ move = false, focus = '' } = {}) {
  const templates = {
    home,
    itinerary,
    'stay-food': stayFood,
    summary,
    notes,
    print: printView,
  };
  render(main, templates[route.view]());
  main.dataset.view = route.view;
  main.dataset.activePlan = currentPlan().id;
  main.dataset.activeRegion = state.region;
  main.dataset.activeTier = state.tier;
  main.setAttribute('aria-busy', 'false');
  document.querySelectorAll('[data-nav]').forEach((element) => {
    if (element.dataset.nav === route.view)
      element.setAttribute('aria-current', 'page');
    else element.removeAttribute('aria-current');
  });
  document.querySelectorAll('.region-switch [data-region-choice]').forEach((element) => {
    element.setAttribute('aria-pressed', String(element.dataset.regionChoice === state.region));
  });
  if (move) {
    const place = route.hotel || route.food;
    let anchorId = ['routes', 'food'].includes(route.section) ? route.section : '';
    if (route.day) anchorId = `day-${route.day}`;
    if (place) anchorId = `place-${place}`;
    const anchor = anchorId && document.getElementById(anchorId);
    if (anchor) anchor.scrollIntoView();
    else window.scrollTo(0, 0);
    (place && anchor ? anchor : main).focus({ preventScroll: true });
  }
  if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
}

function readRoute(move) {
  if (overlay.open) closeOverlay();
  route = activeRoute();
  const placeCity = places.get(route.hotel || route.food)?.cityId;
  const explicitPlan = planFor(route.planId);
  if (isRegion(route.region)) state.region = route.region;
  if (explicitPlan) choosePlan(explicitPlan);
  if (placeCity && !currentPlan().stays.some((stage) => stage.cityId === placeCity)) {
    const matching = [...planIndex.values()].find((plan) => plan.stays.some((stage) => stage.cityId === placeCity));
    if (matching) choosePlan(matching);
  }
  if (explicitPlan || isRegion(route.region) || placeCity) {
    saveAlbumState(state);
  }
  if (route.planId || olderRoutes.has(route.name)) {
    const query = new URLSearchParams();
    if (route.section) query.set('section', route.section);
    if (route.day) query.set('day', route.day);
    if (route.hotel) query.set('hotel', route.hotel);
    if (route.food) query.set('food', route.food);
    if (isRegion(route.region)) query.set('region', route.region);
    try {
      history.replaceState(
        null,
        '',
        `#/${route.view}${query.toString() ? `?${query}` : ''}`,
      );
    } catch {
      /* Legacy shortcuts still open in constrained WebViews. */
    }
  }
  foodFilter = '全部';
  draw({ move });
}

const isRegion = (id) => id === 'yunnan' || id === 'guangxi';

function choosePlan(plan) {
  state.region = plan.region;
  if (plan.region === 'guangxi') state.guangxiPlan = plan.id;
  else state.plan = plan.id;
}

function showNotice(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => {
    notice.hidden = true;
  }, 2400);
}

function reply() {
  const [routes, stays, meals] = selections().map(([, items]) =>
    items.map((item) => item.name),
  );
  const budgetName = {
    value: '高性价比版',
    balanced: '均衡舒适版',
    premium: '品质升级版',
  }[state.tier];
  return [
    `这次我更想选${regionCopy[state.region].label}，走${routeName(currentPlan()).replaceAll(' ', '')}这条路线。`,
    routes.length ? `我也把${routes.join('、')}放进了心动清单，咱们一起看看吧。` : '',
    stays.length ? `想住的地方是${stays.join('、')}。` : '',
    meals.length ? `也想一起去吃${meals.join('、')}。` : '',
    `我们先按 ${state.days} 天 ${state.days - 1} 晚的${budgetName}看看，剩下的慢慢挑。`,
  ]
    .filter(Boolean)
    .join('\n');
}

function closeOverlay() {
  if (overlay.open && typeof overlay.close === 'function') overlay.close();
  else overlay.removeAttribute('open');
  lastFocus?.focus();
}

async function copy(text, success, title) {
  try {
    if (!navigator.clipboard?.writeText)
      throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText(text);
    showNotice(success);
    return;
  } catch {
    /* WeChat can restrict programmatic clipboard access. */
  }
  lastFocus = document.activeElement;
  render(
    overlay,
    h`<h2 id="overlay-title">${title}</h2><p>长按文字，复制后粘贴。</p><textarea id="reply-text" rows="6" aria-label="复制下方文字" readonly>${text}</textarea><div class="place-actions">${button('选中全部', h`data-select-reply`)}${button('关闭', h`data-close-overlay`)}</div>`,
  );
  if (typeof overlay.showModal === 'function') overlay.showModal();
  else overlay.setAttribute('open', '');
  overlay.querySelector('textarea').focus();
  overlay.querySelector('textarea').select();
}

function toggleFavorite(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  saveAlbumState(state);
  if (route.view === 'summary')
    render(document.querySelector('#selections'), selectionList());
  document.querySelectorAll(`[data-favorite="${id}"]`).forEach((element) => {
    const active = state.favorites.has(id);
    element.setAttribute('aria-pressed', String(active));
    element.firstElementChild.textContent = active ? '♥' : '♡';
    element.lastElementChild.textContent = active ? '已心动' : '心动';
  });
  showNotice(state.favorites.has(id) ? '放进心动清单了' : '已从心动清单移出');
}

function onClick(event) {
  const element = event.target.closest('button, a');
  if (!element) return;
  const data = element.dataset;
  if ('skip' in data) {
    event.preventDefault();
    main.focus();
    return;
  }
  if (isRegion(data.regionChoice)) {
    if (state.region === data.regionChoice) return;
    state.region = data.regionChoice;
    saveAlbumState(state);
    history.replaceState(null, '', `#/${route.view}`);
    route = activeRoute();
    foodFilter = '全部';
    const inComparison = Boolean(element.closest('#region-comparison'));
    draw({ move: !inComparison });
    if (inComparison) document.getElementById('region-comparison').scrollIntoView();
    return;
  }
  if (data.choicePlan && planFor(data.choicePlan)) {
    choosePlan(planFor(data.choicePlan));
    saveAlbumState(state);
    if (element.tagName === 'A' && route.view !== 'itinerary') return;
    if (route.hotel || route.food || route.region) {
      history.replaceState(null, '', `#/${route.view}`);
      route = activeRoute();
    }
    foodFilter = '全部';
    draw({ focus: `button[data-choice-plan="${currentPlan().id}"]` });
    return;
  }
  if (data.favorite && (planFor(data.favorite) || places.has(data.favorite)))
    toggleFavorite(data.favorite);
  if (data.tier && tiers.some(([id]) => id === data.tier)) {
    state.tier = data.tier;
    saveAlbumState(state);
    draw({ focus: `[data-tier="${state.tier}"]` });
  }
  if (data.days && [7, 8, 9].includes(Number(data.days))) {
    state.days = Number(data.days);
    saveAlbumState(state);
    draw();
    main.querySelector('.flexible-days').open = true;
    main
      .querySelector(`[data-days="${state.days}"]`)
      .focus({ preventScroll: true });
  }
  if (data.extraNight === 'hezhou' || data.extraNight === 'yangshuo') {
    state.guangxiExtraNight = data.extraNight;
    saveAlbumState(state);
    draw();
    main.querySelector('.flexible-days').open = true;
    main.querySelector(`[data-extra-night="${state.guangxiExtraNight}"]`).focus({ preventScroll: true });
  }
  if (data.foodFilter && filters.includes(data.foodFilter)) {
    foodFilter = data.foodFilter;
    draw({ focus: `[data-food-filter="${foodFilter}"]` });
  }
  if ('copyReply' in data)
    void copy(reply(), '已复制，去微信粘贴吧', '发给他的微信回复');
  if (data.copyAddress && places.get(data.copyAddress)?.address)
    void copy(places.get(data.copyAddress).address, '地址已复制', '复制地址');
  if ('closeOverlay' in data) closeOverlay();
  if ('selectReply' in data) {
    overlay.querySelector('textarea').focus();
    overlay.querySelector('textarea').select();
  }
}

async function init() {
  const embedded = globalThis.YUNNAN_DATA?.['album-public.json'];
  const response = embedded ? null : await fetch('./data/album-public.json');
  if (response && !response.ok) throw new Error('Album download failed');
  const album = embedded || (await response.json());
  groups = {
    yunnan: { ...album, plans: album.plans.map((plan) => ({ ...plan, region: 'yunnan' })) },
    guangxi: { ...album.guangxi, plans: album.guangxi.plans.map((plan) => ({ ...plan, region: 'guangxi' })) },
  };
  const catalog = Object.values(groups);
  planIndex = new Map(catalog.flatMap((group) => group.plans.map((plan) => [plan.id, plan])));
  places = new Map(catalog.flatMap((group) => group.places.map((place) => [place.id, place])));
  photos = new Map(catalog.flatMap((group) => group.photos.map((photo) => [photo.id, photo])));
  document
    .querySelectorAll('.mobile-nav [data-nav]')
    .forEach((element) =>
      render(
        element,
        h`${navIcon(icons[element.dataset.nav])}<span>${element.textContent.trim()}</span>`,
      ),
    );
  readRoute(
    Boolean(
      location.hash &&
      location.hash !== '#/home' &&
      activeRoute().view !== 'print',
    ),
  );
  window.addEventListener('hashchange', () => readRoute(true));
  document.addEventListener('click', onClick);
}

init().catch(() => {
  main.setAttribute('aria-busy', 'false');
  showNotice('这次有点慢，刷新就能再翻开画册。');
});
