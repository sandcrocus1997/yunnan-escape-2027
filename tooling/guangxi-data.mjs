import fs from 'node:fs';
import path from 'node:path';

const tiers = ['value', 'balanced', 'premium'];
const cities = {
  liuzhou: { name: '柳州', area: '柳江两岸', lede: '先把电补好，再去吃第一碗粉。' },
  chongzuo: { name: '崇左', area: '大新田园与边境', lede: '泡杯茶看稻田，开车只留给想去的地方。' },
  yangshuo: { name: '阳朔', area: '遇龙河与漓江', lede: '留在山水之间。冷雨天回房间喝杯热茶。' },
  nanning: { name: '南宁', area: '从城市过一晚', lede: '吃顿有味道的晚饭，第二天再往海边走。' },
  beihai: { name: '北海', area: '银滩与冠头岭', lede: '把看海和吃海鲜留给不同的半天。' },
};

const roomCosts = {
  value: { meals: [145, 240], experiences: [230, 620], reserve: [300, 550] },
  balanced: { meals: [245, 400], experiences: [520, 1180], reserve: [550, 900] },
  premium: { meals: [400, 700], experiences: [950, 2400], reserve: [850, 1400] },
};

const climate = {
  chongzuo: '边境一月通常比桂北温和，寒潮也会突然降温。田园可晒太阳，德天和水边备一件防风外套。',
  yangshuo: '桂北一月常有湿冷和低云，清晨可在个位数气温附近。房间先核对制热，竹筏和日出依当天安排。',
  beihai: '桂南和北海一月常比桂北暖，海风会拉低体感。穿防风外套看日落，冷天把时间留给海景房。',
};
const editorial = {
  chongzuo: {
    title: '边境暖冬，住进田园',
    tags: ['边境河谷', '田园度假', '瀑布'],
    highlights: ['柳江夜食', '明仕田园与德天瀑布', '整日留给酒店'],
    spending: {
      value: '柳州和大新选好停车的房间，把体验预算留给德天和一顿壮家菜。',
      balanced: '在明仕多留几个不用开车的下午，住处选田园片区，吃顿慢晚饭。',
      premium: '把升级留给边境度假酒店和更宽敞的房型，安排一次下午茶或康体体验。',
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
  beihai: {
    title: '从一碗粉，开到北部湾',
    tags: ['三城味道', '暖冬看海', '沿海回程'],
    highlights: ['柳州螺蛳粉与南宁老友粉', '侨港海鲜', '海景房闲一整天'],
    spending: {
      value: '过夜选好停车的城市客房，三城都吃街巷小馆，白天去海边走走。',
      balanced: '南宁住一晚后换到北海度假酒店，留一餐给侨港海鲜和饭后的糖水。',
      premium: '把住宿升级花在北海海景和酒店设施上，给自己留一个下午慢慢看海。',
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
  'guangxi-chongzuo-detian': 'gx-chongzuo-detian-waterfall',
  'guangxi-chongzuo-mingshi': 'gx-cover-chongzuo-mingshi',
  'guangxi-yangshuo-lijiang': 'gx-yangshuo-li-river',
  'guangxi-yangshuo-yulong': 'gx-yangshuo-river',
  'guangxi-beihai-silver-beach': 'gx-cover-beihai-sea',
};

export function createGuangxi(root) {
  const routes = read(root, 'guangxi-routes');
  const media = read(root, 'guangxi-media');
  const sources = Array.isArray(media) ? media : media.photos;
  const photos = new Map(sources.map((photo) => {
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
  const hotels = read(root, 'guangxi-hotels').map((item) => ({ ...item, type: 'hotel' }));
  const food = [...read(root, 'guangxi-food-north'), ...read(root, 'guangxi-food-south')]
    .map((item) => ({ ...item, type: 'food' }));
  const cityPlaces = (list, cityId) => list.filter((item) => item.cityId === cityId);
  for (const cityId of Object.keys(cities)) {
    const lodging = cityPlaces(hotels, cityId);
    const meals = cityPlaces(food, cityId);
    if (lodging.length < 3 || lodging.length > 4 || tiers.some((tier) => !lodging.some((place) => place.tier === tier)))
      throw new Error('Incomplete hotel tiers for ' + cityId);
    if (meals.length < 5 || meals.length > 6 || !['必吃正餐', '小吃甜品', '氛围约会'].every((tag) => meals.some((place) => place.tag === tag)))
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
      routeLabel: route.cities.map((id) => cities[id].name).join(' ＋ '),
      shortLabel: coreCity === 'beihai' ? '南宁与北海' : cities[coreCity].name,
      title: story.title, intro: route.intro, mood: route.mood, spending: story.spending,
      tags: story.tags, highlights: story.highlights, coverId,
      climate: route.climate || climate[coreCity],
      driveBudgetNote: `自家纯电车往返及市内共约 ${route.costs.km.join('–')} 公里。电费按百公里 16–23 度、电价每度 ¥0.85–¥1.75 并加补能损耗估算。房价、停车和通行费以出行时为准。`,
      days: [...dayList, extra], stays, dining,
      itineraries: Object.fromEntries(Object.entries(variants).map(([days, list]) => [days, list.map((day) => day.id)])),
      budgets: Object.fromEntries(Object.entries(variants).map(([days, list]) => [days, budget(route, list, stays, places)])),
    };
  });
  return { heroId: photos.get('gx-hero-guangxi')?.id || plans[0].coverId, plans, places: [...places.values()], photos: [...photos.values()] };
}
