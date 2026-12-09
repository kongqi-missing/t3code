# Branding / 品牌替换清单

本仓库是 T3 Code 的**非官方**分支（见 [NOTICE.md](./NOTICE.md)）。本页记录第一次品牌替换的
映射范围，方便改名、改 appId 或与上游合并时复查。

## 已替换

| 项目                                              | 上游                                                                        | 本分支                                                               |
| ------------------------------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 产品名                                            | `T3 Code`                                                                   | `KQ Code`                                                            |
| 远程功能名（用户可见文案）                        | `T3 Connect`                                                                | `KQ Connect`                                                         |
| 桌面 / iOS / Android appId                        | `com.t3tools.t3code`（`.dev` / `.preview`）                                 | `com.github.kongqimissing.kqcode`（`.dev` / `.preview`）             |
| Linux WMClass / 桌面入口                          | `com.t3tools.T3Code`                                                        | `com.github.kongqimissing.KQCode`                                    |
| 其他 `com.t3tools.*` 标识（D-Bus、nitrotrial 等） | `com.t3tools.*`                                                             | `com.github.kongqimissing.*`                                         |
| 深链 scheme                                       | `t3code`, `t3code-dev`, `t3code-preview`, `kqnitro*`                        | `kqcode`, `kqcode-dev`, `kqcode-preview`, `kqnitro*`                 |
| 受管策略路径                                      | `/Library/Application Support/T3Code/…`、`SOFTWARE\Policies\T3Tools\T3Code` | `…/KQCode/…`、`SOFTWARE\Policies\KongQi\KQCode`                      |
| 默认数据 / 安装目录                               | `~/.t3`、`%APPDATA%\t3code-v2`、`%LOCALAPPDATA%\Programs\t3code`            | `~/.kqcode`、`%APPDATA%\kqcode-v2`、`%LOCALAPPDATA%\Programs\kqcode` |
| 应用图标 / 字标                                   | T3 字标（黑色方块）                                                         | KQ 字标（靛紫渐变方块）                                              |

图标资产已重新生成：`assets/{dev,nightly,prod}` 下的全部 PNG/ICO、`assets/*/app-icon.icon`
的 `text.svg` 与 `icon.json`、`assets/prod/logo.svg`、`apps/web/public`、`apps/docs/public`、
`apps/marketing/public` 的 favicon、`apps/mobile/assets/android-icon-*`、营销站的图标与横幅，
以及各端的字标 SVG / 组件（`T3Wordmark.tsx`、`wordmark.svg`、DMG 背景、widget 字标等）。

macOS 的 `app-icon.icon` 项目需要用 Icon Composer 在 macOS 上重新导出 `*-macos-1024.png`
（步骤见 [assets/README.md](./assets/README.md)）；本仓库中已用脚本生成了占位导出，
`vp run icons:check` 在 macOS 上会要求与项目源文件一致。

翻译目录（web / mobile / desktop 的 `src/i18n/translations/*.json`）的键是 GT 对源串的哈希，
改文案后已用 `gt generate` 重算键并保留原有译文；修改任何 `msg()` / `gt` 文案后需重跑
`vp run i18n:generate` 和 `vp run i18n:check`。

## 有意保留（内部标识符，不是对外品牌）

以下名称是代码/构建标识符，替换它们会大面积破坏 workspace 解析与磁盘兼容，本轮未改：

- npm workspace scope `@t3tools/*`、包名 `t3`、`t3code` 及 AUR/打包目录名。
- CLI 命令 `t3`、环境变量 `T3CODE_*`、`t3.json` 的 schema URL（默认主目录已独立为 `~/.kqcode`，Electron profile 已独立为 `kqcode-v2`，与官方 `~/.t3` / `t3code-v2` 隔离）。
- 代码标识符与文件名：`T3Wordmark`、`T3AppIcon`、`T3Connect*`、`T3Nitro`、
  `scripts/lib/public-config.ts` 的 `T3CodePublicConfig`、测试里的 `git@github.com:T3Tools/T3Code` 夹具等。
- 上游法律与参考文档原文：`TRADEMARK.md`、`SECURITY.md`、`CONTRIBUTING.md`、
  `.github/SECURITY.md`、营销站的 privacy / security / terms 页面（已在页面顶部加注非官方说明）。
  其中出现的 T3 Code / T3 Tools 名称都是对上游的如实引用。

