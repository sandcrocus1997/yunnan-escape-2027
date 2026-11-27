# 图像资产登记

查询记录：2026-11-27。页面上线前逐项复查来源页、许可和远程资源可达性。当前图片采用 Wikimedia Commons 的公开文件原图 URL，`data/images.json` 中的 `src` 与 `jpeg` 是事实来源地址，不代表已经本地化。站点代码需要提供加载失败占位和来源页入口。

| ID | 对象 | 来源页 | 作者 | 许可 | 拍摄时间 | 资产状态 | 使用说明 |
|---|---|---|---|---|---|---|---|
| hero | 昆明滇池东岸望西山 | [20260222 Kunming Dianchi Lake](https://commons.wikimedia.org/wiki/File:20260222_Kunming_Dianchi_Lake,_looking_at_the_West_Mountain_from_the_East_Bank.jpg) | Ngguls | CC BY-SA 4.0 | 2026-02 | 已下载 JPEG/WebP | `assets/images/hero.jpg` 与 `hero.webp`，适合作为首页首图；上线时署名和相同方式共享 |
| kunming-city | 昆明城市 | [Kunming City](https://commons.wikimedia.org/wiki/File:Kunming_City.jpg) | JTren2006 | CC BY-SA 4.0 | 2025-03 | 已下载 JPEG/WebP | `assets/images/kunming-city.jpg` 与 `kunming-city.webp`，上线时署名和相同方式共享 |
| dali-erhai | 大理洱海 | [Erhai Lake Dali 01](https://commons.wikimedia.org/wiki/File:Erhai_Lake_Dali_01.JPG) | Brücke-Osteuropa | Public domain | 2009-11 | 已下载 JPEG | `assets/images/dali-erhai.jpg`，仍保留来源页 |
| tengchong-rehai | 腾冲热海 | [Rehai 23](https://commons.wikimedia.org/wiki/File:Rehai_23.jpg) | STW932 | CC BY-SA 4.0 | 2022-08 | 已下载 JPEG | `assets/images/tengchong-rehai.jpg`，非冬季照片，页面标注拍摄季节 |
| lijiang-old-town | 丽江古城 | [Lijiang, Yunnan](https://commons.wikimedia.org/wiki/File:Lijiang,_Yunnan.jpg) | 钉钉 | CC BY-SA 4.0 | 2015-01 | 已下载 JPEG | `assets/images/lijiang-old-town.jpg`，月份接近目标季节 |
| shangrila-old-town | 香格里拉 | [Shangri-La, Yunnan](https://commons.wikimedia.org/wiki/File:Shangri-La,_Yunnan_(21168192526).jpg) | Luca Casartelli | CC BY-SA 2.0 | 2015-08 | 已下载 JPEG | `assets/images/shangrila-old-town.jpg`，不能代表 1 月积雪或实时天气 |
| xishuangbanna-tropical | 西双版纳 | [Xishuangbanna, China](https://commons.wikimedia.org/wiki/File:Xishuangbanna,_China.jpg) | Tim Wang | CC BY-SA 2.0 | 2009-03 | 已下载 JPEG | `assets/images/xishuangbanna-tropical.jpg`，不宣称为冬季即时状态 |
| puer-city | 普洱城市 | [普洱市](https://commons.wikimedia.org/wiki/File:普洱市.jpg) | 維基小霸王 | CC BY-SA 4.0 | 2022-02 | 已下载 JPEG | `assets/images/puer-city.jpg`，拍摄于航班上，属于普洱市区景观 |
| mangshi-moon | 芒市乡村 | [Moon seen at Mangshi](https://commons.wikimedia.org/wiki/File:Moon_seen_at_Mangshi,_Yunnan,_China.jpg) | Janinga Chang | CC BY-SA 4.0 | 2023-11 | 已下载 JPEG | `assets/images/mangshi-moon.jpg`，真实芒市乡村月色 |
| jianshui-shuanlong | 建水近郊 | [Yunnan countryside](https://commons.wikimedia.org/wiki/File:Yunnan_countryside_(49074743662).jpg) | madras91 | CC BY 2.0 | 2019-11 | 已下载 JPEG | `assets/images/jianshui-shuanlong.jpg`，Commons 说明为建水附近双龙桥 |

## 许可执行

- CC BY 资产在页面或来源页提供作者、来源页和许可链接，并注明裁剪或压缩。
- CC BY-SA 资产在公开仓库中保持相同方式共享兼容的许可说明。站点中的图像元数据和本登记同时随项目发布。
- 公共领域资产仍保留来源和作者，便于追溯。
- 酒店房间、酒店景观、餐厅菜品和景区官方宣传照不能由这些通用目的地照片替代。只有在单独取得转载依据后才加入对应实体卡片。
- 当前候选目的地照片均已下载为 `assets/images/*.jpg`，并以 `sips -Z 2200` 限制长边，保留来源页和许可记录。WebP 转码因当前系统编码器不可用而未完成，后续可在构建机使用支持 WebP 的工具生成派生文件。页面仍需显示来源入口和资源失败占位。

## 访问与展示

使用 `<img>` 的 `alt`、`loading="lazy"` 和 `decoding="async"`。首屏 hero 使用 `fetchpriority="high"`。图片不作为唯一信息来源，所有内容卡片保留文字、来源页和季节标记。

## 本地文件校验

2026-11-27 使用 SHA-256 校验下载后的 JPEG。`hero.jpg` 与 `kunming-city.jpg` 是同一来源的两个语义 ID。

| 文件 | SHA-256 |
|---|---|
| hero.jpg / kunming-city.jpg | `950e9cc7d150aa0078c8d206502e387fbb43624e4dc93271f1916f61f7868bb3` |
| dali-erhai.jpg | `44778157d7b98f76609fee6e51d0e05f02cf79b5cd7467a6ae6ce048aeaeb0c8` |
| tengchong-rehai.jpg | `e3389a5aa71b658d336100dcb06a588e0c124ab7d20ea80478071ba475469f5a` |
| lijiang-old-town.jpg | `837be5a8fcfd100c9dc252a9f8b645ad3b167794aa29f3cf222613fb09c4d093` |
| shangrila-old-town.jpg | `11dca99b8890cbf120a5a6399e3f65015c6dfc2aac3b3e8dc1ddfc8f817ba052` |
| xishuangbanna-tropical.jpg | `3eb0e463a7aa4f7ccdcff01c2459f925a192dc7956cd675fa3e4f2dffbcf3b45` |
| puer-city.jpg | `3c8a55335dc0564952bb8d869f403efb9e1973cdde45b9bd6209f1c4d2c6f7a0` |
| mangshi-moon.jpg | `c54b9888f2175e5ffb72b9d061a35fe97a64b3ae2e8b10667b6e9a56abca087f` |
| jianshui-shuanlong.jpg | `aae40f844504a88d5cbeca3eae24b3d02314fb86891bb21effdb9b83fe5e8775` |
