import fs from 'node:fs';
import path from 'node:path';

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
const placeAreas = {
  'hotel-kunming-intercontinental': '滇池度假区',
  'hotel-kunming-crowne-plaza': '南屏街一带',
  'food-kunming-jianxinyuan-baoshan': '宝善街',
  'food-kunming-fuzhaolou-jinjiang': '昆明站一带',
  'food-tengchong-yunli': '腾冲老城',
  'food-xishuangbanna-manfeilong': '景洪',
};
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

function budget(plan, days) {
  return Object.fromEntries(
    tiers.map((tier) => {
      const breakdown = keys.map((label) => ({ label, low: 0, high: 0 }));
      for (const row of plan.budgets[tier]) {
        if (row.id === 'rental' && !row.amount) continue;
        let index = groups.findIndex((group) => group.includes(row.id));
        if (row.stayId) index = 1;
        if (index < 0) index = 4;
        const factor = row.perNight
          ? days.filter((day) => day.stayId === row.stayId).length
          : row.perDay
            ? days.length
            : 1;
        breakdown[index].low +=
          factor *
          (row.nightlyLow ?? row.dailyLow ?? row.low ?? row.amount ?? 0);
        breakdown[index].high +=
          factor *
          (row.nightlyHigh ?? row.dailyHigh ?? row.high ?? row.amount ?? 0);
      }
      const low = breakdown.reduce((sum, row) => sum + row.low, 0);
      const high = breakdown.reduce((sum, row) => sum + row.high, 0);
      return [tier, { low, high, breakdown }];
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

function foodTag(place, copy) {
  if (['必吃正餐', '小吃甜品', '氛围约会'].includes(copy?.tag)) return copy.tag;
  if (/小吃|早餐|饮品|甜品/.test(place.category)) return '小吃甜品';
  if (/情侣|氛围|约会|融合/.test(`${place.category} ${place.dish}`))
    return '氛围约会';
  return '必吃正餐';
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
  const records = {
    ...Object.fromEntries(read('hotels', []).map((place) => [place.id, place])),
    ...Object.fromEntries(
      read('restaurants', []).map((place) => [place.id, place]),
    ),
    ...Object.fromEntries(
      read('album-extras', []).map((place) => [place.id, place]),
    ),
  };
  const displayPlaces = new Map();
  function choosePlaces(list, type) {
    const uniqueImages = new Set();
    return [...new Set(list)].flatMap((id) => {
      const place = records[id];
      const photo =
        photoFrom(place?.albumPhoto) ||
        candidatePhotos.find(
          (item) =>
            item.objectId === id &&
            item.src &&
            fs.existsSync(path.join(root, item.src)),
        );
      if (id === 'food-dali-meizijing' && /乳扇/.test(photo?.title || ''))
        return [];
      if (!place || !photo || uniqueImages.has(photo.src)) return [];
      const photoId = publishedPhoto(photo);
      if (!photoId) return [];
      uniqueImages.add(photo.src);
      const copy = editorial.places?.[id];
      const display = {
        id,
        type,
        photoId,
        cityId: place.cityId,
        name: copy?.title || place.name,
        hook: phrase(
          copy?.hook || (type === 'food' ? place.dish : place.summary),
          comfort[place.cityId],
        ),
        area:
          copy?.area || place.area || placeAreas[id] || cityNames[place.cityId],
        address: place.address,
        price: place.price,
        tag: type === 'food' ? foodTag(place, copy) : '',
        caption:
          place.caption ||
          (['signature-dish', 'dish-reference'].includes(photo.photoRole) ||
          /菜式参考|菜品参考|菜品示例/.test(photo.caption || '')
            ? '菜式参考'
            : ''),
        sourceUrl: place.sourceUrl,
      };
      displayPlaces.set(id, display);
      return [id];
    });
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
      const foodId = entry.food?.startsWith('food-')
        ? entry.food
        : entry.foodId;
      const food =
        records[foodId]?.dish?.split(/[、，]/)[0] ||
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
    const recommended = new Set(copy.hotels || copy.curatedHotelIds || []);
    const shortlist = Object.values(records).filter(
      (place) => place.cityId === 'kunming' || place.cityId === plan.id,
    );
    const ordered = (items, preferred) => [
      ...preferred,
      ...items.filter((item) => !preferred.includes(item)),
    ];
    const hotels = choosePlaces(
      ordered(
        shortlist
          .filter((place) => place.id.startsWith('hotel-'))
          .map((place) => place.id),
        [...recommended],
      ),
      'hotel',
    );
    const dining = choosePlaces(
      ordered(
        shortlist
          .filter((place) => place.id.startsWith('food-'))
          .map((place) => place.id),
        copy.restaurants || copy.curatedFoodIds || [],
      ),
      'food',
    );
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
      budgetNote: phrase(
        copy.budgetNote || copy.budgetTradeoff,
        comfort[plan.id],
      ),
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
          budget(plan, variant),
        ]),
      ),
      stays: ['kunming', plan.id].map((cityId) => ({
        city: cityNames[cityId],
        area: cityId === 'kunming' ? '旅程的第一站' : accommodation[cityId],
        comfort: comfort[cityId],
        ids: hotels.filter((id) => records[id]?.cityId === cityId).slice(0, 2),
      })),
      dining: ['kunming', plan.id].map((cityId) => ({
        city: cityNames[cityId],
        ids: dining.filter((id) => records[id]?.cityId === cityId).slice(0, 6),
      })),
    };
  });
  return {
    version: '2.0.0',
    heroId,
    plans,
    places: [...displayPlaces.values()],
    photos: [...publicPhotos.values()],
  };
}
