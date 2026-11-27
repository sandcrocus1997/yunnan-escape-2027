# Yunnan Escape 2027

**山野、烟火与慢时光** · 两个人的云南冬日旅行画册

[打开画册](https://sandcrocus1997.github.io/yunnan-escape-2027/) · [行前备忘与下载](https://sandcrocus1997.github.io/yunnan-escape-2027/#/notes)

默认从揭阳出发，昆明住两晚，大理住五晚。也可以看看腾冲温泉和西双版纳暖冬。画册有总览、行程、住与吃、选择与预算四页。沿路点心动，把文字回复粘贴到微信。行程和预算可切换到七天或九天。

## 本地预览与验收

```sh
npm ci
npx playwright install chromium
npm run dev
npm test
```

## 维护

- 原始目的地、交通、逐日行程、价格预算和地点资料在 `data/`、`research/`。出发前按实际日期复查班次、房型、价格和景区安排。
- `data/album.json` 负责画册文案。`data/album-extras.json` 记录新增精选地点及来源。图片经核对后登记在 `data/album-media.json`、`data/album-place-media.json` 和 `research/`。
- `tooling/album-data.mjs` 从原资料提取面向读者的内容。对照 `research/album-image-registry.md` 与 `research/album-place-photos.md`，只有对应实景或正确标注的菜式参考图才能进入卡片。构建仅发布画册用到的数据及媒体。
- 修改后运行 `npm test`。推送到 `main` 由 GitHub Actions 更新 Pages，然后用原链接做匿名访问与实际交互复查。
- 备用 HTML、PDF 和各方案分享图由构建脚本生成。浏览器收藏保存在本机，可通过纯文本分享心动清单。

详见 [QA_Report.md](QA_Report.md)。
