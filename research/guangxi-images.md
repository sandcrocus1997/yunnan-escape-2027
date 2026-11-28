# Guangxi media registry

查询、下载与本地派生日期：2026-11-28。所有发布图均为真实摄影，下载自 Wikimedia Commons 文件页并保存到 `assets/images/guangxi/`，未使用远程热链、AI 图或带水印裁剪。JPEG 为兼容回退，WebP 为移动端版本；用 `sips` 保持比例缩放，用 `sharp-cli` 生成 WebP。压缩不改变照片对象，不移除作者署名或许可信息。

## 数据契约与展示边界

`data/guangxi-media.json` 是纯数组；每条记录含稳定 `id`、`cityId`、`src`、`jpeg`、标题、`alt`、本地宽高、作者、来源页、许可、许可链接、拍摄季节和 `photoRole`。广西地区 hero `gx-hero-guangxi` 与崇左封面 `gx-cover-chongzuo-mingshi` 复用同一组本地图像，避免无意义重复下载。

角色说明：

- `hero`：广西区域入口图，可代表明仕一带的山水氛围，不是 2027 年 1 月即时天气。
- `cover`：城市/路线封面，保留真实地点和拍摄季节说明。
- `city-scene`：城市或景区区域实景，不代表当前开放、能见度、水位或人流；地点名称按来源页实际对象记录。
- `property-exact`：来源页明确标注为对应物业的实景；可用于酒店卡片，但不代表 2027 年房态、具体房型、陈设或设施当前状态。
- `dish-reference`：地方菜式参考，不代表推荐餐厅实拍、当前菜单或售价。

## 封面与区域 hero

