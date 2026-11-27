# Yunnan Escape 2027 — album image registry v2

查询/下载日期：2026-11-27。所有新增图片均为真实摄影，来源页为 Wikimedia Commons 文件页；许可、作者和拍摄季节以来源页为准。新增文件保存为 JPEG 兼容回退和 WebP 移动端派生图，使用 `sips`/`sharp-cli` 限制本地长边并压缩。仅将酒店照片绑定到能确认的物业 ID；本轮没有找到可同时核实对象、许可和房型关系的餐厅或其他酒店室内照片，因此不以无关图片填充。

## 三套方案封面

| Manifest ID | 方案 | 对象 | 本地文件 | 原始来源与作者 | 许可 | 拍摄季节 | 备注 |
|---|---|---|---|---|---|---|---|
| cover-dali | dali | 大理洱海 | 复用 `assets/images/dali-erhai.*` | [Erhai Lake Dali 01](https://commons.wikimedia.org/wiki/File:Erhai_Lake_Dali_01.JPG)，Brücke-Osteuropa | Public domain | 2009-11 | 复用既有已登记资产；不代表 2027 年 1 月即时天气 |
| cover-tengchong | tengchong | 腾冲热海 | 复用 `assets/images/tengchong-rehai.*` | [Rehai 23](https://commons.wikimedia.org/wiki/File:Rehai_23.jpg)，STW932 | CC BY-SA 4.0 | 2022-08 | 复用既有已登记资产；热海实景，不代表温泉酒店房间 |
| cover-xishuangbanna | xishuangbanna | 中国科学院西双版纳热带植物园雨林 | `assets/images/album/cover-xishuangbanna-rainforest.*` | [20251225 Tropical rainforest in the Xishuangbanna Tropical Botanical Garden](https://commons.wikimedia.org/wiki/File:20251225_Tropical_rainforest_in_the_Xishuangbanna_Tropical_Botanical_Garden,_Chinese_Academy_of_Sciences.jpg)，Yumeto | CC BY-SA 4.0 | 2025-12 | 新增真实植物园/雨林封面，替换此前不准确的泛化西双版纳航拍图 |

## 日程图清单

`dayIds` 和 `imageAliases` 是稳定关联键，不依赖数组下标。没有可靠图片的日程不在本清单中强行复用不相关场景。

| Manifest ID | 关联 Day ID / alias | 实际对象 | 本地文件 | 作者 / 许可 | 拍摄季节 | 说明 |
|---|---|---|---|---|---|---|
| album-day-kunming-dawn | `dali-d1`, `tengchong-d1`, `xishuangbanna-d1` / `kunming-dawn` | 昆明城市景观 | 复用 `assets/images/kunming-city.*` | JTren2006 / CC BY-SA 4.0 | 2025-03 | 仅作抵达缓冲日城市背景 |
| album-day-kunming-cuihu | 三套 `*-kunming-d2` / `kunming-cuihu` | 昆明翠湖 | `assets/images/album/day-kunming-cuihu.*` | Emoji English / CC BY 2.0 | 2015-12 | 精确对应翠湖，不宣称冬季即时状态 |
| album-day-dali-erhai-park | `dali-d2` / `dali-lake`, `dali-east-lake` | 大理洱海公园 | `assets/images/album/day-dali-erhai-park.*` | Ngguls / CC BY-SA 4.0 | 2026-02 | 真实洱海公园湖岸 |
| album-day-dali-xizhou | `dali-d3` / `dali-xizhou` | 喜洲喜林苑入口 | `assets/images/album/day-dali-xizhou-linden.*` | Chris DeLacy / CC BY-SA 4.0 | 2014-08 | 确切是喜林苑入口；不得绑定到大理云墅酒店房卡 |
| album-day-dali-cangshan | `dali-d4` / `cangshan-view` | 大理苍山 | `assets/images/album/day-dali-cangshan.*` | ZhaoScorpio / CC BY-SA 2.0 | 2013-06 | 远眺自然景观；不代表 2027 年 1 月能见度 |
| album-day-dali-shuanglang | `dali-d5` / `dali-shuanglang`, `dali-east-bank` | 大理双廊洱海岸线 | `assets/images/album/day-dali-shuanglang.*` | Zhangmoon618 / CC BY-SA 3.0 | 2013-11 | 海东/双廊段的独立景观图，不与洱海公园重复；不代表目标日风力或能见度 |
| album-day-dali-old-town | `dali-d6` / `dali-old-town` | 大理古城、崇圣寺三塔与苍山 | `assets/images/album/day-dali-old-town.*` | Inhorw / CC BY-SA 3.0 | 2009 | 原图仅 936×768，未上采样，保持真实细节 |
| album-day-tengchong-hot-spring | `tengchong-d2` / `tengchong-hot-spring` | 腾冲热海 | `assets/images/album/day-tengchong-hot-spring.*` | STW932 / CC BY-SA 4.0 | 2022-08 | 跨城抵达后的地热景观，不代表具体温泉酒店 |
| album-day-tengchong-rehai-spring | `tengchong-d5` / `tengchong-rehai-spring` | 腾冲热海热泉 | `assets/images/album/day-tengchong-rehai-spring.*` | STW932 / CC BY-SA 4.0 | 2022-08 | 独立热泉细节图，用于温泉纯休闲日；不代表酒店私汤或收费项目 |
| album-day-tengchong-heshun | `tengchong-d3` / `tengchong-heshun` | 腾冲和顺古镇 | `assets/images/album/day-tengchong-heshun.*` | 瑞丽江的河水 / CC BY-SA 4.0 | 2023-08 | 直接对应和顺古镇全景 |
| album-day-tengchong-heshun-street | `tengchong-d6` / `tengchong-heshun-street` | 腾冲和顺古镇街道 | `assets/images/album/day-tengchong-heshun-street.*` | 瑞丽江的河水 / CC BY-SA 4.0 | 2023-08 | 独立街巷/市集图，作为季节性小线的可选内容，不绑定具体餐厅 |
| album-day-tengchong-volcano | `tengchong-d4` / `tengchong-volcano` | 腾冲火山地热国家地质公园入口路径 | `assets/images/album/day-tengchong-volcano.*` | STW932 / CC BY-SA 4.0 | 2022-08 | 入口路径实景，不暗示登顶或开放状态 |
| album-day-xishuangbanna-river | `xishuangbanna-d2` / `xishuangbanna-river` | 景洪允景洪澜沧江桥 | `assets/images/album/day-xishuangbanna-river.*` | Yumeto / CC BY-SA 4.0 | 2025-12 | 精确对应景洪澜沧江桥梁 |
| album-day-xishuangbanna-river-day | `xishuangbanna-d5` / `xishuangbanna-river-day`, `jinghong-river-day` | 景洪澜沧江河岸与城市 | `assets/images/album/day-xishuangbanna-river-day.*` | Zhangzhugang / CC BY-SA 4.0 | 2025-08 | 景洪江边晴日区域景观，不代表任何酒店房间或阳台视野 |
| album-day-xishuangbanna-river-night | `xishuangbanna-d-extra` / `xishuangbanna-river-night`, `jinghong-river-night` | 景洪星光夜市望向澜沧江 | `assets/images/album/day-xishuangbanna-river-night.*` | Liuxingy / CC BY-SA 4.0 | 2025-01 | 江边夜景区域图，不绑定具体餐厅或酒店 |
| album-day-xishuangbanna-garden | `xishuangbanna-d3` / `xishuangbanna-garden` | 西双版纳热带植物园榕树 | `assets/images/album/day-xishuangbanna-banyan.*` | Yumeto / CC BY-SA 4.0 | 2025-12 | 植物园实景，不替代酒店或餐厅照片 |
| album-day-xishuangbanna-dai-village | `xishuangbanna-d4` / `xishuangbanna-village` | 西双版纳傣族园 | `assets/images/album/day-xishuangbanna-dai-village.*` | Zhangzhugang / CC BY-SA 4.0 | 2025-08 | 直接对应傣族园 |
| album-day-xishuangbanna-rainforest | `xishuangbanna-d6` / `xishuangbanna-rainforest` | 西双版纳热带植物园雨林 | 复用 `cover-xishuangbanna` | Yumeto / CC BY-SA 4.0 | 2025-12 | 明确复用封面，不重复下载或冒充另一地点 |
| album-day-kunming-airport | `dali-d8`, `tengchong-d8`, `xishuangbanna-d8` / `airport-return`, `return-airport`, `kunming-airport` | 昆明长水国际机场候机区 | `assets/images/album/day-kunming-airport.*` | Windmemories / CC BY-SA 4.0 | 2014-01 | 返程缓冲区域图；不代表目标日航站楼、登机口或航班状态 |

## 可核实酒店媒体

| Manifest ID | `objectId` | 对象与角色 | 本地文件 | 作者 / 许可 | 拍摄季节 | 限制 |
|---|---|---|---|---|---|---|
| album-hotel-kunming-intercontinental-exterior | `hotel-kunming-intercontinental` | 昆明洲际酒店外观 | 复用 `assets/images/hotel-kunming-intercontinental.*` | N509FZ / CC BY-SA 4.0 | 2018-02 | 仅外观；不代表具体房型、湖景、房态、供暖或当前设施 |

## 未纳入的媒体

- `tengchong-ginkgo`：本轮未找到许可和地点都能稳定核实的银杏村照片，不使用其他腾冲景观替代。
- `xishuangbanna-resort`：当前酒店列表中的度假酒店没有找到可同时核实物业、许可和房型关系的公开实拍，不使用泛化度假酒店图片。
- 餐厅：没有找到能准确对应现有餐厅 ID、可公开再发布且许可清楚的环境实拍；`restaurantMedia` 保持空数组。菜品示意图仍需按 `data/images.json` 的说明展示，不得当作餐厅现场或当前菜单。

## SHA-256

下表是本地派生文件的校验值；复用文件的完整来源记录仍保留在原图像登记中。

| 文件 | SHA-256 |
|---|---|
| `cover-xishuangbanna-rainforest.jpg` | `173a9275ab58cecf7d92ba2ece0d89373244312242886fc78a4ff49ac04ef9bb` |
| `cover-xishuangbanna-rainforest.webp` | `38fe6ce572eafd1922d9c109526582e83f97d25df9bd2ffc4c7648c9231cb534` |
| `day-kunming-cuihu.jpg` | `f86cfdb0a3a94ceadebb7089c59ed5c1d17ac00db733dfbb701c86263ef77818` |
| `day-kunming-cuihu.webp` | `872cb876420ec6be34e77bed36658be1c4f774bbcc5e2b2c59ecba31fb6b9a2b` |
| `day-dali-erhai-park.jpg` | `1a229b90ef543ee2e18769f196ffdc81b956e186734e94ba7b0d13e01f1bff0b` |
| `day-dali-erhai-park.webp` | `b9e7c3ebbf68de5d0776d15915553026adb982d299b42eab8aa8338df3058a13` |
| `day-dali-xizhou-linden.jpg` | `ce53b97e5d418a1581bff1aa3761de6cb0baf8a0bc54e5ba34b77a03e9b91484` |
| `day-dali-xizhou-linden.webp` | `71091df4ebdfcb5b15935af1ad480723ece763d9a8891496f18af9b8420efe2a` |
| `day-dali-cangshan.jpg` | `6ab92e2944ea911e6e7bbdd095fd2b2ae356679982aa0bf8fdb4408f4f652345` |
| `day-dali-cangshan.webp` | `2332d18f6285f921b579b7126b07c205827eb281ad96ec110647938a3cd39fca` |
| `day-dali-shuanglang.jpg` | `a809d3e0612602ce21705e0a203d54023b1b8cb1670469bbab4821aa2b5fa169` |
| `day-dali-shuanglang.webp` | `a910e763f733f66621a954adfa092f400d9046503c5877043e1aa802d3c619f0` |
| `day-dali-old-town.jpg` | `54fc877c01fed1e2ce76d462b46bb857700e38277ec99e0f6ba27a541f489dec` |
| `day-dali-old-town.webp` | `b9c1f2aad1337a56ed498f06f90b5c2730a931852491cc46e41f398c5f8cd3d6` |
| `day-tengchong-hot-spring.jpg` | `f975fcfbc5753ccad7bb545e539c9f4d1218a94b76eadacd898d80c599d47ccf` |
| `day-tengchong-hot-spring.webp` | `9598d0aeccad6e8bb68eac6e9304b25f6ea4f4f52afd958b2bf689e62d3e6973` |
| `day-tengchong-rehai-spring.jpg` | `0588556b58568b615bbd80b78711ce5ab876ebca41926e244c4f0a9e1f490939` |
| `day-tengchong-rehai-spring.webp` | `d7f24dc66a8ec0e5ae74a134612d97795779e9a8d08b0ec0e54013ebee2bdb7e` |
| `day-tengchong-heshun.jpg` | `80fd92ecbfe122ae05cf91c03723708e826bf5e07b0820cca87cb3a51dbfbba3` |
| `day-tengchong-heshun.webp` | `69e977c3ae91e5c3f3a0c9c1da0dfbe267b78fe8eb05311f0cdaf8f6a6bd9303` |
| `day-tengchong-heshun-street.jpg` | `76c5fa6958b83f05273368fdd9e2a42e21935069ab116ae5dbc2c0627b7498e4` |
| `day-tengchong-heshun-street.webp` | `25154f32a79415e2ad0e9dcf9e2c88f7491ac1a88448e67fbcfe027c909a8a81` |
| `day-tengchong-volcano.jpg` | `f1c11cb8d8954b7cc4962a6b0f8bec765764f506625cb6da68a9346f7f06e6f6` |
| `day-tengchong-volcano.webp` | `73be18cb31e92ee6e42fb0f6d2e998142e42af8847229ae01919b59e92b04ac9` |
| `day-xishuangbanna-river.jpg` | `7a2fba9fe3055da49fe454134029678fba08d1f42fc4d0ab3b7ddd510e821f8b` |
| `day-xishuangbanna-river.webp` | `7f8efefd0202dd963c0cd92349c36a749d3b4debd037af991ac9cc8a55b0299b` |
| `day-xishuangbanna-river-day.jpg` | `6d7efd9500e7ef361de545c675b17832dbb0631613553a8461b92e3292808d92` |
| `day-xishuangbanna-river-day.webp` | `685382647d26fb1e6a0982aa1d9201ad2dfea6d4a094f1482abe7734370dee5d` |
| `day-xishuangbanna-river-night.jpg` | `15b5412f802c77adcf025328756f86bec6dd9e41304a1638ba8b6f94e3c350bb` |
| `day-xishuangbanna-river-night.webp` | `62a50fcecf3dee54800170a890e09380ed23f85876c90c434547078ce7077310` |
| `day-xishuangbanna-banyan.jpg` | `1d484aafe23a9acbc422e008d8a24e365be7c687a0bace434037e7c281d89144` |
| `day-xishuangbanna-banyan.webp` | `99e5f3eed8ee846691e8ce83f6b59993f0ba5d127fa8dbefcc90fdd3c24b4d16` |
| `day-xishuangbanna-dai-village.jpg` | `ced9d4fbe689bdf255e90790c6186e76bb80b319b09b553050cefe113206768e` |
| `day-xishuangbanna-dai-village.webp` | `1b84bff437f9b262fc574de548f429babc956baecf5369ea0c55db2fee62fbe9` |
| `day-kunming-airport.jpg` | `2f44afc669e1a7a1b434ab483f64939fc4bb575519b69853d29e818d31fdbc45` |
| `day-kunming-airport.webp` | `07fbbbca830e9c4d37908c06ef4723c573739c4bc3d5a7929a36726b49824841` |
## Reused existing local files

The manifest also points to already registered local assets: `hero.*`, `dali-erhai.*`, `tengchong-rehai.*`, `kunming-city.*`, and `hotel-kunming-intercontinental.*`. Their original download records, hashes, and license notes remain in `research/image_registry.md`.