这些标识符在公开发布的包名、应用商店条目、网站标题里**不得**继续使用；发布前需要单独处理。

## 发布前待办

1. **换成你自己的名称 / appId。** 全局替换 `KQ Code`、`KQ Connect`、
   `com.github.kongqimissing.kqcode`、`com.github.kongqimissing.` 与 `kqcode*` scheme；
   三处产品名常量在 `apps/web/src/branding.ts`、`apps/desktop/src/app/DesktopEnvironment.ts`、
   `apps/mobile/app.config.ts`（以及 nitro 的 `PRODUCT_NAME`）。
2. **替换上游服务地址。** `packages/shared/src/connectAuth.ts` 的 `DEFAULT_HOSTED_APP_URL`、
   `apps/server/src/cloud/publicConfig.ts` 的 nightly hosted URL、更新检查/下载/安装脚本、
   `apps/marketing/src/lib/site.ts` 与 `vercel.ts` 的商店跳转（已改为指向本仓库）、`relyingParty: "clerk.t3.codes"`、
   `.well-known/assetlinks.json` 与 `apple-app-site-association.json` 中的旧 bundle ID、
   Clerk/Firebase/APNs 凭据等，都还指向上游官方基础设施。**发布前必须换成自建服务或关闭。**
3. **清理遗留上游素材。** `.github/readme/hero.webp`、营销站的截图/推文与 `95/` 概念图
   仍含上游界面；需要换成自己的截图。
4. **签名与商店元数据。** `apps/desktop/resources/linux/com.github.kongqimissing.kqcode.metainfo.xml`（已重命名）、
   installer 脚本、AUR `PKGBUILD` 中的名称与 ID，以及 iOS/Android 签名配置都要与新 appId 一致。
5. 发布产物名已改为 `KQ-Code-*`；AUR `PKGBUILD` 仍从上游 releases 下载，发布前需改成本仓库的 release。
6. 重新导出 macOS 图标并跑 `vp run icons:check`、`vp run i18n:check`、`vp run check:changed`。

## 长期维护：一边加功能，一边拉官方更新

### 当前状态

- `origin` 是自有 fork（`https://github.com/kongqi-missing/t3code.git`），`upstream` 是官方仓库
  （`https://github.com/pingdotgg/t3code.git`）；`git remote get-url --push upstream` 返回 `DISABLE`，
  防止误推到上游。
- `upstream/main` 已 fetch，当前记录 SHA 为 `aa1e4041ce39c850a78a561cf04c5b2aa9091abb`
  （2026-12-08）。`git config rerere.enabled` 已开启。
- 品牌层已提交为 `9b75ae6d8a358cf2cb552c22b70567ad7491e38b`
  （`chore(fork): rebrand to KQ Code (unofficial)`），tag `fork-brand-v1` 已推送到 `origin`。
- **更新路径是源码同步，不是二进制自动更新**：本 fork 的 Windows 安装包不带
  `resources/app-update.yml`，DesktopUpdates 会显示「no update feed is configured」。官方修复通过
  `git fetch upstream` + 人工 merge + 重新打包进入改版；不配置自动 merge、不配置官方 release feed。
  把官方 `app-update.yml` 装进改版会让 electron-updater 下载官方签名包并覆盖改版，禁止这样做。

### 核心矛盾

「能不能拉更新」在 git 层面不是问题；问题是品牌替换是 1100+ 文件的**永久分叉**。每次合并
上游都会遇到两件事：

1. 上游改到了你改过的行 → 冲突；
2. 上游**新加**的 `T3 Code` / `com.t3tools.*` 文案不会被旧的替换覆盖——一次性 rebrand
   不知道新行的存在。

所以正确做法不是「替换一次然后一直 merge」，而是**让品牌层可以重复执行**。
`scripts/fork-brand-codemod.mjs` 就是这一层：幂等地重新套用全部机械替换，并能检测漂移。

### 三层结构

