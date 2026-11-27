# Yunnan Escape 2027

**山野、烟火与慢时光** · 两个人的云南冬日旅行画册

[打开画册](https://sandcrocus1997.github.io/yunnan-escape-2027/) · [行前备忘与下载](https://sandcrocus1997.github.io/yunnan-escape-2027/#/notes)

默认从揭阳出发，昆明住两晚，大理住五晚。也可以看看腾冲温泉和西双版纳暖冬。画册有总览、行程、住与吃、选择与预算四页。沿路点心动，把文字回复粘贴到微信。行程和预算可切换到七天或九天。

住与吃、选择与预算使用同一个档位。切换后可以看到两城的推荐房型，以及这些房型按所选晚数算出的住宿费用。页上的房价用来做一月预算，订房时可用酒店卡片上的携程入口查询。

## 本地预览与验收

```sh
npm ci
npx playwright install chromium
npm run dev
npm test
```

## 维护

- 原始目的地、交通、逐日行程、价格预算和地点资料在 `data/`、`research/`。出发前按实际日期复查班次、房型、价格和景区安排。
- `data/album.json` 负责画册文案。`data/album-hotels.json` 和 `data/album-food-{west,south}.json` 提供卡片字段与核查链接。住宿费用按酒店档位的房价区间与各城市实际晚数计算，餐饮、交通等其他类目的基线仍来自原方案。
- `tooling/album-data.mjs` 生成公开画册数据。实景、片区氛围与菜品参考均须有许可和本地文件，新增图片记录在 `data/album-*-media.json` 及 `research/`。构建检查 JPEG 和 WebP 两种资源。
- 修改后运行 `npm test`。推送到 `main` 由 GitHub Actions 更新 Pages，然后用原链接做匿名访问与实际交互复查。
- 备用 HTML、PDF 和各方案分享图由构建脚本生成。浏览器收藏保存在本机，可通过纯文本分享心动清单。

详见 [QA_Report.md](QA_Report.md)。