| ID | 城市 | 真实对象 | 来源 / 作者 / 许可 | 拍摄季节 | 本地文件 |
|---|---|---|---|---|---|
| `gx-hero-guangxi` | Guangxi | 崇左明仕一带田野与喀斯特峰林 | [S213, Chongzuo–Mingshi](https://commons.wikimedia.org/wiki/File:S213%EF%BC%8C%E5%B4%87%E5%B7%A6-%E6%98%8E%E4%BB%95%EF%BC%8C%E5%B9%BF%E8%A5%BF_Guangxi_03-10-13_-_panoramio.jpg)，jaysonh，CC BY 3.0 | 2013-10-03 | `gx-cover-chongzuo-mingshi.jpg/.webp` |
| `gx-cover-chongzuo-mingshi` | Chongzuo | 明仕一带田园与峰林（来源标题含 S213/明仕，不扩大为景区内部全景） | 同上 | 2013-10-03 | `gx-cover-chongzuo-mingshi.jpg/.webp` |
| `gx-cover-yangshuo-karst` | Yangshuo | 阳朔喀斯特峰林 | [Yangshuo Karst Mtns](https://commons.wikimedia.org/wiki/File:Yangshuo_Karst_Mtns_(45875705251).jpg)，Rod Waddington，CC BY-SA 2.0 | 2018-11-14 | `gx-cover-yangshuo-karst.jpg/.webp` |
| `gx-cover-beihai-sea` | Beihai | 北海银滩与北部湾 | [Beihai Silver Beach & Gulf of Tonkin](https://commons.wikimedia.org/wiki/File:Beihai_Silver_Beach_%26_Gulf_of_Tonkin.jpg)，PQ77wd，CC BY-SA 4.0 | 2017-07-17 | `gx-cover-beihai-sea.jpg/.webp` |

## 城市与景区覆盖

| ID | 城市 | 实际对象 | 来源 / 作者 / 许可 | 拍摄季节 | 本地文件 |
|---|---|---|---|---|---|
| `gx-liuzhou-city-panorama` | Liuzhou | 马鞍山远眺柳州城市 | [Liuzhou City seen from Ma'an Mountain](https://commons.wikimedia.org/wiki/File:Liuzhou_City_seen_from_Ma%27an_Mountain.jpg)，EditQ，CC BY-SA 4.0 | 2022-10-01 | `gx-liuzhou-city-panorama.jpg/.webp` |
| `gx-liuzhou-night` | Liuzhou | 柳州城市夜景 | [Liuzhou at Night 1](https://commons.wikimedia.org/wiki/File:Liuzhou_at_Night_1.jpg)，EditQ，CC BY-SA 4.0 | 2022-09-30 | `gx-liuzhou-night.jpg/.webp` |
| `gx-liuzhou-guyi-bridge` | Liuzhou | 柳州市官塘大桥与柳江 | [The Guantang Bridge in Liuzhou, Guangxi](https://commons.wikimedia.org/wiki/File:The_Guantang_Bridge_in_Liuzhou,_Guangxi.jpg)，Glabb，CC BY-SA 3.0 | 2026-08-25（Exif） | `gx-liuzhou-guyi-bridge.jpg/.webp` |
| `gx-chongzuo-detian-waterfall` | Chongzuo | 德天/板约瀑布区域 | [Detian - Ban Gioc waterfall](https://commons.wikimedia.org/wiki/File:Detian_-_Ban_Gioc_waterfall.jpg)，Dcpeets，CC BY-SA 4.0 | 2017-09-17 | `gx-chongzuo-detian-waterfall.jpg/.webp` |
| `gx-chongzuo-detian-boats` | Chongzuo | 德天瀑布游船段 | [Detian Falls Tour Boats](https://commons.wikimedia.org/wiki/File:Detian_Falls_Tour_Boats.jpg)，TeaFriend，CC BY-SA 4.0 | 2014-03-13 | `gx-chongzuo-detian-boats.jpg/.webp` |
| `gx-chongzuo-detian-panorama` | Chongzuo | 德天/板约瀑布全景 | [Full Sight for Detian Waterfalls & Ban Gioc Waterfalls](https://commons.wikimedia.org/wiki/File:Full_Sight_for_Detian_Waterfalls_%26_Ban_Gioc_Waterfalls.jpg)，PQ77wd，CC BY-SA 4.0 | 2017-07-18 | `gx-chongzuo-detian-panorama.jpg/.webp` |
| `gx-yangshuo-li-river` | Yangshuo | 阳朔漓江与峰林 | [Li Jiang, Guilin–Yangshuo](https://commons.wikimedia.org/wiki/File:1_li_jiang_guilin_yangshuo_2011.jpg)，chensiyuan，CC BY-SA 4.0 | 2011-10-19 | `gx-yangshuo-li-river.jpg/.webp` |
| `gx-yangshuo-fuli-karst` | Yangshuo | 兴坪漓江与峰林；来源页说明位于兴坪镇郊外 | [XingPing, GuangXi, China](https://commons.wikimedia.org/wiki/File:XingPing,_GuangXi,_China.jpg)，Michaeljscott93，CC BY-SA 4.0 | 2014-11-15 | `gx-yangshuo-fuli-karst.jpg/.webp` |
| `gx-yangshuo-river` | Yangshuo | 阳朔遇龙河与喀斯特山体 | [Yangshuo Yulong River](https://commons.wikimedia.org/wiki/File:Yangshuo_Yulong_River.JPG)，Kebailan，CC0 1.0 | 2010 | `gx-yangshuo-river.jpg/.webp` |
| `gx-nanning-qingxiu-view` | Nanning | 从青秀山远眺南宁 | [Nanning seen from Qingxiu Mountain](https://commons.wikimedia.org/wiki/File:Nanning_seen_from_Qingxiu_Mountain.jpg)，EditQ，CC BY-SA 4.0 | 2022-10-05 | `gx-nanning-qingxiu-view.jpg/.webp` |
| `gx-nanning-confucian-qingxiu` | Nanning | 南宁孔庙与青秀山 | [Nanning Confucian Temple and Mount Qingxiu Shan](https://commons.wikimedia.org/wiki/File:Nanning_Confucian_Temple_and_Mount_Qingxiu_Shan,_June_2023.jpg)，HMGiovanniV，CC BY-SA 4.0 | 2023-06-02 | `gx-nanning-confucian-qingxiu.jpg/.webp` |
| `gx-nanning-old-city-wall` | Nanning | 南宁古城墙 | [Old City Wall of Nanning 1](https://commons.wikimedia.org/wiki/File:Old_City_Wall_of_Nanning_1.jpg)，EditQ，CC BY-SA 4.0 | 2022-10-04 | `gx-nanning-old-city-wall.jpg/.webp` |
| `gx-beihai-silver-beach-east` | Beihai | 银滩中东区沙滩与海面 | [Beihai Silver Beach (MIDDLE AND EAST AREA)](https://commons.wikimedia.org/wiki/File:Beihai_Silver_Beach_(MIDDLE_AND_EAST_AREA).jpg)，PQ77wd，CC BY-SA 4.0 | 2017-07-18 | `gx-beihai-silver-beach-east.jpg/.webp` |
| `gx-beihai-yinhai-coast` | Beihai | 银海海岸与北部湾 | [Yinhai, Beihai](https://commons.wikimedia.org/wiki/File:Yinhai,_Beihai,_Guangxi,_China_-_panoramio_(8).jpg)，landagent，CC BY-SA 3.0 | 2010-06-23 | `gx-beihai-yinhai-coast.jpg/.webp` |
| `gx-beihai-silver-beach-mid` | Beihai | 银滩中段海岸与北部湾 | [Mid-Area for Beihai Silver Beach](https://commons.wikimedia.org/wiki/File:Mid-Area_for_Beihai_Silver_Beach.jpg)，PQ77wd，CC BY-SA 4.0 | 2017-07-17 | `gx-beihai-silver-beach-mid.jpg/.webp` |
| `gx-beihai-old-street` | Beihai | 北海市海城区百年老街 | [北海市 百年老街 - panoramio](https://commons.wikimedia.org/wiki/File:%E5%8C%97%E6%B5%B7%E5%B8%82_%E7%99%BE%E5%B9%B4%E8%80%81%E8%A1%97_-_panoramio.jpg)，Nyx Ning，CC BY-SA 3.0 | 2015-12-01 | `gx-beihai-old-street.jpg/.webp` |

## 酒店实景

| ID | 城市 | 实际物业对象 | 来源 / 作者 / 许可 | 拍摄季节 | 本地文件与边界 |
|---|---|---|---|---|---|
| `gx-hotel-nanning-shangri-la-exterior` | Nanning | 南宁香格里拉酒店入口标识与水景 | [Shangri-La Hotel night September 2023 R12S 01](https://commons.wikimedia.org/wiki/File:GX_%E5%BB%A3%E8%A5%BF%E7%9C%81_Guangxi_%E5%8D%97%E5%AF%A7%E5%B8%82_Nanning_%E9%9D%92%E7%A7%80%E5%8D%80_Qingxiu_District_%E4%B8%AD%E6%9F%AC%E8%B7%AF_Zhongjian_Road_%E6%B0%91%E6%97%8F%E5%A4%A7%E9%81%93_Minzu_Blvd_%E5%8D%97%E5%AF%A7%E9%A6%99%E6%A0%BC%E9%87%8C%E6%8B%89%E5%A4%A7%E9%85%92%E5%BA%97_Shangri-La_Hotel_night_September_2023_R12S_01.jpg)，Nan Ning Huang Sokaz 12，CC BY-SA 4.0 | 2023-09-22 | `gx-hotel-nanning-shangri-la-exterior.jpg/.webp`；对应 `hotel-nanning-shangri-la`，真实物业实景，不代表当前入口或灯光状态 |
| `gx-hotel-nanning-shangri-la-bedroom` | Nanning | 南宁香格里拉酒店卧室与休息区 | [Shangri-La Hotel bedroom night September 2023 R12S 01](https://commons.wikimedia.org/wiki/File:GX_%E5%BB%A3%E8%A5%BF%E7%9C%81_Guangxi_%E5%8D%97%E5%AF%A7%E5%B8%82_Nanning_%E9%9D%92%E7%A7%80%E5%8D%80Qingxiu_District_%E6%B0%91%E6%97%8F%E5%A4%A7%E9%81%93_Minzu_Avenue_%E5%8D%97%E5%AF%A7%E9%A6%99%E6%A0%BC%E9%87%8C%E6%8B%89%E5%A4%A7%E9%85%92%E5%BA%97_Shangri-La_Hotel_bedroom_night_September_2023_R12S_01.jpg)，Limsn Shusia Ysmarpoo，CC BY-SA 4.0 | 2023-09-21 | `gx-hotel-nanning-shangri-la-bedroom.jpg/.webp`；对应 `hotel-nanning-shangri-la`，房型未核对，不代表 2027 可订房型 |

## 菜式参考

| ID | 城市 | 实际对象 | 来源 / 作者 / 许可 | 拍摄季节 | 本地文件与边界 |
|---|---|---|---|---|---|
| `gx-liuzhou-luosifen` | Liuzhou | 柳州螺蛳粉；来源页说明为柳州广雅一带菜品 | [Luosifen at Guangya, Liuzhou](https://commons.wikimedia.org/wiki/File:Luosifen_at_Guangya,_Liuzhou_(20190420141814).jpg)，N509FZ，CC BY-SA 4.0 | 2019-04-20 | `gx-liuzhou-luosifen.jpg/.webp`；菜品参考，不代表具体餐厅实拍或当前售价 |
| `gx-nanning-laoyoufen` | Nanning | 万国餐厅牛肉老友粉；来源页含 Nanning 与餐厅名 | [Laoyoufen with beef at Wanguo Restaurant, Nanning](https://commons.wikimedia.org/wiki/File:Laoyoufen_with_beef_at_Wanguo_Restaurant,_Nanning_(20240216205412).jpg)，N509FZ，CC BY-SA 4.0 | 2024-02-16 | `gx-nanning-laoyoufen.jpg/.webp`；具体菜品实拍，不能外推为其他餐厅当前菜单或售价 |
| `gx-yangshuo-beer-fish` | Yangshuo | 啤酒鱼菜式 | [Pijiu Yu (Beer fish)](https://commons.wikimedia.org/wiki/File:Pijiu_Yu_(Beer_fish)_(253141965).jpg)，Filipe Fortes，CC BY-SA 2.0 | 2006-09-23 | `gx-yangshuo-beer-fish.jpg/.webp`；菜品参考，不代表阳朔具体餐厅、鱼种或当前菜单 |

## 本次新增贺州／南宁资产（2026-11-28）

本批素材均通过公开 Wikimedia Commons 文件页核对作者、原始对象与许可后下载；统一裁成 1600×1000（16:10），同时保存 JPEG 兼容版和 WebP 移动版，单文件均低于 600 KB。来源文件页仍保留在记录中，前端不使用远程图片热链。

| ID | 城市 | 实际对象与展示边界 | 来源 / 作者 / 许可 | 拍摄日期 | 本地文件 |
|---|---|---|---|---|---|
| `gx-hezhou-huangyao-gate` | Hezhou | 黄姚古镇水榭、古树与山影；2026 年实景，不外推为温泉酒店或 2027 年 1 月天气 | [20260216 Huangyao](https://commons.wikimedia.org/wiki/File:20260216_Huangyao.jpg)，Yumeto，CC BY-SA 4.0 | 2026-02-16 | `hezhou-huangyao-gate.jpg/.webp` |
| `gx-hezhou-huangyao-houses` | Hezhou | 黄姚古镇石街与传统建筑；2026 年实景，不代表当前商户营业状态 | [20260216 Houses in Huangyao](https://commons.wikimedia.org/wiki/File:20260216_Houses_in_Huangyao.jpg)，Yumeto，CC BY-SA 4.0 | 2026-02-16 | `hezhou-huangyao-houses.jpg/.webp` |
| `gx-hezhou-hakka-roundhouse` | Hezhou | 贺州客家围屋人文建筑；可用于贺州人文段，不冒充酒店或温泉物业 | [贺州客家围屋 4090](https://commons.wikimedia.org/wiki/File:%E8%B4%BA%E5%B7%9E%E5%AE%A2%E5%AE%B6%E5%9B%B4%E5%B1%8B_4090.jpg)，Cangminzho，CC BY-SA 4.0 | 2018-04-18 | `hezhou-hakka-roundhouse.jpg/.webp` |
| `gx-hezhou-thermal-vicinity` | Hezhou | 黄姚周边喀斯特山野；仅作为贺州目的地山林氛围参考，明确不是西溪、天沐或任何温泉酒店实景 | [Hills of Huangyao](https://commons.wikimedia.org/wiki/File:Hills_of_Huangyao.jpg)，tak.wing，CC BY-SA 2.0 | 2006-03-06 | `hezhou-huangyao-hills.jpg/.webp` |
| `gx-nanning-qingxiu-banner-2026` | Nanning | 青秀山与城市绿意横幅；真实青秀山区域摄影，不代表三街两巷或任何酒店实景 | [Qingxiu Mt., Nanning banner](https://commons.wikimedia.org/wiki/File:Qingxiu_Mt.,_Nanning_banner.jpg)，归零者，CC BY-SA 4.0 | 2016-01-03 | `nanning-qingxiu-banner.jpg/.webp` |
| `gx-nanning-qingxiu-skyline` | Nanning | 从青秀山远眺南宁天际线；真实城市景观，不代表当前楼宇灯光或能见度 | [Nanning seen from Qingxiu Mountain](https://commons.wikimedia.org/wiki/File:Nanning_seen_from_Qingxiu_Mountain.jpg)，EditQ，CC BY-SA 4.0 | 2022-10-05 | `nanning-qingxiu-skyline.jpg/.webp` |

说明：当前没有找到具备可公开再发布许可的贺州温泉酒店官方实景图，因此温泉酒店卡片只能使用 `thermal-vicinity` 氛围参考或无图降级，不把周边山景称作酒店本体；酒店设施、私汤与充电条件继续以对应预订页和酒店来源记录为准。

## 覆盖与审核说明

- Liuzhou、Chongzuo、Yangshuo、Nanning、Beihai 各有至少 3 条独立城市/区域实景语义记录；三张城市封面分别对应 Chongzuo、Yangshuo、Beihai。
- Chongzuo 的明仕图来源标题明确含“崇左—明仕”，但画面是田园与峰林，不宣传为明仕田园景区内部导览图；德天图分别标明瀑布或游船段。
- Yangshuo 原先两张 1987 年历史图已替换：`gx-yangshuo-river` 为 2010 年遇龙河，`gx-yangshuo-fuli-karst` 为 2014 年兴坪漓江；两者仍是历史实景，不代表 2027 年 1 月天气或植被状态。
- `gx-liuzhou-guyi-bridge` 的稳定 ID 为兼容既有引用而保留，文件对象已改为来源页明确位于柳州市、跨柳江的官塘大桥；不再将其称为古宜桥。
- `gx-beihai-old-street` 来自北海海城区百年老街坐标附近的街景（WGS-84 21.484420, 109.106010），用于老城氛围参考，不等同于当前商户营业状态。
- 南宁香格里拉两张图的 Commons 类别页和文件页均明确标注对应酒店；`gx-hotel-nanning-shangri-la-bedroom` 仅作为实际酒店卧室参考，房型、价格和房态仍以酒店官网/预订页为准。
- Beihai 图多为夏季/雨季海滩实景，不作为 1 月海风、海水温度或实时人流预测。
- 菜式图均是 `dish-reference`，不可用来证明某家餐厅营业、菜单、份量或价格。
- 所有 JPEG/WebP 均在仓库内；无 HTTP 图片依赖，未删除水印或替换原始署名。

## 本地 SHA-256

哈希为 2026-11-28 本地派生文件校验值。

| 文件 | SHA-256 |
|---|---|
| `gx-cover-beihai-sea.jpg` | `00e9c253e0430c0abd92326a5ac778802bd0fa02e1f243a9f5f6f8e22511a5bd` |
| `gx-cover-beihai-sea.webp` | `958702ce548febde55da018425aee7cedb285eef7cae126b6c8259a6c18c6707` |
| `gx-cover-chongzuo-mingshi.jpg` | `cb56dae1eb85f7bd3f702fc20825045c247d3c735b6c39b452ffa0f0c4321235` |
| `gx-cover-chongzuo-mingshi.webp` | `3a9d9fe33d595ac3ea641d342254e3b93ce7ab7c2200630df3f4ec0e700ec4c6` |
| `gx-cover-yangshuo-karst.jpg` | `f2ea4228b6be2e960b35869b84efc0063659a6bc85c07d41902c843fbdb1bdce` |
| `gx-cover-yangshuo-karst.webp` | `bf66bedbda614323c1ad8cb5e2ac2aadecbd0353d8a50b2f49722a78adafc968` |
| `gx-chongzuo-detian-boats.jpg` | `ec230506bff4aa63bb40fb7d5f9fb7875240bb1d22e4b7d1eafc9d7aa3e495e7` |
| `gx-chongzuo-detian-boats.webp` | `c28a2a7b98c62f7c472b0f829a9c81d08c06e439869a299fe7a77b2e88ee612f` |
| `gx-chongzuo-detian-waterfall.jpg` | `6b398280d3902a4e45d8283cb2085100080774f27416a247e31c09cd752665bd` |
| `gx-chongzuo-detian-waterfall.webp` | `460af8939fe45a5472f6f23557ea1641f8c24131eb62c88540d61f52cb8b81d7` |
| `gx-chongzuo-detian-panorama.jpg` | `4e4c232fc4371bacf6c98ecb999be518d86f35ded683ade0839ed94f35905a48` |
| `gx-chongzuo-detian-panorama.webp` | `d0ea9f3d0392859497105c78b0803f2bf4d9bcaddf144bc9054f1d3bb6bfc00c` |
| `gx-beihai-silver-beach-east.jpg` | `c942910629c992fc3a3630a98dec3486150f7661c24382fd8c842dd1e31594e0` |
| `gx-beihai-silver-beach-east.webp` | `3aef2e473c591d86443836d4c5db7da08d63db0ed6face712f41205228a43229` |
| `gx-beihai-yinhai-coast.jpg` | `39a6748b7f3882bd9e4bf92b91f2b31ac3ca0822515053681b68dae5c0315ba3` |
| `gx-beihai-yinhai-coast.webp` | `d1dbb9c18e5ba0b6a98ef28e52e284b3956ef5fe996d48c697927924b0aee8af` |
| `gx-beihai-silver-beach-mid.jpg` | `5250356e02d0ca533dd9ab9b8cf28157e842d2ef29cc1cc88d5c6aae8872456a` |
| `gx-beihai-silver-beach-mid.webp` | `b8625e252de04b9659e958329f1a81e5eb20ec2764650950875127fa8ef59583` |
| `gx-liuzhou-city-panorama.jpg` | `7fd8e8704b39be9eeb449bd1a1461d58b61c989b3b0dbd2b8be66edf1d4990f8` |
| `gx-liuzhou-city-panorama.webp` | `bfe24a99badd581170927610920b8b3165689ea8e8d086bcf558eb31217618d7` |
| `gx-liuzhou-guyi-bridge.jpg` | `0dbd880bf0b3a6cbf440552a600b0b528868384b8b45f6bc23e4e85ce3ce17e7` |
| `gx-liuzhou-guyi-bridge.webp` | `0358783ac5878623f683294619988250acc20ec7130ea0e57b6e930ce9a378d8` |
| `gx-liuzhou-luosifen.jpg` | `45d9b33c739facbcd18babf57ab2f9f331ee97b15d3aea5315e71c1085c24d74` |
| `gx-liuzhou-luosifen.webp` | `cfdc34241af5f429ff792f6bec171d8bb19cc578d6887f1363d632abf7fbe529` |
| `gx-nanning-laoyoufen.jpg` | `845bc1a9adb8fe1d013e0f09615ef80e01dab5086ce3ced2c5e471b1a4d8965c` |
| `gx-nanning-laoyoufen.webp` | `cd04414862dd3b55a46eb06252b629245d8e0a48cf65c0fe30a79788575601db` |
| `gx-liuzhou-night.jpg` | `c6a0fb3671af59d946c235dd79f2360d58fc54b392665853df1c1deff5b88eb4` |
| `gx-liuzhou-night.webp` | `800dac06c8cd3a74ff79a04892a81581e0da99bd45537ed643321e19844da78a` |
| `gx-nanning-confucian-qingxiu.jpg` | `a11948b7552b569b088411ee0ac15fc7bdcb57a218cf0d4352cc65f36956fa12` |
| `gx-nanning-confucian-qingxiu.webp` | `1f67e7e54a8b3dcc29e84da57f5d3222067b658f85a022a9ab48a929364a3315` |
| `gx-hotel-nanning-shangri-la-bedroom.jpg` | `7cb4b4714113e8afa03946ceb1f672015369f01ff7ca774d1d3ad21e9258b536` |
| `gx-hotel-nanning-shangri-la-bedroom.webp` | `7613e1b01d4497fb57b99c71c01b9745ac3f0fcb36ad530edfa238c7cb70b31f` |
| `gx-hotel-nanning-shangri-la-exterior.jpg` | `ef6e7fa5432e3aaccd5f9ee078c192139f7a033ed30634a7cd5d7b705ec9aa16` |
| `gx-hotel-nanning-shangri-la-exterior.webp` | `89fb78ffc63fdc5029b705aada6d9f4b1ee30a7af880c70986d96f0da9fd5c2c` |
| `gx-nanning-old-city-wall.jpg` | `39c7fa6e2258aa8b608660187f2408e7afc0d07b839a57165715135627861fbd` |
| `gx-nanning-old-city-wall.webp` | `9b2bd6d750cbf1ba39df84f804341f4e8d21af44099de85cfb22020bdb93f713` |
| `gx-nanning-qingxiu-view.jpg` | `95f1a5652cc79ed7a08748d91bb33fec494526b2e179638c32ccd4565382dce0` |
| `gx-nanning-qingxiu-view.webp` | `28a7062ac5cc84c37a83c46660c735ef7fae47f53a0f92a1881078df78de6a1f` |
| `gx-yangshuo-beer-fish.jpg` | `459afbb5f976b9dac270d77c2da7dcef670fc03506807982d83501030e546c16` |
| `gx-yangshuo-beer-fish.webp` | `5977e7ad679b3bd14d73350ebaee0eecefe2f1feead58dc8e0fbbdd32f501c64` |
| `gx-yangshuo-fuli-karst.jpg` | `6d90736e49995360eb6c3a9800390d3bbb5714e48e284ba35e09d2457e333a71` |
| `gx-yangshuo-fuli-karst.webp` | `f95688f4e4c68f51b8f96e18c74b7533a0443e0a3ded28b85ae3a9471fb88041` |
| `gx-yangshuo-river.jpg` | `71ee8b3023e61c1de7f8b8a71e772d5e087b159d4564d868a48f06eea6697d94` |
| `gx-yangshuo-river.webp` | `60c7433e8831d9af9d78b1387718a786fc04e1358fdc5152cc8805b539796ef9` |
| `gx-yangshuo-li-river.jpg` | `5b9ec469d546f6778a0fe13903bc12f0dc15f87a9147e83190827e5dfd0b17f1` |
| `gx-yangshuo-li-river.webp` | `8e1db52421ffcf3e8d2f54e273e61ca4931d2ed4d5b61187c19c46c724548ca7` |
| `gx-beihai-old-street.jpg` | `68913282604298368a1f010126010cdf7c28bc905a43612b3772624b6c14bf9e` |
| `gx-beihai-old-street.webp` | `1dd34a683ca2086ba641a72bf83c2ad56c7f8bc8eedba3ebbf3e7798a551c04b` |
| `hezhou-huangyao-gate.jpg` | `431818c34a1619badad63dc54d7f7c56ab023998ed88869ac910598f1af534fe` |
| `hezhou-huangyao-gate.webp` | `76c5384e89bf024d37280b08a5b0b406ff870b998448fcf733da85837a7226d9` |
| `hezhou-huangyao-houses.jpg` | `1326f75333da2a27296d2625ba21a6b22ef1ff86e76a716eef48ed19bf51ae36` |
| `hezhou-huangyao-houses.webp` | `90d1e87807cff85f53dd431a5619e20f3f3ca7fbc77d2bc2f48400cab1b78cea` |
| `hezhou-hakka-roundhouse.jpg` | `52500b716015a50f060ff2726faddac2f3dbf7e03d98387e73a3b6cca790edee` |
| `hezhou-hakka-roundhouse.webp` | `a2180da49f01dc6172f28da2e8710331dd19332e818abc96154eda83b87709aa` |
| `hezhou-huangyao-hills.jpg` | `d7b2d639abfffefe5ce5ebb921012738b87330a1ed320a0f1accfa6b83f4a976` |
| `hezhou-huangyao-hills.webp` | `29297ea61bbcbe53acc36cf4ed3809c615359ccce7879383c38c2049df11ba88` |
| `nanning-qingxiu-banner.jpg` | `e4d38418c2ba3e3eb65298f6a6e787234ef9e1fbadd5d02252210763696ec56a` |
| `nanning-qingxiu-banner.webp` | `2051a8c548980d864b189a722ff4202c6d337762f0cb614ff050e47d2b7537ec` |
| `nanning-qingxiu-skyline.jpg` | `a9e2c229d65766460ff1b660cb84dc599a93f30394e5dfcf2b636d9c6e510808` |
| `nanning-qingxiu-skyline.webp` | `799e8cb5f4b5f3db2d83b486f7121cebab62f1d05842959df42f50a4c68e7aa3` |