| 层              | 内容                                                        | 规则                                     |
| --------------- | ----------------------------------------------------------- | ---------------------------------------- |
| `upstream/main` | 官方代码原样                                                | 只读镜像，**永远不在这里提交**           |
| 品牌层          | 1 个提交：名称 / appId / 图标 / unofficial 声明 / fork 常量 | 可由脚本重新生成                         |
| 功能层          | 你的新功能                                                  | 一堆小提交，叠在品牌层之上，尽量放新文件 |

### 一次性设置（已完成）

```bash
git fetch --no-tags upstream main           # 生成 upstream/main
git remote set-url --push upstream DISABLE # 防误推
git config rerere.enabled true              # 记住重复出现的冲突解法

git add -A
git commit -m "chore(fork): rebrand to KQ Code (unofficial)"
git tag fork-brand-v1
git push origin main
git push origin refs/tags/fork-brand-v1
```

之后所有功能都在 `git switch -c feat/<name>` 上写，一个功能一个提交。

### 每次同步上游（推荐：合并 + 重跑品牌层）

```bash
git fetch upstream
git rev-parse upstream/main                # 记录本次同步的官方 SHA
git switch -c sync/upstream-$(date +%Y%m%d) main

git merge upstream/main                    # 冲突只出现在双方都改过的行
# 解决冲突后：
vp run fork:brand                          # 补上上游新引入的 T3 文案 / 旧 appId
vp run i18n:generate                       # 若改到 msg()/gt 源串，重算 GT 哈希键
vp run i18n:check
vp run fork:brand:check                    # 应输出 "no upstream drift"
vp run check:changed
git commit -am "chore(fork): re-apply branding after upstream sync"
```

只想要某个官方安全修复而不整体跟进时，`git cherry-pick <sha>` 比 merge 更轻。

若品牌冲突多到没法看，就把品牌层从**新的 upstream tip 重新生成**，再只重放功能提交：

```bash
git switch -C fork-brand upstream/main
# 把不随上游变化的手写文件/二进制资产从旧品牌层搬回来：
# NOTICE.md、BRANDING.md、assets/、apps/web/public 图标、in-app 声明文案、
# apps/desktop/package.json 的 productName、metainfo、nitro 的 app.json / pbxproj 显示名。
git checkout fork-brand-v1 -- NOTICE.md BRANDING.md assets apps/web/public
vp run fork:brand && vp run i18n:generate && vp run i18n:check
git add -A && git commit -m "chore(fork): rebrand"

git switch main
git rebase --onto fork-brand fork-brand-v1 main   # 只重放 fork-brand-v1 之后的功能提交
git tag -f fork-brand-v2
```

`main` 已推到 `origin` 时，rebase 后需要 `git push --force-with-lease`。

### 写功能时减少冲突的习惯

- **新代码放新文件**：`apps/web/src/features/<x>/`、`packages/<x>/`、新的 server Effect service、
  新的 provider adapter；在上游文件里只留 1~2 行注册/挂载，并把这几行单独成一个提交。
- 需要跨端的能力走 `packages/contracts` 加契约、服务方法 + MCP tool，而不是散落在 handler 里。
- UI 文案用 `msg()` / `gt`，**不要直接编辑** `src/i18n/translations/*.json`（键是源串哈希）。
- 避开高改动频率的上游大文件（例如 `apps/server/src/orchestration-v2/Adapters/*`）。
- 别动 `.repos/`（vendored 只读参考）；别改生成物（`routeTree.gen.ts` 等）。
- 每个同步记录下 `upstream/main` 的 SHA，方便日后定位是哪个官方提交引入的回归。

### 坑

- **不要用 GitHub 网页的 "Sync fork" 按钮**：它会在默认分支上造 merge commit，分叉这么大时
  冲突会一次性全爆出来。用上面的 CLI 流程。
- **不要 `git merge -X ours`**：冲突时静默保留你的版本，会把上游的安全修复一起吞掉。
- `origin` 是 `blob:none` 的 partial clone，首次 `git fetch upstream` 已完成；后续 fetch 仍会按需拉 blob，
  保持网络可用。
- 每次合并后都要跑 `vp run fork:brand:check`（可以挂到 CI），否则上游新文案会悄悄漏回 `T3 Code`。
- 改过 `msg()` / `gt` 源串就必须 `vp run i18n:generate` + `vp run i18n:check`；翻译键是源串哈希，
  直接改 JSON 会让运行时找不到译文。
