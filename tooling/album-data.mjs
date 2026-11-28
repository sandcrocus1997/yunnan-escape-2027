import fs from 'node:fs';
import path from 'node:path';
import { createGuangxi } from './guangxi-data.mjs';

const tiers = ['value', 'balanced', 'premium'];
const keys = ['交通', '住处', '吃饭', '体验', '行前预留'];
const groups = [
  ['outbound', 'return', 'intercity', 'local', 'rental', 'baggage'],
  [],
  ['food'],
  ['tickets', 'experience'],
  ['other', 'emergency'],
];
const internal =
  /LOW.MEDIUM|\bnull\b|待核实|无法复核|待补充|当前抓取|high-speed rail|direct-air-if-available|\bair\b|置信度|已核实/i;
const cityNames = {
  kunming: '昆明',
  dali: '大理',
  tengchong: '腾冲',
  xishuangbanna: '西双版纳',
};
const accommodation = {
  kunming: '昆明市中心',
  dali: '洱海一侧',
  tengchong: '温泉度假区',
  xishuangbanna: '景洪度假区',
};
const comfort = {
  kunming: '接驳方便，先睡个好觉。',
  dali: '留一晚给湖山景观。',
  tengchong: '把一个下午留给温泉。',
  xishuangbanna: '在景洪留一个晒太阳的下午。',
};
const spending = {
  dali: {
    value: '两城先选好接驳的房间。白天走洱海和古城，把预算留给一顿白族菜。',
    balanced: '大理把湖景房连住几晚，昆明选市区。累了就回房看湖，想出门再去吃饭。',
    premium: '把升级留给湖山景观、房间面积和更从容的接送，留一整个午后在酒店。',
  },
  tengchong: {
    value: '选舒适的基础房，挑一天去泡温泉。进老城时顺路吃饭。',
    balanced: '把预算留给带汤池的房型和方便的接驳，泡完汤可以直接休息。',
    premium: '选有独立泡池的房型，留更多时间在酒店。体验预算还可以用在另外预约的按摩和出游。',
  },
  xishuangbanna: {
    value: '住在好打车的景洪，逛完公园顺路吃傣味，把钱留给雨林那天。',
    balanced: '选有泳池的度假酒店连住，空一个下午晒太阳，再选一顿傣味晚餐。',
    premium: '把升级留给园林、宽敞房型和泳池。住在植物园一带时，把景洪市区的活动集中安排。',
  },
};
const defaultTravel = {
  air: '揭阳飞昆明，落地后乘车到住处。',
  rail: '乘动车，再坐一小段车到住处。',
  return: '从住处前往车站或机场，给换乘留些时间。',
  other: '步行或短程乘车，走累了就休息。',
};

function phrase(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const result = value
    .split(/(?<=[。；;])/u)
    .filter((part) => !internal.test(part))
    .join('')
    .trim();
  return (
    result
      .replace(/；/g, '，')
      .replace(/不追[^，。]*[，。]?/g, '')
      .trim() || fallback
  );
}

function budget(plan, days, stays, places) {
  return Object.fromEntries(
    tiers.map((tier) => {
      const breakdown = keys.map((label) => ({ label, low: 0, high: 0 }));
      for (const row of plan.budgets[tier]) {
        if (row.stayId || (row.id === 'rental' && !row.amount)) continue;
        const group = groups.findIndex((items) => items.includes(row.id));
        const index = group < 0 ? 4 : group;
        const factor = row.perDay ? days.length : 1;
        breakdown[index].low +=
          factor * (row.dailyLow ?? row.low ?? row.amount ?? 0);
        breakdown[index].high +=
          factor * (row.dailyHigh ?? row.high ?? row.amount ?? 0);
      }
      const hotels = stays.map(({ city, cityId, ids }) => {
        const hotel = ids.map((id) => places.get(id)).find((item) => item.tier === tier);
        const nights = days.filter((day) => day.cityId === cityId && day.stayId).length;
        return { id: hotel.id, city, nights, low: hotel.price[0] * nights, high: hotel.price[1] * nights };
      });
      for (const hotel of hotels) {
        breakdown[1].low += hotel.low;
        breakdown[1].high += hotel.high;
      }
      const low = breakdown.reduce((sum, row) => sum + row.low, 0);
      const high = breakdown.reduce((sum, row) => sum + row.high, 0);
      return [tier, { low, high, breakdown, hotels }];
    }),
  );
}

function dayVariants(plan) {
  const extended = [...plan.days];
  extended.splice(
    extended.findIndex((day) => day.id === plan.insertBeforeDayId),
    0,
    plan.extraDay,
  );
  return {
    7: plan.days.filter((day) => day.id !== plan.removeDayId),
    8: plan.days,
    9: extended,
  };
}

