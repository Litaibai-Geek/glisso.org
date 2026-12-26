# 小游戏站「1 小时极速上站」SOP (`game_mode_play`)

本仓库是从 `F:\webProject\game_mode` 独立复制并升级而来的**小游戏极速上站模板**（纯静态部署到 Cloudflare Assets / Pages，零数据库、抗大流量）。原 `game_mode` 仓库未被修改。

## 新增能力速览

- **首屏可玩舞台 (`game-stage`)**：支持 `component`（挂载 AI 写的本地 React/Canvas 小游戏）和 `iframe`（合法授权嵌入），自带 **Restart / Fullscreen / Share Link** 工具栏、`Controls` 按键提示、`Tips`、免责声明与 **`VideoGame` JSON-LD**。
- **内置可玩 Demo**（`src/components/game/PlayableGamesRegistry.tsx`）：
  - `qb-read-demo`：可玩的每日 5 档四分卫读防小游戏（含日期固定种子 Daily 模式 + Unlimited 无限练习 + NFL Passer Rating 评分 + Emoji 战绩复制）。
  - `clicker-demo`：极简增量点击器起手架（含 `localStorage` 存档），方便 AI 快速换皮。
- **广告 A/B 灰度开关 (`ads.trafficRatio`)**：在 `src/config/site.config.json` 中设置 `trafficRatio: 0.2`（0~1），只对 20% 访客加载广告脚本与广告位，保住停留时长与 SEO 排名；不填则默认 `1`（100%）。
- **相关游戏推荐网格 (`related-games`)**：首页底部直接做内链导流到你的游戏矩阵。
- **`--preset mini-game` 初始化预设**：一键生成纯英文单语 + 首屏 `game-stage` + `faq` + `game-hubs`（后续成为 A 级站可直接往内页加 How to Play / Tips / Codes 攻略页放大长尾）。

---

## 1 小时上线新站步骤

### 1. 复制模板（2 分钟）
把 `F:\webProject\game_mode_play` 复制一份到新目录（如 `F:\webProject\sites\my-new-game`），**不要直接改母版**。

### 2. 准备配置文件并初始化（5 分钟）
复制 `config/mini-game.example.json` 为 `config/my-game.json`，修改域名、游戏名、描述和 `play` 配置：

```powershell
# 先演练查看将写入的文件
node scripts/init-game-site.mjs --config ./config/my-game.json --preset mini-game --dry-run

# 确认无误后正式初始化
node scripts/init-game-site.mjs --config ./config/my-game.json --preset mini-game
```

> 若使用合法嵌入游戏，将 `play.mode` 改为 `"iframe"` 并填入 `play.iframeUrl`。

### 3. 放入或替换你的小游戏（25–35 分钟）
- 打开 `src/components/game/PlayableGamesRegistry.tsx`，将 AI 生成的 HTML5 Canvas / React 游戏注册到 `PlayableGameCanvas` 中，并同步更新 `config/my-game.json`（或 `content/generated/site-plan.json`）的 `componentKey`。
- 替换 `public/` 下的 `favicon.ico`、Logo 与社交分享图 `social-cover.jpg`。

### 4. 开启发布与环境变量（5 分钟）
1. 完善 `src/config/site.config.json` 中 `localized.en.pages` 的 About / Contact / Privacy / Editorial policy 文案（替换 `[REVIEW REQUIRED]`）。
2. 将 `publishing.enabled` 改为 `true`。
3. 填写 `.env` 中的 `NEXT_PUBLIC_SITE_URL`、`NEXT_PUBLIC_GA_MEASUREMENT_ID`、`NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`。
4. **广告节奏（参考黄好好 A/B 灰度法）**：
   - 日 UV < 500：保持 `ads.enabled: false`，先冲排名与停留时长，同时申请 Google AdSense。
   - 日 UV 破千且接第三方联盟：先设 `ads.trafficRatio: 0.2`，观察停留时长无明显下滑再逐步放到 `0.5` → `1.0`。

### 5. 本地校验与 Cloudflare 静态部署（10 分钟）

```powershell
# Windows PowerShell 若禁用了 npm.ps1，统一用 cmd /c npm run
cmd /c npm run check:types
cmd /c npm run lint
cmd /c npm run check:content
cmd /c npm run check:i18n
cmd /c npm run test:v1
cmd /c npm run build:cloudflare-static
cmd /c npm run verify:cloudflare-static
```

部署到 Cloudflare 后立刻去 **Google Search Console / Bing Webmaster** 提交 `/sitemap.xml`，并在相关目录站或社区补 3–5 条基础外链加速收录。
