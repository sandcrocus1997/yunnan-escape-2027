import fs from 'node:fs';
import path from 'node:path';

const tiers = ['value', 'balanced', 'premium'];
const cities = {
  liuzhou: { name: '柳州', area: '柳江两岸', lede: '先把电补好，再去吃第一碗粉。' },
  yangshuo: { name: '阳朔', area: '遇龙河与漓江', lede: '留在山水之间。冷雨天回房间喝杯热茶。' },
  hezhou: { name: '贺州', area: '温泉与山林', lede: '最后几晚留给热水和山林。住市区的话，可另买温泉日票。' },
  nanning: { name: '南宁', area: '邕城慢住', lede: '连住一处，慢慢走青秀山，找小店吃一顿饭。' },
};

const roomCosts = {
  value: { meals: [145, 240], experiences: [230, 620], reserve: [300, 550] },
  balanced: { meals: [245, 400], experiences: [520, 1180], reserve: [550, 900] },
  premium: { meals: [400, 700], experiences: [950, 2400], reserve: [850, 1400] },
};

const climate = {
  hezhou: '阳朔与贺州一月都可能湿冷。带一件挡风外套，天阴就留在酒店泡汤或喝茶。',
  yangshuo: '桂北一月常有湿冷和低云，清晨可在个位数气温附近。房间先核对制热，竹筏和日出依当天安排。',
  nanning: '南宁一月的历史平均气温约 13°C，晴天午后暖一些。寒潮来时也会湿冷，走青秀山前再看当天预报。',
};
const editorial = {
  hezhou: {
    title: '看完山水，泡汤再回家',
    tags: ['顺路向东', '黄姚古镇', '温泉收尾'],
    highlights: ['柳州两晚', '阳朔山水', '贺州温泉与古镇'],
    spending: {
      value: '在柳州和贺州市区住好停车的客房，把体验预算留给老街晚饭和一次温泉日票。',
      balanced: '阳朔住进山水里。到了贺州，挑有温泉池的住处，时间留足了再泡。',
      premium: '把房费加在住得久的山水房和贺州温泉房，留一整晚在酒店吃饭休息。',
    },
  },
  yangshuo: {
    title: '阳朔山水，推窗就看见',
    tags: ['漓江峰林', '酒店度假', '更短的跨城路'],
    highlights: ['遇龙河田园散步', '兴坪山水', '泡热水喝下午茶'],
    spending: {
      value: '挑便于停车的现代客房，白天走河岸，找一顿有分量的桂北菜。',
      balanced: '把一部分预算放在看得见山水的房间和一趟竹筏，冷雨天也有地方坐。',
      premium: '挑更安静的山水度假酒店，留整天给热浴、茶歇和窗外的峰林。',
    },
  },
  nanning: {
    title: '一座暖城，慢慢吃几天',
    tags: ['暖冬花园', '邕城烟火', '只换一次酒店'],
    highlights: ['青秀山散步', '老友粉与东南亚风味', '有一整天留在酒店'],
    spending: {
      value: '住在公共充电和吃饭都方便的商圈，预算留给老友粉、柠檬鸭和夜市。',
      balanced: '南宁五晚不搬行李，把住宿预算换成更安静的房间，再约一顿东南亚菜。',
      premium: '挑安静的高楼层房型，留一天享受酒店设施，再在附近慢慢吃顿晚饭。',
    },
  },
};

function read(root, file) {
  return JSON.parse(fs.readFileSync(path.join(root, 'data', file + '.json'), 'utf8'));
}

function budget(route, days, stays, places) {
  return Object.fromEntries(tiers.map((tier) => {
    const hotels = stays.map((stage) => {
      const hotel = stage.ids.map((id) => places.get(id)).find((place) => place.tier === tier);
      const nights = days.filter((day) => day.stay && day.cityId === stage.cityId).length;
      return { id: hotel.id, city: stage.city, nights, low: nights * hotel.price[0], high: nights * hotel.price[1] };
    });
    const mileage = route.costs.km;
    const electricity = [
      Math.floor(mileage[0] * 0.16 * 1.08 * 0.85 / 10) * 10,
      Math.ceil(mileage[1] * 0.23 * 1.12 * 1.75 / 10) * 10,
    ];
    const { meals, experiences, reserve } = roomCosts[tier];
    const amounts = [
      ['高速过路费', ...route.costs.tolls],
      ['全程电费', ...electricity],
      ['住处', hotels.reduce((sum, item) => sum + item.low, 0), hotels.reduce((sum, item) => sum + item.high, 0)],
      ['吃饭', meals[0] * days.length, meals[1] * days.length],
      ['门票与体验', ...experiences],
      ['行前预留', ...reserve],
    ];
    const breakdown = amounts.map(([label, low, high]) => ({ label, low, high }));
    return [tier, {
      low: breakdown.reduce((sum, item) => sum + item.low, 0),
      high: breakdown.reduce((sum, item) => sum + item.high, 0),
      breakdown, hotels,
    }];
  }));
}

