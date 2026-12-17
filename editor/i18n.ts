export type Lang = 'zh' | 'en'

type Vars = Record<string, string | number>
type Message = string | ((vars: Vars) => string)

const MESSAGES: Record<Lang, Record<string, Message>> = {
  en: {
    svgLabel: 'Markmap mind map',
    toolbarLabel: 'Markmap toolbar',
    stats: (v) => `${v.nodes} ${Number(v.nodes) === 1 ? 'node' : 'nodes'} · depth ${v.depth}`,
    searchHint: 'Search nodes (Ctrl/⌘+F)',
    searchPlaceholder: 'Search nodes…',
    searchInputLabel: 'Search nodes',
    prevMatch: 'Previous match (Shift+Enter)',
    nextMatch: 'Next match (Enter)',
    clearSearch: 'Clear search (Esc)',
    noMatches: 'No matches',
    resultCount: '{current}/{total}',
    collapseHint: 'Collapse to first level',
    expandHint: 'Expand all branches',
    zoomIn: 'Zoom in (+)',
    zoomOut: 'Zoom out (−)',
    zoomReset: 'Zoom {percent}%, click to reset to 100%',
    fit: 'Fit to view (0)',
    hint: 'Scroll to zoom · Drag to pan · Click a dot to fold · Ctrl/⌘-click to fold all below',
    hintMac: 'Scroll to pan · Pinch to zoom · Click a dot to fold · ⌘-click to fold all below',
    emptyTitle: 'Nothing to map yet',
    emptyBody:
      'Add Markdown headings or lists in the Source view — the map updates as the file changes.',
    emptySampleLabel: 'For example',
    emptySample: '# Topic\n## Branch\n### Point\n- Detail',
    errorTitle: "Couldn't render this Markmap",
    errorBody: 'Check the Markdown; this view retries when the file changes.'
  },
  zh: {
    svgLabel: 'Markmap 思维导图',
    toolbarLabel: 'Markmap 工具栏',
    stats: (v) => `${v.nodes} 个节点 · ${v.depth} 层`,
    searchHint: '搜索节点 (Ctrl/⌘+F)',
    searchPlaceholder: '搜索节点…',
    searchInputLabel: '搜索节点',
    prevMatch: '上一个匹配 (Shift+Enter)',
    nextMatch: '下一个匹配 (Enter)',
    clearSearch: '清除搜索 (Esc)',
    noMatches: '无匹配',
    resultCount: '{current}/{total}',
    collapseHint: '折叠到第一层',
    expandHint: '展开全部分支',
    zoomIn: '放大 (+)',
    zoomOut: '缩小 (−)',
    zoomReset: '缩放 {percent}%，点击重置为 100%',
    fit: '适应窗口 (0)',
    hint: '滚轮缩放 · 拖拽平移 · 点击圆点折叠 · Ctrl/⌘ 点击递归折叠',
    hintMac: '滚动平移 · 双指捏合缩放 · 点击圆点折叠 · ⌘ 点击递归折叠',
    emptyTitle: '还没有可显示的内容',
    emptyBody: '在 Source 视图中添加 Markdown 标题或列表，这里会随文件内容自动更新。',
    emptySampleLabel: '例如',
    emptySample: '# 主题\n## 分支\n### 要点\n- 细节',
    errorTitle: '无法渲染这个 Markmap',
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
