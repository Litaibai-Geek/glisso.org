# Game site template

**T06 V1.0 源码验收与本地发布清单：** [查看 V1.0 release checklist](docs/v1-release-checklist.md)。使用 `npm run verify:v1:source` 检查模板约束，`npm run test:v1` 运行轻量单元测试；本地构建、Cloudflare 部署仍需人工执行。


新建一个游戏站：先复制本仓库，再运行 `npm run init:site -- --config ./config/my-game.json`。

- [T01/T02 游戏站初始化与发布安全](docs/quick-start-game-site.md)
- [Cloudflare 静态部署](docs/cloudflare-static-assets.md)

新站初始化仅对原始示例生效，**不会覆盖现有游戏站文章或路由**；默认保持 `publishing.enabled = false`。

新增 **T03 游戏专用页面模板**：Boss / Weapon / Character / Codes / Tier List 可在现有 MDX 文章中展示结构化资料，不另开路由、无运行时数据库。使用说明：[游戏专用数据页指南](docs/game-page-templates.md)。

当前站点配置的唯一数据文件为 `src/config/site.config.json`（由 `SiteConfigSchema` 在加载时验证）。

一个面向搜索流量内容站的 Next.js 模板。它提供静态优先的栏目与文章路由、MDX、8 种语言、canonical、hreflang、JSON-LD、sitemap、RSS、Cookie 同意和内容契约校验。

模板默认不会被搜索引擎收录：`publishing.enabled` 为 `false` 时，页面输出 `noindex`，sitemap 为空。这使本地、预览环境和未完成配置的网站保持安全。

新增 **T04 SEO 发布质量检查**：`npm run check:seo` 检查内部链接、图片、文章来源和历史 URL；`npm run verify:cloudflare-static` 核对静态输出。详见 [本地 SEO 门控指南](docs/seo-release-gate.md)。

**T05 游戏化首页与静态搜索**：新游戏站初始化后自动添加游戏信息、攻略栏目和搜索模块；搜索索引由已发布文章构建生成，浏览器直接读取 `/search-index/<locale>.json`，不使用 Worker API。广告增加可选 Adsterra 适配，但默认关闭，需主动配置并完成同意设置。详见 [T05 使用指南](docs/game-home-search-ads.md)。

## 上线前必须完成的配置

### 1. 填写站点配置

修改 `src/config/site.config.json`，推荐先运行初始化命令：

```ts
site: {
  name: "你的站点名",
  description: "一句清晰的网站说明",
  url: "https://www.example.com",
  contactEmail: "contact@example.com",
  cookieKey: "example_com",
},
publishing: {
  enabled: true,
},
seo: {
  home: {
    title: "核心关键词 | 品牌名",
    description: "面向搜索用户的首页简介",
  },
  socialImage: "/images/social-cover.jpg",
},
brand: {
  logo: "/images/logo.svg",
  favicon: "/favicon.ico",
  primaryColor: "#...",
  primaryHoverColor: "#...",
  primaryTextColor: "#...",
},
```

`publishing.enabled` 只能在以下内容完成后开启：真实域名、公开联系邮箱、首页 SEO、每个收录语言的本地化站点信息，以及至少一篇有效的已发布文章。

### 2. 替换 Logo、favicon 和分享图

替换 `public/` 下的文件：

- `favicon.ico`
- `favicon-16x16.png`
- `favicon-32x32.png`
- `apple-touch-icon.png`

将站点 Logo 放到例如 `public/images/logo.svg`，并填入 `brand.logo`。创建社交分享图片，例如 `public/images/social-cover.jpg`，并填入 `seo.socialImage`。

文章也建议在 MDX frontmatter 中配置独立 `image`，用于文章卡片、Open Graph 和 Article JSON-LD：

```yaml
image:
  src: /images/articles/article-slug.jpg
  alt: 图片的真实描述
```

## 栏目、首页和文章

### 栏目与首页

修改 `content/generated/site-plan.json`：

- `site.topic`、`site.description`、`site.seoTitle`、`site.seoDescription`
- `navigation`：头部导航
- `sections`：栏目 slug、名称、用途、SEO
- `homepage.modules`：首页 Hero、栏目入口、精选文章、FAQ 等

栏目示例：

