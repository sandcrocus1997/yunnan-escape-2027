# Yunnan Escape 2027 — album upgrade image registry

查询、下载与本地派生日期：2026-11-27。此登记对应 `data/album-upgrade-media.json`，供新版酒店/餐饮卡片使用。所有发布图均已保存到仓库内，同时提供 JPEG 回退和 WebP 版本；文件由既有已登记素材复用或从 Wikimedia Commons 文件页下载后用 `sips`/`sharp-cli` 派生。未绕过反爬、未去除水印、未把 AI 图用于真实地点、未用其他地点图片冒充物业或餐厅。

## 接入约定

Manifest 顶层为 `{ photos: [], assignments: {} }`。`photos[]` 每条包含稳定 `id`（并保留 `objectId` 作为旧数据匹配回退）、`src`、`jpeg`、标题、替代文本、来源页、作者、许可、季节和 `photoRole`。`assignments` 的值为 `{ photoId, caption }`；如前端只读取字符串 `photoId` 也可兼容。

`photoRole` 取值边界：

- `hotel-exterior`：仅用于已核实物业外观；本批只有昆明洲际酒店这一条。
- `atmosphere-reference`：对应城市/区域的真实风景，仅作酒店周边氛围参考，不暗示酒店外观、客房、私汤、泳池或阳台视野。
- `dish-reference`：真实地方菜式参考，不暗示对应餐厅实拍、当前菜单或当前售价。

## 本批照片

