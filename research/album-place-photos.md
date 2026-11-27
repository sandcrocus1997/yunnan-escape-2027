# 住宿与美食图像核验记录

核实日期：2026-11-27。

本相册只使用已随仓库保存并有 Commons 文件页与许可证记录的图像。酒店图目前只收录一张能对应到真实酒店外观的照片。其余酒店暂不使用未明确授权的官网图库或平台图片。菜品图全部标为“菜式参考图”，不暗示照片拍摄于推荐门店。

## 已收录

- `hotel-kunming-intercontinental-exterior` 对应 `hotel-kunming-intercontinental`。Commons 文件页显示作者 N509FZ、CC BY-SA 4.0，照片角色为酒店外观。不能用来推断房型、湖景、当前设施或房态。
- `hotel-kunming-crowne-plaza-exterior` 对应 `hotel-kunming-crowne-plaza`。Commons 文件页对应昆明中心皇冠假日酒店，作者 N509FZ、CC BY-SA 4.0；照片只用于真实物业外观，不代表房型、景观、房态或当前设施。
- `album-dali-erhai` 对应洱海景观体验。作者 Brücke-Osteuropa，公共领域，拍摄于 2009 年 11 月。不能用来表示 2027 年天气或当前水位。
- `album-tengchong-rehai` 对应腾冲热海地热景观。作者 STW932，CC BY-SA 4.0，拍摄于 2022 年 8 月。不能用来表示玛御谷酒店私汤。
- 旧版纳耕地照片只留在原始 `data/images.json`。新版封面使用 2025 年 12 月拍摄的热带植物园雨林步道，见 `research/album-image-registry.md`。
- `album-kunming-crossing-noodles`、`album-tengchong-dajiujia`、`album-kunming-fuzhaolou-steam-pot-chicken`、`album-kunming-fuzhaolou-qiguoji`、`album-xishuangbanna-manfeilong-pineapple-rice`、`album-xishuangbanna-dai-barbecue` 为有明确 Commons 授权的菜式参考图。页面必须保留“菜式参考图”说明；汽锅鸡及菠萝饭均明确标注来源地点不是推荐门店。

## 排除规则

- 没有明确许可的酒店房间、餐厅现场和平台图片不进入公开仓库。
- 不把酒店品牌官网图库视为自动可转载。
- 不把菜式参考图标成具体门店实拍。
- `food-xishuangbanna-insects` 属于昆虫菜照片，当前相册不推荐使用，前端应从候选媒体过滤掉该 ID。
- 大理乳扇照片不再绑定 `food-dali-meizijing`；梅子井酒家来源记录未证明该门店提供照片中的乳扇，后续如需保留应绑定单独的乳扇摊位/餐饮记录。

## 画册版复核

- 昆明汽锅鸡使用成品菜式图，同时保留摄影者与许可。重编码后提供 JPEG、WebP。景洪菠萝饭采用在昆明傣家摊位拍摄的同类菜式图，页面用“菜式参考”说明。
- 大理喜林苑·杨品相宅的地址及大床房参考价由[喜林苑官方页面](https://zh.linden-centre.com/index.php?a=show&c=index&catid=78&id=14&m=content)核对。图片是[杨品相宅入口](https://commons.wikimedia.org/wiki/File:Exterior_entrance_to_the_Linden_Centre.JPG)，用于地点卡片和喜洲当日的图文说明。
- 和顺花大门古民居地址由[场所记录](https://cn.tripadvisor.com/Hotel_Review-g1203543-d1742616-Reviews-Huadamen_Hostel-Tengchong_County_Yunnan.html)和[携程地点页](https://m.antianbaoche.com/html5/hotel/hoteldetail/1210300.html)交叉核对。使用 [oldhouse.yin 的 2003 年外观照片](https://commons.wikimedia.org/wiki/File:Huadamen_Hostel_(Heshun,_Tengchong_County,_Yunnan).jpg)，长边缩为 1500px，CC BY-SA 3.0，页面保留拍摄年份，无当前客房和私汤设施主张。
- 大理烤乳扇配给[杨记乳扇·雕梅](https://gs.ctrip.com/html5/you/foods/fooddetail/1445616/121105308.html)，复用原资料中确认为烤乳扇的菜式图。原梅子井酒家的资料保留。
