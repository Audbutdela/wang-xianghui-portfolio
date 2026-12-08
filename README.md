# 王祥辉｜互联网招聘与 AI 工具实践作品集

当前首页采用字符背景和可交互 3D 工卡，四个栏目采用构建时生成的静态页面。页面内容、共用样式和交互分开维护。现有首页独立于详情页模板，后续的视频背景及首页交互可在首页模块内迭代。

## 页面与源码

| 入口 | 内容源码 |
| --- | --- |
| 首页 `/` | `src/effects/lanyard/PortfolioIntro.jsx` |
| 关于我 `/landing-pages/about.html` | `src/details/content/about.html` |
| 个人简历 `/landing-pages/resume.html` | `src/details/content/resume.html` |
| AI 应用 `/landing-pages/ai.html` | `src/details/content/ai.html` |
| 联系我 `/landing-pages/contact.html` | `src/details/content/contact.html` |

详情页的标题和简介在 `src/details/pages.mjs`，共用布局在 `src/details/template.html`，样式在 `src/details/detail.css`，导航和案例折叠交互在 `src/details/navigation.js`。`public/portfolio-ui.css` 继续作为全站共用样式。

围猫小游戏只在联系页加载。`src/details/vine-rules.mjs` 提供运行时和校验脚本共用的棋盘规则，`vine-game.js` 负责界面和动画，`round-scheduler.mjs` 管理每一局的延迟操作。

`/landing-pages/portfolio-detail.html?page=about|resume|ai|contact` 继续兼容，并保留其他查询参数与锚点。缺省或无效的 `page` 转到简历页。旧森林页与翻页页暂时保留，便于已有外部链接继续访问。

## 本地开发与构建

使用 Node.js 22 和 pnpm 10。

```bash
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

`dev` 和 `build` 会先运行 `scripts/generate-details.mjs`。它从源码生成四个页面、旧链接入口和带内容指纹的详情页资源。生成文件已忽略，直接修改 `src/details/`，不要编辑生成页面。编辑后重新运行 `pnpm dev` 或生成命令。

```bash
node scripts/generate-details.mjs
node scripts/verify-vine-game.mjs
node scripts/verify-round-scheduler.mjs
```

生产构建会检查保留资产的校验值、游戏解法、重开回调清理，再执行 Vite 构建，并检查静态正文、导航、脚本依赖、图片、PDF 和版本文件。修改详情文案无需手动更新整页哈希。

## 发布与版本核对

推送 `main` 后，`.github/workflows/deploy-pages.yml` 构建并发布到 GitHub Pages。`dist/version.json` 写入本次构建的 Git 提交号及工作区是否有未提交变更。

部署完成后，工作流会核对 GitHub Pages 地址与正式域名的版本、首页、四个栏目、详情资源、旧入口和 PDF。默认正式域名为 `https://hiwxh.me/`，可通过仓库变量 `PUBLIC_SITE_URL` 修改。代理缓存尚未更新时，版本检查会重试，最终仍有差异则将工作流标记为失败。

可以手动复核指定域名与提交。

```bash
node scripts/verify-deployment.mjs https://hiwxh.me/ <完整提交号>
```

国内中转应让 HTML 与 `version.json` 及时回源，保留带指纹的资源文件名。`vercel.json` 中配置了版本文件不缓存及详情 HTML 每次重新验证。该配置仅在 Vercel 生效，其他中转服务需在其控制台配置。

## 内容与第三方素材

仓库包含公开的作品集页面和所需资源，招聘工具后端、候选人数据及接口凭证不在其中。电话、邮箱、微信号和二维码为作品集主动公开的联系方式。

Sylva/ThreeUI Community、Three.js 和本地字体的许可及署名见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。个人履历、文字和插画不因仓库公开而获得额外授权。