| Photo ID / 对象 | 角色 | 本地文件（JPEG / WebP） | 实际对象与使用边界 | 来源、作者、许可、季节 |
|---|---|---|---|---|
| `upgrade-hotel-kunming-intercontinental-exterior` / `hotel-kunming-intercontinental` | `hotel-exterior` | `assets/images/album-upgrade/hotel-kunming-intercontinental-exterior.jpg` / `.webp` | 昆明洲际酒店真实外观；不代表房型、房态、湖景或当前设施 | [InterContinental Kunming Hotel](https://commons.wikimedia.org/wiki/File:InterContinental_Kunming_Hotel_(20180212190002).jpg)，N509FZ，CC BY-SA 4.0，2018-02；复用已登记 `assets/images/hotel-kunming-intercontinental.*` |
| `upgrade-hotel-dali-yunshu-lake-atmosphere` / `hotel-dali-yunshu` | `atmosphere-reference` | `hotel-dali-yunshu-lake-atmosphere.jpg` / `.webp` | 双廊洱海与苍山区域风景；不是大理云墅物业或客房实拍 | [Shuanglang, Dali](https://commons.wikimedia.org/wiki/File:Shuanglang,_Dali,_Yunnan,_China_01.jpg)，Zhangmoon618，CC BY-SA 3.0，2013-11；复用 `assets/images/album/day-dali-shuanglang.*` |
| `upgrade-hotel-dali-hilton-cangshan-atmosphere` / `hotel-dali-hilton` | `atmosphere-reference` | `hotel-dali-hilton-cangshan-atmosphere.jpg` / `.webp` | 苍山远眺区域风景；不是大理 Hilton 外观、房型或实时能见度保证 | [Dali Cangshan](https://commons.wikimedia.org/wiki/File:Dali_Cangshan_-_17069714679.jpg)，ZhaoScorpio，CC BY-SA 2.0，2013-06；复用 `assets/images/album/day-dali-cangshan.*` |
| `upgrade-hotel-tengchong-hot-spring-atmosphere` / `hotel-tengchong-angsana` | `atmosphere-reference` | `hotel-tengchong-hot-spring-atmosphere.jpg` / `.webp` | 腾冲热海热泉区域氛围；不是悦椿酒店私汤、客房或收费项目实拍 | [Rehai 26](https://commons.wikimedia.org/wiki/File:Rehai_26.jpg)，STW932，CC BY-SA 4.0，2022-08；复用 `assets/images/album/day-tengchong-rehai-spring.*` |
| `upgrade-hotel-xishuangbanna-river-atmosphere` / `hotel-xishuangbanna-intercontinental` | `atmosphere-reference` | `hotel-xishuangbanna-river-atmosphere.jpg` / `.webp` | 景洪澜沧江晴日区域风景；不是酒店阳台、房间或窗景保证 | [Jinghong 2025-08-06](https://commons.wikimedia.org/wiki/File:Jinghong_20250806_151654.jpg)，Zhangzhugang，CC BY-SA 4.0，2025-08；复用 `assets/images/album/day-xishuangbanna-river-day.*` |
| `upgrade-hotel-xishuangbanna-garden-atmosphere` / `hotel-xishuangbanna-crowne` | `atmosphere-reference` | `hotel-xishuangbanna-garden-atmosphere.jpg` / `.webp` | 中国科学院西双版纳热带植物园榕树实景；不是酒店外观、客房或泳池 | [Banyan in Xishuangbanna Tropical Botanical Garden](https://commons.wikimedia.org/wiki/File:20251225_Banyan_in_the_Xishuangbanna_Tropical_Botanical_Garden,_Chinese_Academy_of_Sciences.jpg)，Yumeto，CC BY-SA 4.0，2025-12；复用 `assets/images/album/day-xishuangbanna-banyan.*` |
| `upgrade-hotel-xishuangbanna-rainforest-atmosphere` / `hotel-xishuangbanna-anantara` | `atmosphere-reference` | `hotel-xishuangbanna-rainforest-atmosphere.jpg` / `.webp` | 勐仑热带植物园雨林步道；不是酒店客房、泳池别墅或物业实拍 | [Tropical rainforest in Xishuangbanna Tropical Botanical Garden](https://commons.wikimedia.org/wiki/File:20251225_Tropical_rainforest_in_the_Xishuangbanna_Tropical_Botanical_Garden,_Chinese_Academy_of_Sciences.jpg)，Yumeto，CC BY-SA 4.0，2025-12；复用 `assets/images/album/cover-xishuangbanna-rainforest.*` |
| `upgrade-food-kunming-crossing-noodles` / `food-kunming-jianxinyuan-baoshan` | `dish-reference` | `food-kunming-crossing-noodles.jpg` / `.webp` | 云南过桥米线菜式参考；不是建新园宝善街店实拍 | [云南过桥米线](https://commons.wikimedia.org/wiki/File:云南过桥米线.jpg)，Liuxingy，CC BY-SA 4.0，2023-07；复用 `assets/images/food-crossing-noodles.*` |
| `upgrade-food-kunming-steam-pot-chicken` / `food-kunming-fuzhaolou-jinjiang` | `dish-reference` | `food-kunming-steam-pot-chicken.jpg` / `.webp` | 昆明汽锅鸡菜式参考；不是福照楼锦江店实拍 | [汽锅鸡](https://commons.wikimedia.org/wiki/File:汽锅鸡_-_5059256289.jpg)，tak.wing，CC BY-SA 2.0，2009-12；复用 `assets/images/album-places/food-kunming-fuzhaolou-qiguoji.*` |
| `upgrade-food-dali-rushan` / `food-dali-meizijing` | `dish-reference` | `food-dali-rushan.jpg` / `.webp` | 大理烤乳扇菜式参考；不是美芝井餐厅实拍 | [Dali Rushan](https://commons.wikimedia.org/wiki/File:Dali_Rushan.jpg)，rduta，CC BY 2.0，2008-10 |
| `upgrade-food-tengchong-dajiujia` / `food-tengchong-yunli` | `dish-reference` | `food-tengchong-dajiujia.jpg` / `.webp` | 腾冲大救驾菜式参考；不是云里咖·雾里菜实拍 | [腾冲大救驾](https://commons.wikimedia.org/wiki/File:腾冲大救驾_-_2023-08-02.jpg)，瑞丽江的河水，CC BY-SA 4.0，2023-08 |
| `upgrade-food-xishuangbanna-manfeilong-dai-grilled-chicken` / `food-xishuangbanna-manfeilong`, `food-xishuangbanna-daishenqing` | `dish-reference` | `food-xishuangbanna-manfeilong-dai-grilled-chicken.jpg` / `.webp` | 真实傣味烧烤中的烤鸡同类菜式；不是曼飞龙或傣深情门店实拍，不暗示具体菜单 | [Dai-style barbecue](https://commons.wikimedia.org/wiki/File:Dai-style_barbecue.jpg)，유신예，CC BY-SA 4.0，2025-12；复用 `assets/images/album-places/food-xishuangbanna-dai-barbecue.*` |
| `upgrade-food-xishuangbanna-pineapple-rice` / `food-xishuangbanna-muhao` | `dish-reference` | `food-xishuangbanna-pineapple-rice.jpg` / `.webp` | 傣味菠萝黑糯米饭参考；来源为昆明护国桥头傣家摊位，不是木好餐厅实拍 | [Sweet Black Glutinous Rice in Pineapple](https://commons.wikimedia.org/wiki/File:菠萝黑糯米饭_Sweet_Black_Glutinous_Rice_in_Pineapple_-_Tastes_of_Dai_stall,_Huguoqiaotou_Snack_Centre_(2501942686).jpg)，Alpha（来自 Melbourne），CC BY-SA 2.0，2007-09；复用 `assets/images/album-places/food-xishuangbanna-pineapple-rice.*` |

## 酒店覆盖补充

以下 5 条分配补齐 `data/album-hotels.json` 当前 12 家酒店候选。它们均为目的地/周边区域实景氛围图，不冒充酒店外观、房间、泳池或实际窗景；复用的原始来源和哈希继续以 `research/album-image-registry.md` 登记为准。

| Photo ID / 对象 | 角色 | 本地复用文件 | 来源、作者、许可、季节 | 展示限制 |
|---|---|---|---|---|
| `upgrade-hotel-kunming-novotel-dianchi-atmosphere` / `hotel-kunming-novotel-dianchi` | `atmosphere-reference` | `assets/images/hero.jpg` / `.webp` | [20260222 Kunming Dianchi Lake](https://commons.wikimedia.org/wiki/File:20260222_Kunming_Dianchi_Lake,_looking_at_the_West_Mountain_from_the_East_Bank.jpg)，Ngguls，CC BY-SA 4.0，2026-02 | 滇池与西山区域氛围，不是诺富特物业或实际房间视野 |
| `upgrade-hotel-kunming-crowne-plaza-atmosphere` / `hotel-kunming-crowne-plaza` | `atmosphere-reference` | `assets/images/album/day-kunming-cuihu.jpg` / `.webp` | [Cuihu Lake, Kunming](https://commons.wikimedia.org/wiki/File:Cuihu_Lake,_Kunming,_China_(36703863954).jpg)，Emoji English，CC BY 2.0，2015-12 | 青年路/翠湖城市漫步氛围，不是皇冠假日物业或泳池实拍；避免旧车辆/施工图 |
| `upgrade-hotel-dali-hilton-garden-old-town-atmosphere` / `hotel-dali-hilton-garden` | `atmosphere-reference` | `assets/images/album/day-dali-old-town.jpg` / `.webp` | [The old town of Dali](https://commons.wikimedia.org/wiki/File:The_old_town_of_Dali.JPG)，Inhorw，CC BY-SA 3.0，2009（月份未知） | 大理古城步行氛围，不是希尔顿花园酒店外观、客房或实时视野；原图 936×768 未上采样 |
| `upgrade-hotel-tengchong-express-hot-spring-atmosphere` / `hotel-tengchong-express-hot-spring` | `atmosphere-reference` | `assets/images/album/day-tengchong-hot-spring.jpg` / `.webp` | [Rehai 23](https://commons.wikimedia.org/wiki/File:Rehai_23.jpg)，STW932，CC BY-SA 4.0，2022-08 | 温泉小镇可前往的热海区域氛围，不是智选假日客房、公共温泉或当前套餐实拍 |
| `upgrade-hotel-tengchong-banyan-tree-rehai-atmosphere` / `hotel-tengchong-banyan-tree` | `atmosphere-reference` | `assets/images/tengchong-rehai.jpg` / `.webp` | [Rehai 23](https://commons.wikimedia.org/wiki/File:Rehai_23.jpg)，STW932，CC BY-SA 4.0，2022-08 | 热海区域氛围参考，不是悦榕庄私汤、花园别墅或物业实拍；与悦椿使用不同本地构图 |
| `upgrade-hotel-xishuangbanna-four-points-river-atmosphere` / `hotel-xishuangbanna-four-points` | `atmosphere-reference` | `assets/images/album/day-xishuangbanna-river.jpg` / `.webp` | [Yunjinghong Lancang River Bridge](https://commons.wikimedia.org/wiki/File:20251226_Yunjinghong_Lancang_River_Bridge_seen_from_the_Xishuangbanna_Bridge.jpg)，Yumeto，CC BY-SA 4.0，2025-12 | 景洪河岸/桥景氛围，不是福朋物业、房间或泳池实拍 |

旧数据 `hotel-xishuangbanna-crowne` 的花园氛围分配仍保留，以兼容 `data/album.json` 与 `data/hotels.json` 中仍在使用的旧方案 ID；它不计入当前 `data/album-hotels.json` 的 12 家候选。

## 昆明菌彩菜品补充

| Photo ID / 对象 | 角色 | 本地文件 | 来源、作者、许可、季节 | 展示限制 |
|---|---|---|---|---|
| `upgrade-food-kunming-juncai-mushroom-pot` / `food-kunming-juncai` | `dish-reference` | `assets/images/album-upgrade/ref-kunming-mushroom-pot.jpg` / `.webp` | [Mushroom hot pot in Yunnan](https://commons.wikimedia.org/wiki/File:Mushroom_hot_pot_in_Yunnan.jpg)，Hhhlx，CC BY 4.0，2023-07 | 云南菌菇火锅菜品参考，不是菌彩翠湖店实拍；菌种、1 月供应和价格需到店确认 |

## 质量与边界检查

- 20 条照片记录、22 个场所/餐厅分配；其中覆盖 `data/album-hotels.json` 当前 12 家酒店候选，并保留 1 条旧西双版纳皇冠 ID 的兼容分配。所有分配均指向已登记 `photoId`。
- 升级目录现有 30 个本地文件（每条 JPEG + WebP）；本批没有文件超过 600 KB，所有图像均保留真实宽高，不做上采样。复用的既有目录文件仍按原登记校验。
- 昆明洲际是唯一标记为 `hotel-exterior` 的精确物业图；其余酒店分配都明确标为 `atmosphere-reference`，且当前 12 家酒店使用了不同的区域语义图。腾冲悦椿、智选和悦榕庄分别使用不同热海构图。
- 餐饮图全部标为 `dish-reference`；尤其曼飞龙烤鸡和菌彩菌锅都使用真实同类菜式图，不伪装成门店实拍。
- 未使用 2003 年老照片、带车辆/施工物遮挡的酒店封面，也未把茶叶、无关器物或其他城市菜品绑定到本地餐厅。
- 旧素材引用仍保留各自原始登记；本文件只登记升级目录中新生成的 JPEG/WebP 派生文件和其回溯来源。

## 本地文件 SHA-256

以下哈希来自 2026-11-27 本地派生文件，便于部署前复核。

| 文件 | SHA-256 |
|---|---|
| `food-dali-rushan.jpg` | `2eb7af5fc4bdf544dc015813c2334f123cabfa33472d166c8ea1d8f99615c559` |
| `food-dali-rushan.webp` | `2f0a9afa91f4b59883c0d6068e740065575d925a4c599d1fb61907a3edbf1731` |
| `food-kunming-crossing-noodles.jpg` | `3ccca023b0a0b536d496adaf8f27801c5221d85a63ab9f2fc3df5b8ed1ccafdc` |
| `food-kunming-crossing-noodles.webp` | `7fe5e6823b892bd6fe45cc5ac8852ad138dea64140d2ebb502d24d1db65f2367` |
| `food-kunming-steam-pot-chicken.jpg` | `b823812308154aedb0189577ae9169b49a51e9a79bd7487016c292926c3d6183` |
| `food-kunming-steam-pot-chicken.webp` | `62ff149b758828e9fc6e68d9bbab7129e3fe4a517786a543e660aa1dafc667d1` |
| `food-tengchong-dajiujia.jpg` | `a062f9741cf9e49656e14b0381259aa51d1cc202cc42dcda63d45bab31cbe906` |
| `food-tengchong-dajiujia.webp` | `eefdbc1c47559a7dab609ef0b066829801f9d323ee5d30be7ca4bfc1facb0af7` |
| `food-xishuangbanna-manfeilong-dai-grilled-chicken.jpg` | `4d7a1da710852825f794c6499c59084044a1adff30ec22d6e1f87c28cf009a99` |
| `food-xishuangbanna-manfeilong-dai-grilled-chicken.webp` | `ea6d34abb0c0ec0df2fd1f56b0687d27b56700a1473324b2fd3c42684a28cf65` |
| `food-xishuangbanna-pineapple-rice.jpg` | `64a2a3c9bb9b955632e3dfd1b25ac1f1e3c90167a82111cea40a1b791aff9a5b` |
| `food-xishuangbanna-pineapple-rice.webp` | `8fccd3ae5e354dc6134d3720c869a97f2fb83d8148a8b8b6425f8dabefccf4a4` |
| `ref-kunming-mushroom-pot.jpg` | `a8d4c518b1070c8e39ac34aed1a2dfba3c6b16c4b5c6e5d33ef0a9fec4814f6a` |
| `ref-kunming-mushroom-pot.webp` | `3da627acefcc86e0b67b9aa82b94cbb880a84b4b306011cf09676556a54dd7ca` |
| `hotel-dali-hilton-cangshan-atmosphere.jpg` | `39e83aa195feebcc120b6ad2fea14ed6b59b0169d38068b028d18835134facfd` |
| `hotel-dali-hilton-cangshan-atmosphere.webp` | `04c245522ba250cebefa23104199d1060fec00354c249d52b30986eb34addbab` |
| `hotel-dali-yunshu-lake-atmosphere.jpg` | `286333fb087f23c6f642463f6fd7c5d0850193dfe45f6240367430e3c98004b8` |
| `hotel-dali-yunshu-lake-atmosphere.webp` | `cdcf39135fdcc2f143520746941cf4f726f3ae10a6bbc30b0280deb66888d41b` |
| `hotel-kunming-intercontinental-exterior.jpg` | `f78f27f4500960671a4f414997eb8d1883a6fc815351a863d6b0355e9fea8bc9` |
| `hotel-kunming-intercontinental-exterior.webp` | `364c71ad6dcb9a9af6963a523ac347f8cc5aec815f920dc21d96fab41b198aec` |
| `hotel-tengchong-hot-spring-atmosphere.jpg` | `c6f44d5f6919d82021aee6d4f74893b79e011f7c6ac774f3adad3106066f2de2` |
| `hotel-tengchong-hot-spring-atmosphere.webp` | `aca532a6792a95b0922ecf60125bae5c37b698124e7304cc97817e9700d67772` |
| `hotel-xishuangbanna-garden-atmosphere.jpg` | `552004ea63e5d71da4a5f4987156b16da22aa9a8cd4c3c3acb795edb23883244` |
| `hotel-xishuangbanna-garden-atmosphere.webp` | `0d3d09d0825631a489b758845b226fa443b55dab15ce160bef02bf407a6e679f` |
| `hotel-xishuangbanna-rainforest-atmosphere.jpg` | `d08dd28ffa819bd760274b4123b8b226d72b3f6dcb95fac925f1f88b63a8dbf3` |
| `hotel-xishuangbanna-rainforest-atmosphere.webp` | `01cc91c892efe48a68f4f7431536b24d8a83e73e7372ac574e583eb62c3d7b19` |
| `hotel-xishuangbanna-river-atmosphere.jpg` | `77422b3ad79435e4c1c0f544dde5d02c0fa7c7a11a4558c41cf8b1dd2aa435f0` |
| `hotel-xishuangbanna-river-atmosphere.webp` | `6ff76d471b52579109f85149b7040d9c94e514ef4de66d1922b41408221ee47d` |
