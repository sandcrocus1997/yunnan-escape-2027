# 图像资产登记

查询记录：2026-11-27。页面上线前逐项复查来源页、许可和远程资源可达性。当前图片均已从 Wikimedia Commons 下载并在仓库内保存 JPEG 与 WebP 派生文件；`data/images.json` 中的 `src` 指向 WebP，`jpeg` 指向兼容回退文件。来源页仍作为署名、许可和季节信息的依据，站点代码需保留来源页入口与加载失败占位。

| ID | 对象 | 来源页 | 作者 | 许可 | 拍摄时间 | 资产状态 | 使用说明 |
|---|---|---|---|---|---|---|---|
| hero | 昆明滇池东岸望西山 | [20260222 Kunming Dianchi Lake](https://commons.wikimedia.org/wiki/File:20260222_Kunming_Dianchi_Lake,_looking_at_the_West_Mountain_from_the_East_Bank.jpg) | Ngguls | CC BY-SA 4.0 | 2026-02 | 已下载 JPEG/WebP | `assets/images/hero.jpg` 与 `hero.webp`，适合作为首页首图；上线时署名和相同方式共享 |
| kunming-city | 昆明城市 | [Kunming City](https://commons.wikimedia.org/wiki/File:Kunming_City.jpg) | JTren2006 | CC BY-SA 4.0 | 2025-03 | 已下载 JPEG/WebP | `assets/images/kunming-city.jpg` 与 `kunming-city.webp`，上线时署名和相同方式共享 |
| hotel-kunming-intercontinental-exterior | 昆明洲际酒店外观 | [InterContinental Kunming Hotel (20180212190002)](https://commons.wikimedia.org/wiki/File:InterContinental_Kunming_Hotel_(20180212190002).jpg) | N509FZ | CC BY-SA 4.0 | 2018-02 | 已下载 JPEG/WebP | `objectId=hotel-kunming-intercontinental`；仅代表酒店外观，不代表具体房型、房态或当前设施 |
| dali-erhai | 大理洱海 | [Erhai Lake Dali 01](https://commons.wikimedia.org/wiki/File:Erhai_Lake_Dali_01.JPG) | Brücke-Osteuropa | Public domain | 2009-11 | 已下载 JPEG/WebP | `assets/images/dali-erhai.*`，仍保留来源页 |
| tengchong-rehai | 腾冲热海 | [Rehai 23](https://commons.wikimedia.org/wiki/File:Rehai_23.jpg) | STW932 | CC BY-SA 4.0 | 2022-08 | 已下载 JPEG/WebP | `assets/images/tengchong-rehai.*`，非冬季照片，页面标注拍摄季节 |
| lijiang-old-town | 丽江古城 | [Lijiang, Yunnan](https://commons.wikimedia.org/wiki/File:Lijiang,_Yunnan.jpg) | 钉钉 | CC BY-SA 4.0 | 2015-01 | 已下载 JPEG/WebP | `assets/images/lijiang-old-town.*`，月份接近目标季节 |
| shangrila-old-town | 香格里拉 | [Shangri-La, Yunnan](https://commons.wikimedia.org/wiki/File:Shangri-La,_Yunnan_(21168192526).jpg) | Luca Casartelli | CC BY-SA 2.0 | 2015-08 | 已下载 JPEG/WebP | `assets/images/shangrila-old-town.*`，不能代表 1 月积雪或实时天气 |
| xishuangbanna-tropical | 西双版纳山地耕地 | [Xishuangbanna, China](https://commons.wikimedia.org/wiki/File:Xishuangbanna,_China.jpg) | Tim Wang | CC BY-SA 2.0 | 2009-03 | 已下载 JPEG/WebP | `assets/images/xishuangbanna-tropical.*`；可见山地梯田/耕地纹理，不宣称为热带雨林、植物园或冬季即时状态 |
| puer-city | 普洱城市 | [普洱市](https://commons.wikimedia.org/wiki/File:普洱市.jpg) | 維基小霸王 | CC BY-SA 4.0 | 2022-02 | 已下载 JPEG/WebP | `assets/images/puer-city.*`，拍摄于航班上，属于普洱市区景观 |
| mangshi-moon | 芒市乡村 | [Moon seen at Mangshi](https://commons.wikimedia.org/wiki/File:Moon_seen_at_Mangshi,_Yunnan,_China.jpg) | Janinga Chang | CC BY-SA 4.0 | 2023-11 | 已下载 JPEG/WebP | `assets/images/mangshi-moon.*`，真实芒市乡村月色 |
| jianshui-shuanlong | 建水近郊 | [Yunnan countryside](https://commons.wikimedia.org/wiki/File:Yunnan_countryside_(49074743662).jpg) | madras91 | CC BY 2.0 | 2019-11 | 已下载 JPEG/WebP | `assets/images/jianshui-shuanlong.*`，Commons 说明为建水附近双龙桥 |
| food-crossing-noodles | 云南过桥米线 | [云南过桥米线](https://commons.wikimedia.org/wiki/File:云南过桥米线.jpg) | Liuxingy | CC BY-SA 4.0 | 2023-07 | 已下载 JPEG/WebP | `assets/images/food-crossing-noodles.*`；菜品示意图，不代表具体餐厅或当前售价 |
| food-rushan | 大理乳扇 | [Dali Rushan](https://commons.wikimedia.org/wiki/File:Dali_Rushan.jpg) | rduta | CC BY 2.0 | 2008-10 | 已下载 JPEG/WebP | `assets/images/food-rushan.*`；菜品示意图，不代表具体餐厅或当前售价 |
| food-dajiujia | 腾冲大救驾 | [腾冲大救驾](https://commons.wikimedia.org/wiki/File:腾冲大救驾_-_2023-08-02.jpg) | 瑞丽江的河水 | CC BY-SA 4.0 | 2023-08 | 已下载 JPEG/WebP | `assets/images/food-dajiujia.*`；菜品示意图，不代表具体餐厅或当前售价 |
| food-xishuangbanna-insects | 景洪夜市烤昆虫串 | [景洪湄公河星光夜市之烤昆虫串](https://commons.wikimedia.org/wiki/File:景洪_湄公河星光夜市之烤昆虫串_03.jpg) | Liuxingy | CC BY-SA 4.0 | 2025-01 | 已下载 JPEG/WebP | `assets/images/food-xishuangbanna-insects.*`；菜品示意图，不代表具体摊位、当前营业或售价 |

## 许可执行

- CC BY 资产在页面或来源页提供作者、来源页和许可链接，并注明裁剪或压缩。
- CC BY-SA 资产在公开仓库中保持相同方式共享兼容的许可说明。站点中的图像元数据和本登记同时随项目发布。
- 公共领域资产仍保留来源和作者，便于追溯。
- 酒店房间、酒店景观、餐厅菜品和景区官方宣传照不能由这些通用目的地照片替代。只有在单独取得转载依据后才加入对应实体卡片。
- 当前候选目的地和食物照片均已下载为 `assets/images/*.jpg`，并通过 `sips` 与 `sharp-cli` 限制长边、压缩并生成 WebP 派生文件。JPEG 用于兼容回退，WebP 用于现代移动浏览器；页面仍需显示来源入口和资源失败占位。

## 访问与展示

使用 `<img>` 的 `alt`、`loading="lazy"` 和 `decoding="async"`。首屏 hero 使用 `fetchpriority="high"`。图片不作为唯一信息来源，所有内容卡片保留文字、来源页和季节标记。

## 本地文件校验

2026-11-27 使用 SHA-256 校验仓库内的 JPEG/WebP 派生文件。`hero.jpg` 与 `kunming-city.jpg` 是不同来源的两个昆明语义 ID。

| 文件 | SHA-256 |
|---|---|
| hero.jpg | `3a5c5a92e449a19be7ab19ef3cd203199479ce2f6f5a33509dded8a2ccc3a8a1` |
| hero.webp | `2f8ef6c83cc57257bf091dfdf0038dd6f38ee98c339d19e1c73c5ae61bc9b0e5` |
| kunming-city.jpg | `15aa7cc84cc2bc0631ad7e5acecc14e039374582a8c4c05705668221dc4c610e` |
| kunming-city.webp | `66d2a64ddef742ffaf92dd17ac2a94995f95bad7cb606edd0bf45386e07b5c9c` |
| hotel-kunming-intercontinental.jpg | `2cc544e2e8c557c13edfbb5cec5508d1a9881c528cf85f7cabe4733568501d6b` |
| hotel-kunming-intercontinental.webp | `4508dc2dd2dbe32d2e601714e45d52c3168df1964bfcc4efeec1aae0aff61cdc` |
| dali-erhai.jpg | `05ccccf03842b2906fdd371a27c1e481e889824877e271d66044e5932876c16d` |
| dali-erhai.webp | `0acae5cce4657deebc1fbff7e710bb260d6b4b841562431968a84f49821d07ef` |
| tengchong-rehai.jpg | `4164d7d2f37340094e72984dd3ebb763c6983cabd72e74b50a50cce060e740b2` |
| tengchong-rehai.webp | `3ec8485bf8732288f190a2c91251ebadfc89858349d6745b5411e6c2003ac930` |
| lijiang-old-town.jpg | `8e206b4f2dd4aab5f2bd84b69b5eb7768ebc1ff318f0e5d7b709c25e76f65ff1` |
| lijiang-old-town.webp | `1e4f9faa357f8a35aa3f7add3f52ef526c12c50cef8f19556c9d4a9173d5a663` |
| shangrila-old-town.jpg | `8b7230d2095685428bff2f2a091fc0b5e5f495839a8fe33620d73263558b64b5` |
| shangrila-old-town.webp | `63e3f380a7c235237e31423b77c71bb87cbb9f55cd1ede43deaf07db7a8e5773` |
| xishuangbanna-tropical.jpg | `f89f6bb03885f3d5d1f420e53d78eb772042aa7b32316c8e03b65b33d2ea12c8` |
| xishuangbanna-tropical.webp | `a0360341ef267add118f6dba873c2b36b68f01589ff07879012d4418003f0981` |
| puer-city.jpg | `2b1f521bed055158d68090bfb6f15004964e6f0d3f95d6b17e7b81226c0ac11f` |
| puer-city.webp | `b7e6853f75bd38fba512c87e690ae8313635a847df5b78f8228d6a199a053bc7` |
| mangshi-moon.jpg | `a9dafa729fe50bc6df40dfcc36000448f25139018de9d31a2d0ab9e3b38dcf8f` |
| mangshi-moon.webp | `20352854054a9ea48db176df497da3c6bffa994afb1ab228a26bc82afec3fc96` |
| jianshui-shuanlong.jpg | `4f36bb6cba2afade9979fb97fb84dd65f0cc2fa0daaf2ee3f47f13583b88ca4f` |
| jianshui-shuanlong.webp | `46d78d68a8d24f8f7a8fe2c3f3eb36b5e144607acd95083b9b9b99ed28677492` |
| food-crossing-noodles.jpg | `98bb91c2d5fc17d7a2174b9f9f086ee2732b7fd1c0d8079cae0c7fb2f1769eb2` |
| food-crossing-noodles.webp | `7ad71e99b14aa4a174d95da9fcd0b94fe2565df6f4ae78b137d84391df546f38` |
| food-rushan.jpg | `441d218d8ed4b8423c1f9cfe28070cc34f7a503d1fb2f8fc9626b0028ac7a3b9` |
| food-rushan.webp | `fa6b29fa141bad961897cc20a5d9b31aa1f54648c404fcff34c50be9badb7057` |
| food-dajiujia.jpg | `144ef6e69c0d61bcc269b9cd843d1343bd2208b5728f2b4fc23be29650d87dc2` |
| food-dajiujia.webp | `0ecb2db5f7f78f4f46bc7dbc8e9d97c224c65c541238929f0a251c84dfaf78d8` |
| food-xishuangbanna-insects.jpg | `d3e881f605fb749f70f6cb9542260e63647c7880115f7f5cde4d3829a2c80abf` |
| food-xishuangbanna-insects.webp | `52f590f1ec389d247173c4db9527ba3f7638e50d4a5d0563918ed9a060fe5aa1` |