export function createAlbum(root) {
  const read = (name, fallback) => {
    const file = path.join(root, 'data', `${name}.json`);
    return fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, 'utf8'))
      : fallback;
  };
  const original = read('itineraries');
  const editorial = read('album', {});
  const existing = read('images', []);
  const media = read('album-media', []);
  const placeMedia = read('album-place-media', []);
  const upgradeMedia = [
    read('album-upgrade-media', {}),
    read('album-west-upgrade-media', {}),
    read('album-south-upgrade-media', {}),
  ];
  const photoAssignments = Object.assign(
    {},
    ...upgradeMedia.map((item) => item.assignments),
  );
  const newPhotos = Array.isArray(media)
    ? media
    : [
        ...(media.covers || []),
        ...(media.days || []),
        ...(media.hotelMedia || []),
        ...(media.restaurantMedia || []),
      ];
  const candidatePhotos = [
    ...existing,
    ...newPhotos,
    ...(Array.isArray(placeMedia) ? placeMedia : Object.values(placeMedia)),
    ...upgradeMedia.flatMap((item) => item.photos || []),
  ];
  const publicPhotos = new Map();
  const photos = new Map(
    candidatePhotos
      .filter(
        (photo) =>
          photo?.id && photo.src && fs.existsSync(path.join(root, photo.src)),
      )
      .map((photo) => [photo.id, photo]),
  );
  const publishedPhoto = (photo) => {
    if (!photo?.id || !photo.sourceUrl || !photo.license || !photo.author)
      return undefined;
    const publicPhoto = {
      id: photo.id,
      src: photo.src,
      jpeg: photo.jpeg || photo.src,
      alt: phrase(photo.alt, photo.title),
      title: photo.title,
      width: photo.width || 1600,
      height: photo.height || 1067,
      author: photo.author,
      sourceUrl: photo.sourceUrl,
      license: photo.license,
      licenseUrl: photo.licenseUrl,
      season: photo.season,
    };
    publicPhotos.set(photo.id, publicPhoto);
    return publicPhoto.id;
  };
  const photoFrom = (value) =>
    typeof value === 'object' && value ? value : photos.get(value);
  const heroId = publishedPhoto(photoFrom(media.hero) || photos.get('hero'));
  const coverFor = (id) =>
    photos.get(`cover-${id}`) ||
    newPhotos.find((photo) => photo.cityId === id && photo.kind === 'cover') ||
    photos.get(
      {
        dali: 'dali-erhai',
        tengchong: 'tengchong-rehai',
        xishuangbanna: 'xishuangbanna-tropical',
      }[id],
    );
  const restaurantResearch = new Map(read('restaurants', []).map((place) => [place.id, place]));
  const selection = [
    ...read('album-hotels', []).map((place) => ({ ...place, type: 'hotel' })),
    ...[...read('album-food-west', []), ...read('album-food-south', [])].map((place) => ({ ...place, type: 'food' })),
  ];
  const displayPlaces = new Map();
  for (const place of selection) {
    const { id, type, cityId, name, area, address, price } = place;
    const bookingUrl = type === 'hotel'
      ? place.ctripUrl || place.bookingUrl
      : place.reviewUrl || place.bookingUrl;
    const assignment = photoAssignments[id];
    const assignedId = typeof assignment === 'string' ? assignment : assignment?.photoId;
    const photo = photos.get(assignedId || place.photoId) ||
      [...candidatePhotos].reverse().find((item) => item.objectId === id);
    const photoId = publishedPhoto(photo);
    if (!photoId) throw new Error(`Missing attributed album photo for ${id}`);
    if (displayPlaces.has(id)) throw new Error(`Duplicate album place ${id}`);
    const captionInfo = [assignment?.caption, photo.caption, photo.photoRole].join(' ');
    const caption = /菜式参考|菜品参考|菜品示例|dish-reference|signature-dish/.test(captionInfo)
      ? '菜品参考'
      : /氛围参考|atmosphere-reference/.test(captionInfo) ? '氛围参考' : '';
    const opened = place.opened && /^\d{4}$/.test(place.opened)
      ? `${place.opened}年开业`
      : place.opened;
    displayPlaces.set(id, {
      id, type, cityId, name, area, address, price, bookingUrl, photoId, caption,
      hook: phrase(place.hook),
      ...(type === 'hotel' ? {
        tier: place.tier, opened, room: place.room?.split(/[；;]/u)[0],
        rating: place.rating?.split(/[（(]/u)[0].trim(),
        reviewNote: phrase(place.reviewNote),
      } : {
        tag: place.tag,
      }),
    });
  }
  const byStage = (cityId, type) =>
    [...displayPlaces.values()].filter((place) => place.cityId === cityId && place.type === type).map((place) => place.id);
  for (const cityId of Object.keys(cityNames)) {
    const hotels = byStage(cityId, 'hotel').map((id) => displayPlaces.get(id));
    const food = byStage(cityId, 'food').map((id) => displayPlaces.get(id));
    if (hotels.length < 3 || hotels.length > (cityId === 'kunming' ? 3 : 4) || tiers.some((tier) => !hotels.some((hotel) => hotel.tier === tier)))
      throw new Error(`Incomplete hotel tiers for ${cityId}`);
    if (food.length < 5 || food.length > 6 || !food.some((place) => place.tag === '氛围约会'))
      throw new Error(`Incomplete restaurant list for ${cityId}`);
  }
  const plans = original.plans.map((plan) => {
    const copy =
      editorial.plans?.[plan.id] ||
      editorial.editorialPlans?.find((item) => item.id === plan.id) ||
      {};
    const coverId = publishedPhoto(coverFor(plan.id));
    const curatedDays = Array.isArray(copy.days)
      ? Object.fromEntries(copy.days.map((day) => [day.itineraryDayId, day]))
      : copy.days || {};
    const variants = dayVariants(plan);
    const days = [...plan.days, plan.extraDay].map((day, idx) => {
      const entry = curatedDays[day.id] || {};
      let candidate =
        (Array.isArray(media.days) ? media.days : []).find((photo) =>
          photo.dayIds?.includes(day.id),
        ) ||
        (Array.isArray(media.days) ? media.days : []).find(
          (photo) =>
            photo.imageAliases?.includes(day.imageId) ||
            photo.imageAliases?.includes(entry.imageKey),
        );
      if (!candidate) candidate = photoFrom(entry.imageKey || entry.imageId);
      if (!candidate || candidate.id === 'xishuangbanna-tropical')
        candidate =
          day.cityId === 'kunming'
            ? photos.get('kunming-city')
            : coverFor(plan.id);
      const stay = !day.stayId
        ? '今晚回家'
        : !entry.stay || entry.stay.startsWith('hotel-')
          ? accommodation[day.cityId]
          : entry.stay;
      const foodId = displayPlaces.has(entry.food) || entry.food?.startsWith('food-')
        ? entry.food
        : entry.foodId;
      const listedMeal = displayPlaces.get(foodId);
      const food =
        listedMeal?.name || restaurantResearch.get(foodId)?.dish?.split(/[、，]/)[0] ||
        (foodId ? '' : entry.food) ||
        '在住处附近吃点热的';
      const tripMode =
        idx === 0
          ? 'air'
          : !day.stayId
            ? 'return'
            : /动车/.test(day.transport)
              ? 'rail'
              : 'other';
      return {
        id: day.id,
        city: cityNames[day.cityId],
        title: entry.title || day.title,
        photoId: publishedPhoto(candidate),
        morning: phrase(
          entry.morning,
          idx === 0
            ? '从揭阳出发，慢慢抵达昆明。'
            : '早饭后，给今天选一件最想做的事。',
        ),
        afternoon: phrase(entry.afternoon, '想出门就走一段，想休息就回住处。'),
        evening: phrase(entry.evening, '吃顿暖饭，晚上早点休息。'),
        stay,
        food,
        ...(listedMeal ? { foodId: listedMeal.id } : {}),
        travel: phrase(
          entry.travel || entry.transport,
          defaultTravel[tripMode],
        ),
        minutes: day.minutes,
        rain: phrase(
          entry.rain || entry.weather || day.rain,
          '喝点热的，把午后留在室内。',
        ),
      };
    });
    const stages = ['kunming', plan.id];
    const stays = stages.map((cityId) => ({
      cityId, city: cityNames[cityId],
      area: cityId === 'kunming' ? '旅程的第一站' : accommodation[cityId],
      comfort: comfort[cityId], ids: byStage(cityId, 'hotel'),
    }));
    return {
      id: plan.id,
      city: cityNames[plan.id],
      title: copy.title || plan.name,
      intro: phrase(copy.intro || copy.dek, plan.summary),
      mood: phrase(copy.mood, plan.theme),
      tags: (copy.tags || []).slice(0, 3),
      highlights: (
        copy.highlights ||
        copy.coverHighlights ||
        plan.highlights
      ).slice(0, 3),
      spending: spending[plan.id],
      coverId,
      days,
      itineraries: Object.fromEntries(
        Object.entries(variants).map(([count, variant]) => [
          count,
          variant.map((day) => day.id),
        ]),
      ),
      budgets: Object.fromEntries(
        Object.entries(variants).map(([count, variant]) => [
          count,
          budget(plan, variant, stays, displayPlaces),
        ]),
      ),
      stays,
      dining: stages.map((cityId) => ({
        cityId,
        city: cityNames[cityId],
        ids: byStage(cityId, 'food'),
      })),
    };
  });
  return {
    version: '2.2.0',
    heroId,
    plans,
    places: [...displayPlaces.values()],
    photos: [...publicPhotos.values()],
    guangxi: createGuangxi(root),
  };
}
