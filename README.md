# Markdown Mindmap for Orca

**English:** Markdown Mindmap for Orca turns `.md` files into an interactive [Markmap](https://markmap.js.org/) mind map right inside Orca: pan and zoom, fold branches, search nodes, and follow Orca's light and dark themes. It is an unofficial community plugin built on `markmap-lib` + `markmap-view` 0.18.13; all assets (including KaTeX fonts and code highlighting) ship offline, with no network access and no capabilities.

[Open in Orca](https://orca.dev/plugins/ismaelliang.markdown-mindmap?catalog=community) · [Source on GitHub](https://github.com/ismaelliang/orca-markdown-mindmap)

![Markdown Mindmap for Orca cover](images/cover.png)

![English launch plan example in light theme](images/screenshot-light.png)

![DDIA reading notes in dark theme](images/screenshot-dark.png)

> 截图为英文界面与英文示例文档；插件界面同时支持简体中文与英文（跟随 `orca.locale`），配色、字体和边框跟随当前 Orca 主题。

## 安装

- **社区目录**：Orca → 设置 → 插件，搜索 **Markdown Mindmap for Orca**（作者 `ismaelliang`），或点击 [Open in Orca](https://orca.dev/plugins/ismaelliang.markdown-mindmap?catalog=community)。
- **命令行**：`orca plugin install ismaelliang.markdown-mindmap`（从社区目录）或 `orca plugin install ismaelliang/orca-markdown-mindmap`（从 Git 仓库，自动选最新的 `vX.Y.Z` tag）。
- 需要 **Orca 桌面应用 1.4.248 及以上**（使用 `"frame": "isolated"` 隔离帧；浏览器客户端或关闭隔离帧时会回退到 Source）。

## 怎么打开

- **`.md` / `.markdown`**：这两类是 Orca 自带的核心文件类型，默认用 Source 打开。点击编辑器右上角的视图切换，选择 **Mindmap** 即可。
- **`.markmap.md` / `.mm.md`**：后缀更长且不属于核心类型，会**默认用思维导图（Mindmap）打开**。如果希望某个文件一打开就是思维导图，用它命名即可。
- 可直接试用的示例在 [`examples/`](examples)：
  - `examples/atlas-launch-en.md`：英文发布计划，52 个节点、5 层，包含嵌套标题/列表、表格、任务列表、代码块、链接。
  - `examples/atlas-launch.md`：同内容的中文版。
  - `examples/reading-notes.markmap.md`：英文读书笔记，演示 front matter 配置（自定义配色、`initialExpandLevel: 2`、`maxWidth`），并且因为后缀会直接以思维导图打开。

## 交互

| 操作 | 效果 |
| --- | --- |
| 滚轮 / 拖拽 | 缩放 / 平移画布（macOS 默认滚动平移、双指捏合或 Ctrl+滚轮缩放，与 markmap 默认一致） |
| 点击节点圆点 | 折叠 / 展开该分支（带过渡动画） |
| Ctrl/⌘ + 点击圆点 | 递归折叠 / 展开整棵子树 |
| 双击画布空白 | 放大（d3-zoom 默认行为） |
| 点击节点内链接 | 通过 `orca.shell.openExternal` 打开 `http(s):` / `mailto:` 链接 |
| `Ctrl/⌘+F` 或 `/` | 打开搜索 |
| `Enter` / `Shift+Enter` | 下一个 / 上一个匹配（也可点搜索框旁的上下按钮） |
| `Esc` | 关闭搜索并清除高亮 |
| `+` / `-` | 放大 / 缩小 |
| `0` | 适应窗口 |

右上角工具栏（从左到右）：搜索、展开全部分支、折叠到第一层、缩小、缩放比例（点击回到 100%）、放大、适应窗口。
左上角显示文档标题、节点总数和层数；底部提示当前平台的常用操作。

搜索细节：

- 实时匹配节点纯文本（忽略大小写、HTML 标签和实体），中文输入法组合输入期间不会触发中间态搜索。
- 所有匹配项都有高亮，当前项额外高亮并自动居中；若匹配项在折叠的分支里，会自动展开其祖先节点。
- 文档在外部更新后，搜索会针对新树自动重跑并保留当前匹配位置（越界时回退）。

其他行为：

- **实时同步**：在 Source 视图或磁盘上修改文件，编辑器会在约 160ms 防抖后重绘，并按“从根到节点的标题链”保留已有分支的折叠/展开状态；新分支使用 front matter 的 `initialExpandLevel`（默认全部展开）。
- **主题**：监听 `orca.on('theme')`，在浅色/深色切换时重新推导分支配色与根节点颜色；背景、浮层、文字、边框全部使用 `--orca-*` 变量。
- **空文档**：空文件（或只有不带 `title` 的 front matter）时显示引导卡片；重新有内容后自动恢复。
- **错误**：渲染失败时显示错误卡片与错误信息，下一次文件变化时自动重试。
- **界面语言**：跟随 `orca.locale`，目前提供简体中文与英文。

## Front matter

在文件开头可以使用 markmap 官方支持的 `markmap:` 配置块（由 `markmap-lib` 解析）：

```yaml
---
title: DDIA — Reading Notes
markmap:
  color:
    - '#e11d48'
    - '#7c3aed'
    - '#0891b2'
    - '#ea580c'
  colorFreezeLevel: 2
  initialExpandLevel: 2
  maxWidth: 280
  duration: 300
---
```

支持并生效的字段：`color`、`colorFreezeLevel`、`lineWidth`、`maxWidth`、`initialExpandLevel`、
`duration`、`fitRatio`、`maxInitialScale`、`spacingHorizontal`、`spacingVertical`、`paddingX`、
`nodeMinHeight`、`autoFit`、`zoom`、`pan`；`title` 会显示在左上角标题胶囊里。

- `initialExpandLevel: 2`：只展开到第一层分支（根节点算第 1 层）；`-1`（默认）全部展开。搜索和工具栏的“展开全部”不受影响。
- 不写 `color` 时使用内置的浅色/深色调色板，根节点使用当前主题的前景色；写了 `color` 就完全按你的配色（根节点也使用调色板第一色）。
- `extraCss` / `extraJs` 会被忽略（无法联网加载外部资源）。
- 为了在编辑器中更易读，默认值做了少量覆盖：`maxWidth: 320`、`fitRatio: 0.9`、`maxInitialScale: 1.1`、`duration: 380`、`colorFreezeLevel: 2`（未在 front matter 指定时）。

Markdown 结构就是 markmap 的规则：标题（`#`–`######`）和列表项成为节点；表格、围栏代码块、独立图片作为所在标题的子节点。
上游 `markmap-html-parser` 对同一父节点下混排“列表 + 表格/代码块”只保留后出现的一类，所以请把表格、代码块放在各自的小标题下（参考 `examples/atlas-launch-en.md`）。

## 权限、隐私与兼容性

- 插件是 `sandboxed-ui` 自定义编辑器，**不申请任何 capability**，不包含 worker，不访问网络、不收集遥测。
- 只通过 `orca.document.session` 读取当前打开的文档内容并监听外部修改，不会写回文件（编辑在 Source 视图或外部编辑器中进行）。
- 节点里的链接只有在用户点击时才交给 `orca.shell.openExternal`，由 Orca 按域名提示确认。
- 需要桌面应用隔离帧；在浏览器客户端或关闭隔离帧时，Orca 会回退到 Source 并给出提示。

## 开发

```
orca-plugin.json            清单：sandboxed-ui 自定义编辑器，注册 .md/.markdown/.markmap.md/.mm.md
editor/
  main.ts                   入口：界面模板、工具栏/搜索/键盘交互、文档同步与主题监听
  view.ts                   MarkmapView：封装 markmap-view，折叠状态、搜索高亮/跳转、缩放、主题重算
  model.ts                  纯函数：HTML 转文本、节点统计、折叠快照/恢复、搜索、展开祖先（无 DOM 依赖）
  options.ts                front matter + Orca 主题 → markmap 选项（调色板、颜色函数等）
  i18n.ts                   中英文文案
  styles.ts                 全部样式（CSS 字符串）
  sync.ts                   唯一接触 orca.document.session 的地方（只读视图）
  vendor/
    markmap.js              由 tools/build.mjs 生成的 ESM 包（markmap-lib + markmap-view + d3）
    markmap.d.ts            手写的 vendor 类型声明
    katex/                  KaTeX 样式与 woff2 字体（离线公式渲染）
  model.test.ts             纯函数单元测试
  sync.test.ts              mockEditorHost 文档同步测试
examples/                   示例 Markdown
images/                     图标、封面与截图
tools/                      构建脚本与依赖（node_modules 不入库）
```

本地开发：

```sh
orca plugin validate .
orca plugin dev load .        # 首次会打印权限与 --approve <fingerprint>，确认后重跑
orca plugin open local.markdown-mindmap --editor "$PWD/examples/atlas-launch-en.md"
```

`editor/*.ts` 由 Orca 直接转译加载，不需要构建。只有升级 markmap/KaTeX 或修改 `tools/markmap-entry.ts` 时才需要重新生成 `editor/vendor/`：

```sh
cd tools
npm install
npm run build        # 生成 editor/vendor/markmap.js 与 editor/vendor/katex/
```

当前 vendor 产物约 1.9 MB（`markmap.js`）+ 330 KB（KaTeX CSS 与 woff2 字体）。构建脚本把 `markmap-lib` 指向非 browser 入口的 ESM 构建，因为它的 browser 构建在用到代码高亮/公式时会尝试从 CDN 预加载脚本，而 Orca 隔离帧没有网络；代码高亮配色与 KaTeX 资源都改为本地/内联提供，不产生任何外部请求或 CSP 报错。

检查：

```sh
cd tools && npm run typecheck && cd ..   # tsc -p .
orca plugin test .                       # model.test.ts + sync.test.ts
orca plugin check .                      # 校验清单并静态检查编辑器入口及其全部 import
orca plugin validate .
orca plugin inspect .                    # 查看贡献点、权限与内容哈希
```

`orca plugin shot --editor` 可能在首帧动画完成前截图而得到空画布，确认效果请用 `orca plugin open` 打开真实窗口。本仓库的交互测试（缩放/平移、折叠、递归折叠、搜索跳转与展开、实时更新保留折叠、主题切换、空状态、链接、KaTeX、窄面板、中英文）在模拟 Orca frame API 与 CSP 的无头 Chromium 预览页中完成，并在 Orca 1.4.311 桌面端确认实际渲染正常。

## 已知限制

- 只读可视化：编辑请用 Orca 的 Source 视图或外部编辑器；思维导图视图不会写回文件，也没有节点级编辑。
- 远程图片与相对路径图片不会加载：编辑器拿不到文件路径，隔离帧也不能联网；`data:` 图片可以正常显示。
- `.md` 受 Orca 规则限制只能作为视图切换选项；想要默认打开请使用 `.markmap.md` 或 `.mm.md`。
- 仅在桌面应用的隔离帧中运行；浏览器客户端或关闭隔离帧时会回退到 Source。

## 许可证与声明

- 本项目代码以 [MIT License](LICENSE) 发布。
- 打包的第三方组件与许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 本项目是社区非官方插件，与 Markmap 项目及 Orca 团队均无隶属或背书关系；“Markmap” 指所用的开源思维导图库与格式，插件本身名为 **Markdown Mindmap for Orca**。