const photoRoles = /dish|菜品/i;
const dishPhotos = {
  'food-guangxi-liuzhou-jubao': 'gx-liuzhou-luosifen',
  'food-guangxi-yangshuo-dashifu-beerfish': 'gx-yangshuo-beer-fish',
  'food-nanning-shuji-qixing': 'gx-nanning-laoyoufen',
};
const landmarkPhotos = {
  'guangxi-yangshuo-lijiang': 'gx-yangshuo-li-river',
  'guangxi-yangshuo-yulong': 'gx-yangshuo-river',
};

export function createGuangxi(root) {
  const routes = read(root, 'guangxi-routes');
  const media = read(root, 'guangxi-media');
  const sources = Array.isArray(media) ? media : media.photos;
  const photos = new Map(sources.filter((photo) => Object.hasOwn(cities, photo.cityId)).map((photo) => {
    const { id, src, jpeg, author, sourceUrl, license, licenseUrl } = photo;
    if (!id || !author || !sourceUrl || !license || !licenseUrl ||
      ![src, jpeg].every((file) => file?.startsWith('assets/images/guangxi/') && fs.existsSync(path.join(root, file)))) {
      throw new Error('Guangxi photo lacks an attributed local file: ' + id);
    }
    return [id, photo];
  }));
  const cityMedia = (cityId) => [...photos.values()].filter(
    (photo) => photo.cityId === cityId && photo.photoRole !== 'property-exact' && !photoRoles.test(photo.photoRole || ''),
  );
  for (const cityId of Object.keys(cities)) {
    if (!cityMedia(cityId).length) throw new Error('No place photos for ' + cityId);
  }
  const hotels = [
    ...read(root, 'guangxi-hotels').filter(({ cityId }) => cityId === 'liuzhou' || cityId === 'yangshuo'),
    ...read(root, 'guangxi-hezhou-hotels'),
    ...read(root, 'guangxi-nanning-hotels'),
  ].map((item) => ({ ...item, type: 'hotel' }));
  const food = ['guangxi-food-north', 'guangxi-hezhou-food', 'guangxi-nanning-food']
    .flatMap((file) => read(root, file)).map((item) => ({ ...item, type: 'food' }));
  const cityPlaces = (list, cityId) => list.filter((item) => item.cityId === cityId);
  for (const cityId of Object.keys(cities)) {
    const lodging = cityPlaces(hotels, cityId);
    const meals = cityPlaces(food, cityId);
    if (lodging.length < 3 || lodging.length > 4 || tiers.some((tier) => !lodging.some((place) => place.tier === tier)))
      throw new Error('Incomplete hotel tiers for ' + cityId);
    const mealBounds = cityId === 'hezhou' ? [4, 5] : [5, 6];
    if (meals.length < mealBounds[0] || meals.length > mealBounds[1] || !['必吃正餐', '小吃甜品', '氛围约会'].every((tag) => meals.some((place) => place.tag === tag)))
      throw new Error('Incomplete dining selection for ' + cityId);
  }
  const offsets = new Map();
  const placePhotos = (place) => {
    const specific = photos.get(place.photoId || dishPhotos[place.id]) ||
      [...photos.values()].find((photo) => photo.placeIds?.includes(place.id));
    if (specific) return specific;
    const scenery = cityMedia(place.cityId);
    const next = offsets.get(place.cityId) || 0;
    offsets.set(place.cityId, next + 1);
    return scenery[next % scenery.length];
  };
  const places = new Map([...hotels, ...food].map((place) => {
    const photo = placePhotos(place);
    const isHotel = place.type === 'hotel';
    const bookingUrl = isHotel ? place.ctripUrl : place.reviewUrl || place.sourceUrl;
    const display = {
      id: place.id, type: place.type, cityId: place.cityId,
      name: place.name, area: place.area, address: place.address, hook: place.hook,
      price: place.price, photoId: photo.id, bookingUrl,
      caption: photoRoles.test(photo.photoRole || '') ? '菜品参考' :
        photo.photoRole === 'property-exact' && photo.placeIds?.includes(place.id) ? '' : '氛围参考',
      ...(isHotel ? {
        tier: place.tier, opened: place.opened, room: place.room,
        rating: place.rating.split(/[（(]/u)[0].trim(),
        parking: place.parking, charging: place.charging, heating: place.heating,
        reviewNote: place.reviewNote || '',
      } : { tag: place.tag }),
    };
    return [display.id, display];
  }));
  if (places.size !== hotels.length + food.length) throw new Error('Duplicate Guangxi place IDs');

  const plans = routes.map((route) => {
    const coreCity = route.cities.at(-1);
    const story = editorial[coreCity];
    const photoOffsets = new Map();
    function showDay(day) {
      const scenery = cityMedia(day.cityId);
      const next = photoOffsets.get(day.cityId) || 0;
      photoOffsets.set(day.cityId, next + 1);
      if (!scenery.length) throw new Error('Unknown travel city for ' + day.id);
      const lodging = cityPlaces(hotels, day.cityId).find((place) => place.tier === 'balanced');
      const chargeStops = Array.isArray(day.chargeStops) ? day.chargeStops.map(({ name, detail }) => ({ name, detail })) : [];
      const stopped = day.stay ? (typeof day.stay === 'string' ? day.stay : cities[day.cityId].name) : '今晚回到汕头';
      return {
        id: day.id, cityId: day.cityId, city: cities[day.cityId].name,
        title: day.title, morning: day.morning, afternoon: day.afternoon, evening: day.evening,
        stay: stopped, overnight: Boolean(day.stay), food: day.food, travel: day.travel, rain: day.rain,
        ...(day.foodId && places.has(day.foodId) ? { foodId: day.foodId } : {}),
        photoId: photos.get(day.photoId || '')?.id || photos.get(landmarkPhotos[day.photoId])?.id ||
          scenery[next % scenery.length].id,
        ev: day.ev || (day.stay ? lodging.parking + '。' + lodging.charging : '返程前先确认同向快充状态。'),
        chargeStops,
      };
    }
    const dayList = route.days.map(showDay);
    const extra = showDay(route.extraDay);
    const variants = {
      7: route.days.filter((day) => day.id !== route.removeDayId),
      8: route.days,
      9: route.days.flatMap((day) => day.id === route.insertBeforeDayId ? [route.extraDay, day] : [day]),
    };
    if (route.alternateDay) {
      variants['9-yangshuo'] = route.days.flatMap(
        (day) => day.id === route.insertAlternateBeforeDayId ? [route.alternateDay, day] : [day],
      );
      dayList.push(showDay(route.alternateDay));
    }
    const stays = route.cities.map((cityId) => ({
      cityId, city: cities[cityId].name, area: cities[cityId].area, comfort: cities[cityId].lede,
      ids: cityPlaces(hotels, cityId).map((place) => place.id),
    }));
    const dining = route.cities.map((cityId) => ({
      cityId, city: cities[cityId].name, ids: cityPlaces(food, cityId).map((place) => place.id),
    }));
    const coverId = photos.get(route.coverId)?.id ||
      cityMedia(coreCity).find((photo) => /cover/.test(photo.photoRole || ''))?.id ||
      cityMedia(coreCity)[0].id;
    return {
      id: route.id, city: cities[coreCity].name,
      routeLabel: route.cities.map((id) => id === 'hezhou' ? '贺州温泉' : cities[id].name).join(' ＋ '),
      shortLabel: coreCity === 'hezhou' ? '阳朔＋贺州' : cities[coreCity].name,
      title: story.title, intro: route.intro, mood: route.mood, spending: story.spending,
      tags: story.tags, highlights: story.highlights, coverId,
      shortDrive: route.shortDrive,
      driveLegs: route.driveLegs,
      climate: route.climate || climate[coreCity],
      driveBudgetNote: `自家纯电车往返及市内共约 ${route.costs.km.join('–')} 公里。电费按百公里 16–23 度、电价每度 ¥0.85–¥1.75 并加补能损耗估算。房价、停车和通行费以出行时为准。`,
      days: [...dayList, extra], stays, dining,
      itineraries: Object.fromEntries(Object.entries(variants).map(([days, list]) => [days, list.map((day) => day.id)])),
      budgets: Object.fromEntries(Object.entries(variants).map(([days, list]) => [days, budget(route, list, stays, places)])),
    };
  });
  return { heroId: 'gx-cover-yangshuo-karst', plans, places: [...places.values()], photos: [...photos.values()] };
}
