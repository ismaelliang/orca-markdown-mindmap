export type Lang = 'zh' | 'en'

type Vars = Record<string, string | number>
type Message = string | ((vars: Vars) => string)

const MESSAGES: Record<Lang, Record<string, Message>> = {
  en: {
    svgLabel: 'Markdown mind map',
    toolbarLabel: 'Mindmap toolbar',
    stats: (v) => `${v.nodes} ${Number(v.nodes) === 1 ? 'node' : 'nodes'} · depth ${v.depth}`,
    searchHint: 'Search nodes (Ctrl/⌘+F)',
    searchPlaceholder: 'Search nodes…',
    searchInputLabel: 'Search nodes',
    prevMatch: 'Previous match (Shift+Enter)',
    nextMatch: 'Next match (Enter)',
    clearSearch: 'Clear search (Esc)',
    noMatches: 'No matches',
    resultCount: '{current}/{total}',
    level1Hint: 'Show first level only (1)',
    level2Hint: 'Show first two levels (2)',
    level3Hint: 'Show first three levels (3)',
    levelAllHint: 'Expand all branches (4)',
    levelAllLabel: 'All',
    zoomIn: 'Zoom in (+)',
    zoomOut: 'Zoom out (−)',
    zoomReset: 'Zoom {percent}%, click to reset to 100%',
    fit: 'Fit to view (0)',
    exportTitle: 'Export image',
    exportPng: 'Export PNG',
    exportSvg: 'Export SVG',
    exporting: 'Preparing export…',
    exportedPng: 'PNG exported',
    exportedSvg: 'SVG exported',
    exportCancelled: 'Export cancelled',
    exportFailed: 'Export failed',
    exportUnavailable: 'Export is available in the Orca desktop app',
    copyBranch: 'Copy branch as Markdown',
    copyPath: 'Copy heading path',
    copiedBranch: 'Branch Markdown copied',
    copiedPath: 'Heading path copied',
    copyFailed: 'Copy failed — clipboard is unavailable',
    hint: 'Scroll to zoom · Drag to pan · Click a dot to fold · Keys 1–4 set depth · Right-click to copy',
    hintMac: 'Scroll to pan · Pinch to zoom · Click a dot to fold · Keys 1–4 set depth · Right-click to copy',
    emptyTitle: 'Nothing to map yet',
    emptyBody:
      'Add Markdown headings or lists in the Source view — the map updates as the file changes.',
    emptySampleLabel: 'For example',
    emptySample: '# Topic\n## Branch\n### Point\n- Detail',
    errorTitle: "Couldn't render this mind map",
    errorBody: 'Check the Markdown; this view retries when the file changes.'
  },
  zh: {
    svgLabel: 'Markdown 思维导图',
    toolbarLabel: '思维导图工具栏',
    stats: (v) => `${v.nodes} 个节点 · ${v.depth} 层`,
    searchHint: '搜索节点 (Ctrl/⌘+F)',
    searchPlaceholder: '搜索节点…',
    searchInputLabel: '搜索节点',
    prevMatch: '上一个匹配 (Shift+Enter)',
    nextMatch: '下一个匹配 (Enter)',
    clearSearch: '清除搜索 (Esc)',
    noMatches: '无匹配',
    resultCount: '{current}/{total}',
    level1Hint: '只展开到第一层分支 (1)',
    level2Hint: '展开到第二层分支 (2)',
    level3Hint: '展开到第三层分支 (3)',
    levelAllHint: '展开全部分支 (4)',
    levelAllLabel: '全部',
    zoomIn: '放大 (+)',
    zoomOut: '缩小 (−)',
    zoomReset: '缩放 {percent}%，点击重置为 100%',
    fit: '适应窗口 (0)',
    exportTitle: '导出图片',
    exportPng: '导出 PNG',
    exportSvg: '导出 SVG',
    exporting: '正在准备导出…',
    exportedPng: '已导出 PNG',
    exportedSvg: '已导出 SVG',
    exportCancelled: '已取消导出',
    exportFailed: '导出失败',
    exportUnavailable: '导出需在 Orca 桌面应用中使用',
    copyBranch: '复制该分支 Markdown',
    copyPath: '复制标题路径',
    copiedBranch: '已复制分支 Markdown',
    copiedPath: '已复制标题路径',
    copyFailed: '复制失败：剪贴板不可用',
    hint: '滚轮缩放 · 拖拽平移 · 点击圆点折叠 · 数字键 1–4 切换层级 · 右键节点复制',
    hintMac: '滚动平移 · 双指捏合缩放 · 点击圆点折叠 · 数字键 1–4 切换层级 · 右键节点复制',
    emptyTitle: '还没有可显示的内容',
    emptyBody: '在 Source 视图中添加 Markdown 标题或列表，这里会随文件内容自动更新。',
    emptySampleLabel: '例如',
    emptySample: '# 主题\n## 分支\n### 要点\n- 细节',
    errorTitle: '无法渲染这个思维导图',
    errorBody: '请检查 Markdown 内容，修正后这里会自动重试。'
  }
}

export function detectLang(locale: string | undefined): Lang {
  return locale && locale.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export type Translate = (key: string, vars?: Vars) => string

export function createT(locale: string | undefined): Translate {
  const messages = MESSAGES[detectLang(locale)]
  return (key, vars) => {
    const message = messages[key] ?? MESSAGES.en[key] ?? key
    if (typeof message === 'function') {
      return message(vars ?? {})
    }
    if (!vars) {
      return message
    }
    return message.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in vars ? String(vars[name]) : match
    )
  }
}
