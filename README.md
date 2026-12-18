# MarkBrief for Orca

**Agent-written Markdown, brief at first glance, deep on demand.**  
**Agent 写的 Markdown，先看简报，再看细节。**

[Open in Orca](https://orca.dev/plugins/ismaelliang.markdown-mindmap?catalog=community) · [Source on GitHub](https://github.com/ismaelliang/orca-markdown-mindmap) · [English](#english) · [中文](#中文)

![MarkBrief for Orca cover](images/cover.png)

![English launch plan example in light theme](images/screenshot-light.png)

![English reading notes in dark theme](images/screenshot-dark.png)

![MarkBrief demo: depth 2 view, then an agent edits the Markdown — folds stay and changed branches pulse](images/demo.gif)

> Demo: after folding to depth 2, the Markdown is updated from outside (as an agent would) — existing folds stay, the edited node pulses amber, new nodes pulse green, and the view refits.  
> 动图演示：先展开到第 2 层，随后外部改写 Markdown（模拟 Agent 编辑）——已有折叠保持不变，修改节点琥珀色高亮、新增节点绿色高亮，并自动适应窗口。

> Screenshots show the English UI and English sample documents; the interface is available in English and Simplified Chinese and follows Orca's active theme.  
> 截图为英文界面与英文示例文档；插件界面支持英文与简体中文（跟随 `orca.locale`），配色、字体和边框跟随当前 Orca 主题。

## Why MarkBrief · 为什么是 MarkBrief

**English**

Agents write long, linear Markdown. People understand in structure. Reading a wall of agent output is slow, and writing a separate summary creates a second document that drifts from the source — a gap between what the agent knows and what the human sees.

MarkBrief takes the exact Markdown your agents already read and write — the single source of truth — and turns it into an interactive mind map inside Orca ADE. Nothing is copied, rewritten or summarized away: same file, same information, no gap. It is visualization, but its purpose lives in the human-agent team: fold away noise, see structure first, zoom into details on demand, and let working memory go to understanding instead of navigation. Less reading, lower cognitive load, better absorption.

**中文**

Agent 用 Markdown 写下的内容越来越长，而人脑是按结构吸收信息的。逐行读大段文字很慢；另外再写一份摘要或整理稿，又会造出第二份文档，内容重复、容易过期，人和 Agent 看到的信息之间就有了 gap。

MarkBrief 不另造文档，而是直接把 Agent 正在读写的那份 Markdown——唯一的信息源——渲染成 Orca ADE 里的交互式思维导图。不删改、不复制、不做二次摘要：同一份文件，同一份信息，没有信息差。它是可视化，但落点在 human-agent team：把噪音折起来，先看结构，再按需展开细节；把有限的心智带宽从“找信息”留给“理解信息”。读得更少，吸收更好，心智成本更低。

## Install · 安装

- **Orca community catalog · 社区目录**：Settings → Plugins → search **MarkBrief for Orca** (publisher `ismaelliang`), or use [Open in Orca](https://orca.dev/plugins/ismaelliang.markdown-mindmap?catalog=community).  
  设置 → 插件 → 搜索 **MarkBrief for Orca**，或点击 [Open in Orca](https://orca.dev/plugins/ismaelliang.markdown-mindmap?catalog=community)。
- **CLI · 命令行**：

```sh
orca plugin install ismaelliang.markdown-mindmap          # from the catalog · 从社区目录
orca plugin install ismaelliang/orca-markdown-mindmap     # from Git · 从 Git 仓库
```

- Requires **Orca desktop 1.4.248+** with isolated frames enabled. Browser clients, or desktop with isolated frames off, fall back to Source.  
  需要 **Orca 桌面应用 1.4.248 及以上**并开启隔离帧；浏览器客户端或关闭隔离帧时会回退到 Source。

## Opening Markdown files · 打开方式

- **`.md` / `.markdown`** — Orca opens these core file types in Source by default. In the editor, use the view toggle at the top-right and pick **Mindmap**.  
  Orca 默认用 Source 打开这两类核心文件；点编辑器右上角的视图切换，选择 **Mindmap**。
- **`.markmap.md` / `.mm.md`** — longer suffixes that Orca does not own, so they open directly as a mind map.  
  后缀更长且不属于核心类型，会**默认直接以思维导图打开**。
- Examples in [`examples/`](examples):
  - `examples/atlas-launch-en.md` — English launch plan: 52 nodes, 5 levels, headings, lists, table, task list, code block, links.
  - `examples/atlas-launch.md` — 同内容中文版。
  - `examples/reading-notes.markmap.md` — English reading notes demonstrating front matter options; opens directly as a mind map.

## English

### What it does

- Renders Markdown as an interactive mind map inside Orca ADE, using the same file your agents read and edit — no duplicate document and no drift.
- Mind-map interactions modeled on Markmap's HTML output, with Orca-native styling: pan and zoom, click to fold, Ctrl/⌘-click to fold a whole subtree, double-click empty canvas to zoom.
- Floating toolbar: search, depth `1 2 3 All`, zoom out, zoom level (click to reset to 100%), zoom in, fit to view, export PNG/SVG.
- Top-left chip shows the document title, node count and depth; a bottom hint lists the main gestures.
- **Search** (`Ctrl/⌘+F` or `/`): live, case-insensitive plain-text matching; highlights every match, centers the current one, unfolds folded ancestors and re-runs after file updates. IME input is respected.
- **Live sync**: edits in Source or on disk re-render after a ~160 ms debounce and keep folds of existing branches by label chain; new branches follow `initialExpandLevel`. Search state survives updates.
- **Diff Pulse for agent edits**: when the file changes while you are reading the map, added nodes pulse green and edited or moved nodes pulse amber for about 4 s — you see which branches an agent touched without re-reading the map, while folds on untouched branches stay intact. Selection highlights are skipped on export.
- **Depth at a glance (`1 2 3 All` / keys `1`–`4`)**: show only the root and its first-level branches (1), two levels (2) or three levels (3) below the root, or expand everything (All). Structure first, drill down on demand; manual folding or a search jump clears the active level.
- **Copy for the next prompt**: right-click any node to copy its original Markdown branch (sliced from the same source file, descendants included) or its heading path such as `Atlas 2.0 Launch Plan > Team Ownership > Engineering > Frontend` — paste it straight to an agent with "change this section".
- **Offline export**: export the current fold state as a standalone SVG or 2x PNG through Orca's save dialog. Colors, code highlighting and background are inlined; when the map contains KaTeX math, its stylesheet and WOFF2 fonts are embedded so formulas still render offline.
- **Orca themes**: follows `--orca-*` variables and `orca.on('theme')`; switching light/dark recomputes branch colors and the root color live.
- **Offline content**: headings, lists, tables, task lists, links, `data:` images, fenced code with local GitHub-style highlighting, and KaTeX math with bundled fonts. External links open through `orca.shell.openExternal` only when clicked, confirmed by Orca.
- **Empty and error states**: a guidance card for blank files (or front matter without a `title`), and a recoverable error card.
- **Bilingual UI**: English and Simplified Chinese, following `orca.locale`.

### Interactions

| Action | Effect |
| --- | --- |
| Scroll / drag | Zoom / pan (on macOS, scrolling pans and pinch or Ctrl+scroll zooms, matching Markmap) |
| Click a node's dot | Fold / unfold that branch with animation |
| Ctrl/⌘ + click a dot | Fold / unfold the whole subtree recursively |
| Double-click empty canvas | Zoom in |
| Click a link in a node | Open `http(s):` / `mailto:` via `orca.shell.openExternal` |
| Right-click a node | Copy branch Markdown or heading path |
| `Ctrl/⌘+F` or `/` | Open search |
| `Enter` / `Shift+Enter` | Next / previous match |
| `Esc` | Close menus, search and highlights |
| `1` / `2` / `3` / `4` | Show 1, 2, 3 branch levels below the root, or expand all |
| `+` / `-` | Zoom in / out |
| `0` | Fit to view |

### Front matter

```yaml
---
title: DDIA — Reading Notes
markmap:
  color: ['#e11d48', '#7c3aed', '#0891b2', '#ea580c']
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 280
  duration: 300
---
```

- Supported `markmap:` fields: `color`, `colorFreezeLevel`, `lineWidth`, `maxWidth`, `initialExpandLevel`, `duration`, `fitRatio`, `maxInitialScale`, `spacingHorizontal`, `spacingVertical`, `paddingX`, `nodeMinHeight`, `autoFit`, `zoom`, `pan`. `title` fills the top-left chip.
- `initialExpandLevel: 2` shows the root and first-level branches; `-1` (default) expands everything. Search and "expand all" still work as expected.
- Without `color`, built-in light/dark palettes are used and the root uses the theme foreground. With `color`, the custom palette applies to every node.
- `extraCss` / `extraJs` are ignored because the frame is offline.
- Editor-friendly defaults when not set: `maxWidth: 320`, `fitRatio: 0.9`, `maxInitialScale: 1.1`, `duration: 380`, `colorFreezeLevel: 2`.
- Markdown follows Markmap syntax: headings and list items become nodes; tables, fenced code blocks and standalone images become nodes under their heading. Upstream `markmap-html-parser` keeps only one block type when a list and a table/code block share the same heading, so give each its own subheading (see `examples/atlas-launch-en.md`).

### Permissions, privacy & compatibility

- `sandboxed-ui` custom editor with **zero capabilities**, no worker, no network access, no telemetry.
- Reads the opened document through `orca.document.session` and listens for outside edits; never writes back. Editing stays in Source or your external editor.
- Links reach `orca.shell.openExternal` only on a user click.
- Runs only in the desktop app's isolated frames; browser clients or disabled isolation fall back to Source.

### Development

```
orca-plugin.json            manifest: sandboxed-ui custom editor for .md/.markdown/.markmap.md/.mm.md
editor/
  main.ts                   UI shell, toolbar/search/keyboard wiring, document sync, theme listener
  view.ts                   MarkmapView: markmap-view wrapper, folds, search highlight/jump, zoom, themes
  model.ts                  DOM-free helpers: text/stats, fold keys, diffTrees, expand levels, search, copy, unfold
  export.ts                 standalone SVG builder, PNG rasterization, export file names
  options.ts                front matter + Orca theme → markmap options and palettes
  i18n.ts                   English and Simplified Chinese strings
  styles.ts                 all CSS (injected as one style element)
  sync.ts                   the only code touching orca.document.session (read-only view)
  vendor/                   markmap.js (built by tools/build.mjs), markmap.d.ts, katex/
  model.test.ts             unit tests for pure helpers (17 tests total with sync.test.ts)
  sync.test.ts              mockEditorHost document-sync test
examples/                   sample Markdown files
images/                     icon, cover, screenshots and demo GIF
tools/                      build script and pinned dependencies (node_modules not committed)
```

`editor/*.ts` loads directly — Orca transpiles TypeScript, so no build step is needed for edits. Rebuild the vendor bundle only when upgrading Markmap/KaTeX or editing `tools/markmap-entry.ts`:

```sh
cd tools
npm install
npm run build      # writes editor/vendor/markmap.js and editor/vendor/katex/
```

The vendor bundle is ~1.9 MB plus ~330 KB of KaTeX CSS and WOFF2 fonts. `markmap-lib` is aliased to its plain ESM build because its browser build preloads scripts from a CDN when highlighting or math is used; Orca frames have no network, so fonts and highlighting ship locally.

Checks:

```sh
cd tools && npm run typecheck && cd ..   # tsc -p .
orca plugin test .                       # model.test.ts + sync.test.ts (17 tests)
orca plugin check .                      # validates the manifest and statically checks the editor entry and imports
orca plugin validate .
orca plugin inspect .                    # contributions, access and content hash
```

`orca plugin shot --editor` may capture before the first animation frame; use `orca plugin open local.markdown-mindmap --editor <file>` to check the real editor. Interaction tests (zoom/pan, folding, recursive folding, search jump/unfold, live updates keeping folds, diff pulse, depth levels, context-menu copy via clipboard, SVG/PNG export, theme switching, empty state, links, KaTeX, narrow panes, English/Chinese) ran in a headless Chromium harness that mimics Orca's frame API and CSP, and rendering was confirmed in Orca 1.4.311 desktop.

### Known limits

- Read-only view: no node editing and no write-back; edit in Source or an external editor.
- Remote images and relative-path images do not load (the frame has no file path and no network); `data:` images work.
- `.md` files are only offered as a view toggle because Orca reserves core file types; use `.markmap.md` or `.mm.md` to open directly as a mind map.
- Exports reflect the current fold state and view theme; export needs `orca.files.saveAs` in the Orca desktop app. Remote images and videos are not embedded.
- Desktop isolated frames only (Orca 1.4.248+).

## 中文

### 它做什么

- 在 Orca ADE 里把 Markdown 直接渲染成可交互的思维导图，展示的就是 Agent 正在读写的那份文件——不复制、不改写、没有第二份文档，也没有信息差。
- 交互对齐 Markmap 生成的 HTML，并针对 Orca 做样式与体验优化：滚轮缩放、拖拽平移、点击圆点折叠/展开、Ctrl/⌘ 点击递归折叠子树、双击空白放大。
- 悬浮工具栏：搜索、层级 `1 2 3 全部`、缩小、缩放比例（点击回到 100%）、放大、适应窗口、导出 PNG/SVG。
- 左上角标题胶囊显示文档标题、节点总数和层数；底部提示当前平台的常用操作。
- **搜索**（`Ctrl/⌘+F` 或 `/`）：实时、忽略大小写的纯文本匹配；高亮所有匹配项，居中当前项，自动展开被折叠的祖先节点，文档更新后针对新树自动重跑；支持中文输入法组合输入。
- **实时同步**：在 Source 视图或磁盘上修改文件后约 160ms 防抖重绘，并按“从根到节点的标题链”保留已有分支的折叠状态（同名兄弟节点带序号区分，不会互相串键）；新分支遵循 `initialExpandLevel`；搜索状态跨更新保留。
- **Diff Pulse（Agent 编辑变更高亮）**：当你在看导图、文件被外部改写（例如 Agent 在旁边改方案）时，新增节点会绿色高亮、修改或移动的节点会琥珀色高亮约 4 秒——不用重读整张图就知道它动了哪几个分支；未改动分支的折叠状态保持不变。
- **按层级快速展开（`1 2 3 全部` / 数字键 `1`–`4`）**：`1` 只显示根节点和第一层分支，`2` 展开到第二层，`3` 展开到第三层，`4`/全部 展开整棵树。先看简报，再按需下钻；手动折叠或搜索跳转会清除当前层级选中态。
- **节点快捷复制**：右键任意节点可复制「该分支 Markdown」（直接从同一份源文件按行截取，包含整个子树）或「标题路径」（如 `Atlas 2.0 Launch Plan > Team Ownership > Engineering > Frontend`），方便直接粘给 Agent 说“把这一块改一下”。
- **离线导出 SVG / PNG**：通过 Orca 的保存对话框导出当前折叠状态下的独立 SVG 或 2 倍 PNG；内联主题配色、代码高亮和背景。文档包含 KaTeX 公式时，会自动内嵌 KaTeX 样式与 WOFF2 字体，离线打开也能正常显示公式。
- **Orca 主题**：跟随 `--orca-*` 变量和 `orca.on('theme')`，浅色/深色切换时实时重算分支配色与根节点颜色。
- **离线内容**：标题、列表、表格、任务列表、链接、`data:` 图片、带本地高亮的围栏代码块，以及附带离线字体的 KaTeX 数学公式。节点内的外链仅在点击时通过 `orca.shell.openExternal` 打开，由 Orca 提示确认。
- **空与错误状态**：空文件（或没有 `title` 的 front matter）显示引导卡片；渲染出错时显示可恢复的错误卡片。
- **双语界面**：跟随 `orca.locale` 提供英文与简体中文。

### 交互

| 操作 | 效果 |
| --- | --- |
| 滚轮 / 拖拽 | 缩放 / 平移（macOS 上默认滚动平移、双指捏合或 Ctrl+滚轮缩放，与 Markmap 一致） |
| 点击节点圆点 | 折叠 / 展开该分支（带过渡动画） |
| Ctrl/⌘ + 点击圆点 | 递归折叠 / 展开整棵子树 |
| 双击画布空白 | 放大 |
| 点击节点内链接 | 通过 `orca.shell.openExternal` 打开 `http(s):` / `mailto:` 链接 |
| 右键节点 | 复制该分支 Markdown / 复制标题路径 |
| `Ctrl/⌘+F` 或 `/` | 打开搜索 |
| `Enter` / `Shift+Enter` | 下一个 / 上一个匹配 |
| `Esc` | 关闭菜单、搜索并清除高亮 |
| `1` / `2` / `3` / `4` | 展开到第 1 / 2 / 3 层分支，或展开全部 |
| `+` / `-` | 放大 / 缩小 |
| `0` | 适应窗口 |

### Front matter

在文件开头可使用 Markmap 的 `markmap:` 配置块（YAML 示例见上方英文部分）：

- 支持并生效的字段：`color`、`colorFreezeLevel`、`lineWidth`、`maxWidth`、`initialExpandLevel`、`duration`、`fitRatio`、`maxInitialScale`、`spacingHorizontal`、`spacingVertical`、`paddingX`、`nodeMinHeight`、`autoFit`、`zoom`、`pan`；`title` 会显示在左上角标题胶囊里。
- `initialExpandLevel: 2`：只展开到第一层分支（根节点算第 1 层）；`-1`（默认）全部展开；搜索和工具栏的“展开全部”不受影响。
- 不写 `color` 时使用内置的浅色/深色调色板，根节点使用当前主题的前景色；写了 `color` 则所有节点完全按自定义配色。
- `extraCss` / `extraJs` 会被忽略（隔离帧无网络）。
- 未在 front matter 指定时的编辑器默认值：`maxWidth: 320`、`fitRatio: 0.9`、`maxInitialScale: 1.1`、`duration: 380`、`colorFreezeLevel: 2`。
- Markdown 结构遵循 Markmap 规则：标题和列表项成为节点；表格、围栏代码块、独立图片作为所在标题的子节点。上游 `markmap-html-parser` 在同一父节点下混排“列表 + 表格/代码块”时只保留后出现的一类，因此请把表格、代码块放在各自的小标题下（参考 `examples/atlas-launch-en.md`）。

### 权限、隐私与兼容性

- `sandboxed-ui` 自定义编辑器，**不申请任何 capability**，无 worker、不访问网络、不收集遥测。
- 只通过 `orca.document.session` 读取当前文档并监听外部修改，不会写回文件；编辑仍在 Source 视图或外部编辑器中进行。
- 只有用户点击节点里的链接时才交给 `orca.shell.openExternal`。
- 仅在桌面应用的隔离帧中运行；浏览器客户端或关闭隔离帧时会回退到 Source。

### 开发与检查

目录结构、vendor 构建与检查命令见上方英文 Development 部分。要点：

- `editor/*.ts` 由 Orca 直接转译加载，改代码不需要构建；只有升级 Markmap/KaTeX 或修改 `tools/markmap-entry.ts` 时才运行 `cd tools && npm install && npm run build`。
- `orca plugin test .` 运行 17 个测试（纯函数模型 + 文档同步，包含 diff、层级、折叠 key、复制与源码截取）；`orca plugin check .` 校验清单并静态检查编辑器入口及其全部 import。
- 交互测试（含 Diff Pulse、层级切换、右键复制剪贴板、SVG/PNG 导出）在模拟 Orca frame API 与 CSP 的无头 Chromium 预览页中完成，并在 Orca 1.4.311 桌面端确认真实窗口渲染正常。
- `orca plugin shot --editor` 可能在首帧动画完成前截图而得到空画布，确认效果请用 `orca plugin open local.markdown-mindmap --editor <文件>`。

### 已知限制

- 只读可视化：没有节点级编辑，也不会写回文件。
- 远程图片与相对路径图片不会加载（隔离帧拿不到文件路径且不能联网）；`data:` 图片可正常显示。
- `.md` 受 Orca 规则限制只能作为视图切换选项；想要默认打开请使用 `.markmap.md` 或 `.mm.md`。
- 导出结果是当前折叠状态与当前主题配色；导出依赖桌面应用的 `orca.files.saveAs`；远程图片与视频不会内嵌。
- 仅支持桌面应用的隔离帧（Orca 1.4.248+）。

## License & disclaimer · 许可与声明

- Code is released under the [MIT License](LICENSE). Bundled third-party components and licenses are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- MarkBrief for Orca is an unofficial community plugin, not affiliated with or endorsed by the Markmap project or the Orca team. Mind map rendering is built on the open-source `markmap-lib` / `markmap-view` (MIT). "MarkBrief" refers to Markdown + a brief, graspable view for human-agent teams.
- 本项目代码以 [MIT License](LICENSE) 发布；打包的第三方组件与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 本项目是社区非官方插件，与 Markmap 项目及 Orca 团队均无隶属或背书关系；思维导图渲染基于开源的 `markmap-lib` / `markmap-view`（MIT）。“MarkBrief” 取意于 Markdown + 让人快速抓住重点的简报式视图，服务于 human-agent team。