```json
{
  "slug": "buying-guides",
  "translationKey": "buying-guides",
  "label": "Buying guides",
  "purpose": "Independent comparisons and purchase advice.",
  "status": "published",
  "seoTitle": "Buying guides | Brand",
  "seoDescription": "..."
}
```

`slug`、文章 slug 和 URL 必须为小写。栏目 URL 会自动成为 `/buying-guides/`。

### 文章

每篇文章需要同时维护两处：

1. `content/generated/content-manifest.json`：文章 slug、所属栏目、URL、关键词、关联文章和发布状态。
2. `content/generated/articles/<slug>.mdx`：实际正文和 frontmatter。

已发布文章的 frontmatter 至少应包含：

```mdx
---
title: 真实文章标题
description: 面向读者的摘要
seoTitle: 搜索标题
seoDescription: 搜索描述
author: 真实作者或编辑团队
datePublished: "2026-08-24"
dateModified: "2026-08-24"
lastVerified: "2026-08-24"
sources:
  - title: 官方或可靠来源名称
    url: https://example.org/source
---

在此撰写经过研究和审核的正文。
```

日期必须使用引号包裹。每篇已发布文章都应有真实作者、发布日期、来源和原创正文。

## 多语言配置

默认英文路径为 `/`；其他语言路径为 `/ja/`、`/fr/`、`/de/`、`/es/`、`/pt-br/`、`/ko/`、`/zh-tw/`。

在 `src/config/site.config.json` 的 `i18n.indexedLocales` 中只加入已经完成真实内容的语言。每个需要收录的语言必须完成：

1. `SiteConfig.localized.<locale>`：该语言的首页/静态页 SEO、导航、页脚、法律链接和 About、Contact、Privacy、Editorial policy 正文。
2. `content/generated/locales/<locale>/site-plan.json`：该语言的栏目与首页内容。
3. `content/generated/locales/<locale>/content-manifest.json`：该语言的文章清单。
4. `content/generated/locales/<locale>/articles/<slug>.mdx`：该语言的独立文章正文。

真正等价的栏目和文章应使用同一个小写 `translationKey`。模板会仅为实际存在的对应页面输出 `hreflang`，不会宣告缺失翻译。

不要把英文文章直接复制到其他语言目录后收录；应使用经过人工审阅的本地化文章。

## Sitemap、robots、RSS 与环境变量

不需要手写 sitemap 或 robots：

- `src/app/sitemap.ts` 自动收集已收录语言的首页、静态页、栏目和已发布文章。
- `src/app/robots.ts` 在发布开启后自动声明 sitemap。
- `src/app/rss.xml/route.ts` 生成默认语言的 RSS。

生产环境填写 `.env`：

```env
NEXT_PUBLIC_SITE_URL=https://www.example.com
NEXT_PUBLIC_APP_URL=https://www.example.com
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=Google_Search_Console_验证码
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
INDEXNOW_KEY=
```

`INDEXNOW_KEY` 为可选项，不是 Google 必需配置。

## 广告

广告默认关闭。若启用 AdSense，在 `site.config.json` 配置：

```ts
ads: {
  enabled: true,
  provider: "adsense",
  clientId: "ca-pub-1234567890123456",
  slots: {
    "home-after-hero": { slotId: "1234567890", minHeight: 280 },
    "article-before-related": { slotId: "9876543210", minHeight: 280 },
  },
},
```

启用广告前应同步更新隐私政策和 Cookie 同意说明。

## 本地检查与发布验收

首次安装：

```shell
npm install
npm exec playwright -- install chromium
```

本地开发：

```shell
npm run dev
```

发布前执行：

```shell
npm run check:types
npm run check:content
npm run lint
npm run test
npm run test:e2e
npm run build-local
```

部署后检查：

1. `https://你的域名/robots.txt`
2. `https://你的域名/sitemap.xml`
3. 首页、栏目、文章的 canonical、`hreflang`、标题和描述
4. Google Search Console 域名验证与 sitemap 提交
5. Rich Results Test、URL Inspection、PageSpeed Insights 和移动端体验

提交 sitemap 有助于搜索引擎发现页面，但不会保证收录或排名；真实内容质量、来源、页面体验和可抓取性仍然决定 SEO 效果。
