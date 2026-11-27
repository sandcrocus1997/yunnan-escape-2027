# Yunnan Escape 2027

**山野、烟火与慢时光** · 我们的云南双城度假计划

从揭阳飞昆明。三套第二城方案分别为大理、腾冲、西双版纳。2027 年 1 月 16 日出发，默认 8 天 7 晚，可切换 7 或 9 天。站点以微信内阅读为主，提供候选城市评分、逐日行程、住宿和美食选择、预算、地图和旅行准备。

[打开旅行网站](https://sandcrocus1997.github.io/yunnan-escape-2027/) · [准备与资料下载](https://sandcrocus1997.github.io/yunnan-escape-2027/#/sources)

## 使用方式

- 比较三套方案。切换 7／8／9 天后，返程日期、住宿晚数和估算成本随行程调整。
- 收藏酒店、美食、景点和体验。通过心愿页生成分享链接，接收方预览并添加到双方对比。分享是偏好快照，任何得到链接的人均可查看其中的选择。
- 个人备注、预算覆盖、准备和完成状态存在当前浏览器。JSON 备份可含个人备注，请自行保管。清理微信缓存或换手机前可先导出。
- 通过站内打印页打印或生成 PDF。`deliverables/` 提供备用离线 HTML、打印和分享资料。当前票价、班次、房态、营业及天气须在出发前复核。

## 本地开发与校验

```sh
npm ci
npx playwright install chromium webkit
npm run dev
npm test
node --test tests/core.test.mjs tests/data.test.mjs
node tests/flows.mjs
```

## 内容维护

| 更新内容 | 修改入口 |
|---|---|
| 航班、车次和查询窗口 | `data/transport.json` 和 `research/transport_research.md` |
| 酒店、餐厅、景点与价格 | `data/hotels.json`、`data/restaurants.json`、`data/attractions.json` |
| 日期、住宿分配、每日内容、返程及预算 | `data/itineraries.json` |
| 候选城市与评分依据 | `data/destinations.json` |
| 图片、拍摄季节、转载许可与处理记录 | `data/images.json` 和 `research/image_registry.md` |

先核实并更新数据、来源与核实日期。改行程后检查三个天数版本。替换或下架条目时保留稳定 ID 或加入迁移。以便两个设备继续使用原链接，最终选择可通过站内「首选方案」及心愿分享记录。将经过验证的更新推送到同一个仓库的 `main`，等待 Pages Actions，再访问原链接复查。

## 微信真机验收

在 iOS 和 Android 微信分别从聊天打开公开链接，测试封面、底栏、方案和日期、图片查看、预算、收藏与退出重进。用第二台设备导入分享快照，确认原收藏保留。测试地图跳转、手动复制、弱网和微信移动网络可达性，并记录微信版本、系统、网络、日期和结果。具体运行情况见 `QA_Report.md`。
