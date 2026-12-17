<p align="center">
  <img src="./assets/prod/t3-black-web-icon-192x192.png" width="80" height="80" alt="KQ Code logo" />
</p>

<h1 align="center">KQ Code</h1>

<p align="center">一个基于 T3 Code 源码的<strong>非官方</strong>分支 · An unofficial fork of the T3 Code source code</p>

> **⚠️ Unofficial fork — please read.**
>
> **KQ Code is an unofficial, independent fork of the [T3 Code](https://github.com/pingdotgg/t3code) source code.**
> It is **not affiliated with, endorsed by, sponsored by, or maintained by T3 Tools, Inc.**
> This is not an official T3 Code build, release, website, package, or app-store listing.
> **T3 Code**, **T3 Connect**, **T3 Tools**, the T3 wordmark, logos and application icons are
> trademarks / brand assets of T3 Tools, Inc. Names here are used only for truthful,
> plain-text attribution to the upstream project and never to suggest official status.
>
> 详见 [NOTICE.md](./NOTICE.md)（非官方声明）与 [BRANDING.md](./BRANDING.md)（品牌替换清单）。

## 这是什么

KQ Code 是一套在本机运行 coding agent、并用统一界面远程控制的工具。它从上游 T3 Code 的
MIT 授权源码派生而来，保留了桌面端、Web、移动端的架构，但使用了自己的名称、图标与
应用标识符（`appId`）。

- **自带订阅**：不转售模型 token，驱动你已经登录的 Claude Code、Codex、OpenCode、Pi、Muse Code、fx 等 agent。
- **远程可用**：本机、局域网、Tailscale 或自建隧道。
- **多端**：Web、桌面（Electron）、移动（React Native / Nitro）。
- **源码开放**：源码仍按 [MIT](./LICENSE) 授权；商标与品牌资产不属于该授权范围。

## 与上游的关系

| | 上游（官方） | 本仓库（非官方） |
| --- | --- | --- |
| 名称 | T3 Code | KQ Code |
| 仓库 | `pingdotgg/t3code` | `kongqi-missing/t3code` |
| 网站 | t3.codes / app.t3.codes | 无官方网站 |
| 应用标识符 | `com.t3tools.t3code` | `com.github.kongqimissing.kqcode` |
| 应用图标 | T3 字标 | 独立的 KQ 字标 |
| 发行版 / 应用商店 | 官方提供 | **本仓库不提供** |

上游的下载链接、应用商店条目、Discord、更新服务器、Clerk / Firebase 配置等仍可能出现在
遗留文档或内部常量中；它们指向的是**上游官方服务**，与本分支无关，发布前需要替换或关闭
（见 [BRANDING.md](./BRANDING.md#发布前待办)）。

## 从源码构建

本仓库只发布源码，不提供预编译安装包或应用商店应用。构建步骤沿用上游的开发手册：

- [首次检出与开发环境](./docs/operations/00_development.md)
- [安装与首次运行](./docs/user/install.md)
- [文档索引](./docs/README.md)

```bash
pnpm install
vp run dev
```

> 上述命令与上游文档中的 `t3` CLI、`npx t3@latest` 等指的是**上游官方发行方式**，不适合
> 直接用于本分支的公开发布。

## 声明与许可

- 源码：[MIT License](./LICENSE)；第三方依赖声明见 `third-party-licenses/`。
- 上游商标政策（原文保留，仅供参考）：[TRADEMARK.md](./TRADEMARK.md)。
- 非官方声明：[NOTICE.md](./NOTICE.md)。
- 品牌替换清单与待办：[BRANDING.md](./BRANDING.md)。

本分支由独立维护者维护，**不接受、也不代表** T3 Tools, Inc. 的官方支持。问题请在本仓库
的 issue 中提出，不要向上游官方渠道反馈本分支的问题。
