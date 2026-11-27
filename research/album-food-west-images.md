# 昆明与大理美食图片投影记录

查询/整理日期：2026-11-27
适用数据：`data/album-food-west.json` 当前 12 条（昆明 6、大理 6）
投影清单：`data/album-west-upgrade-media.json`

## 使用边界

本次新增 1 张西部专用图片：`assets/images/album-west/food-dali-roasted-pork-shuanglang.jpg`。其余 `assignments[*].photoId` 来自已审核的 `data/album-media.json`、`data/album-place-media.json`、`data/images.json` 或 `data/album-upgrade-media.json`。前端需要沿 `photoId` 查回原媒体记录，或直接读取本清单的新增 photo 记录，并保留作者、许可、来源、拍摄季节与原始说明。

有两类展示语义：

- `dish-reference`：只说明菜式类别或摆盘参考，不说明具体餐厅实拍、当前菜单、份量、供应或价格。
- `atmosphere-reference`：只说明城市/片区旅行氛围，不能说明餐厅门头、室内、座位或营业状态。

因此，餐厅卡片仍应以地址、来源页和临行前营业核验为准，不能把图片当作预订或现状证据。

## 昆明

| 食物 ID | 使用媒体 | 语义 | 备注 |
|---|---|---|---|
| `food-kunming-jianxinyuan-baoshan` | `upgrade-food-kunming-crossing-noodles` | 菜式参考 | 过桥米线来源图不是建新园宝善街店实拍。 |
| `food-kunming-fuzhaolou-jinjiang` | `upgrade-food-kunming-steam-pot-chicken` | 菜式参考 | 汽锅鸡来源图不是福照楼锦江店实拍。 |
| `food-kunming-cuimanlong` | `album-day-kunming-cuihu` | 翠湖氛围参考 | 使用翠湖真实风景；不再使用泛化的普通蒸包图冒充破酥包。 |
| `food-kunming-de-sijia` | `album-day-kunming-dawn` | 城区氛围参考 | 昆明城市日常，不是德四家门店或傣味菜实拍。 |
| `food-kunming-cui-fu` | `album-day-kunming-cuihu` | 翠湖氛围参考 | 只做翠湖片区氛围，不证明翠府门店环境。 |
| `food-kunming-juncai` | `upgrade-food-kunming-juncai-mushroom-pot` | 菜式参考 | Hhhlx 摄于 2023-07，CC BY 4.0；文件为 `assets/images/album-upgrade/ref-kunming-mushroom-pot.webp`（并有 JPEG 兼容文件）。不代表菌彩翠湖店实拍，也不保证 2027 年 1 月鲜菌。 |

菌锅照片来源：<https://commons.wikimedia.org/wiki/File:Mushroom_hot_pot_in_Yunnan.jpg>。原媒体记录已列作者 Hhhlx、CC BY 4.0、拍摄季节 2023-07；本投影不重复复制来源字段。

## 大理

| 食物 ID | 使用媒体 | 语义 | 备注 |
|---|---|---|---|
| `food-dali-yangji-rushan` | `upgrade-food-dali-rushan` | 菜式参考 | **本次投影唯一绑定目标是杨记乳扇·雕梅。** 不得沿旧媒体记录的历史 `objectId=food-dali-meizijing` 反向回填梅子井。来源图仍不是杨记门店实拍。 |
| `food-dali-meizijing` | `west-food-dali-roasted-pork-shuanglang` | 菜单变体参考 | 白族风味烤五花肉原图实拍于双廊 Story Restaurant；不是梅子井酒家实拍，不能证明当前烤肉/扣肉菜单。 |
| `food-dali-duangongzi` | `album-day-dali-old-town` | 古城氛围参考 | 使用大理古城与苍山真实风景，不是段公子门店或云南菜实拍。 |
| `food-dali-zaihuishou` | `album-day-dali-old-town` | 古城街巷参考 | 已替换洱海公园泛景；不是再回首人民路店的凉鸡米线实拍。 |
| `food-dali-shanhaihui` | `album-day-dali-cangshan` | 古城周边景观参考 | 已替换喜洲喜林苑异地照片；不是山海汇古城总店门店或菜品实拍。 |
| `food-dali-songmeiyuan` | `album-day-dali-old-town` | 古城街巷参考 | 已替换双廊异地照片；不是松梅园食坊文献楼店门店或白族菜实拍。 |

新增烤肉来源：<https://commons.wikimedia.org/wiki/File:Bai_ethnic_style_roasted_pork_at_Shuanglang_(20200123121933).jpg>。Wikimedia 页面标注作者 N509FZ、CC BY-SA 4.0，原图拍摄于 2020-01-23，地点描述为 Shuanglang Story Restaurant；本地化图片仅做 1599×1066 的网页压缩，不改变来源与许可。

## 核验结果

- 12/12 个当前西部美食 ID 有且只有一个投影。
- `upgrade-food-dali-rushan` 在本清单只映射到 `food-dali-yangji-rushan`；旧总清单中的历史对象字段不在本次范围内，不应被前端当作本投影的绑定关系。
- `food-kunming-juncai` 使用真实云南菌锅菜式参考图，已标注 2023 年 7 月拍摄和非 2027 年 1 月供应保证。
- `food-kunming-cuimanlong` 使用翠湖真实风景，普通蒸包旧图不再作为其投影。
- `food-dali-meizijing` 新增白族风味烤五花肉菜单变体参考，并明确不是梅子井实拍。
- 大理古城餐厅不再使用喜洲、双廊或洱海公园作为门店邻近证据；现改用古城/苍山周边真实风景，并在文案中明确“氛围参考”。
- 其余没有找到可同时证明“具体门店 + 具体菜品 + 可公开再发布”的照片，均采用有准确说明的城市/片区氛围参考，不冒充餐厅实拍。

### 同片区街景补充

以下照片均于 2026-11-27 下载，裁切至 16:10 并压缩成 1280×800 的 JPEG 和 WebP。许可均为 CC BY-SA 4.0。

| 卡片 | 实际画面 | 拍摄月份 | 作者和来源 |
|---|---|---|---|
| 翠府 | 翠湖夏日水岸 | 2025-08 | [Zhangzhugang](https://commons.wikimedia.org/wiki/File:Kunming_Cuihu_20250804_154009.jpg) |
| 翠满珑翠湖店 | 翠湖东南岸 | 2024-02 | [N509FZ](https://commons.wikimedia.org/wiki/File:Southeast_part_of_Cuihu_Park,_Kunming_(20240214122512).jpg) |
| 再回首人民路一店 | 大理古城人民路 | 2019-07 | [瑞丽江的河水](https://commons.wikimedia.org/wiki/File:大理古城人民路01.jpg) |
| 松梅园文献楼店 | 大理古城南门 | 2026-02 | [ShuQizhe](https://commons.wikimedia.org/wiki/File:Dali_Ancient_Town_20260220-7.jpg) |
| 段公子 | 大理古城街巷 | 2026-02 | [Ngguls](https://commons.wikimedia.org/wiki/File:20260223_Dali_Old_Town_01.jpg) |
