/**
 * All editor styling, injected as one <style> element. Colors come from Orca's --orca-* theme
 * variables so light and dark themes (and live theme switches) work without a reload.
 */
export const STYLES = `
:root { color-scheme: light dark; }
*, *::before, *::after { box-sizing: border-box; }
html, body { height: 100%; }
body {
  margin: 0;
  overflow: hidden;
  background: var(--orca-background, #ffffff);
  color: var(--orca-foreground, #1f2328);
  font-family: var(--orca-font-sans, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif);
  font-size: 13px;
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
button, input { font: inherit; color: inherit; }
[hidden] { display: none !important; }

/* ── Canvas ─────────────────────────────────────────────────────────────── */
.mm-app {
  --mm-dot: rgba(127, 127, 127, 0.22);
  --mm-surface: var(--orca-card, var(--orca-background, #ffffff));
  --mm-border: var(--orca-border, rgba(127, 127, 127, 0.24));
  --mm-shadow: 0 1px 2px rgba(0, 0, 0, 0.05), 0 8px 24px -12px rgba(0, 0, 0, 0.22);
  --mm-text-muted: var(--orca-muted-foreground, #6b7280);
  --mm-hover: var(--orca-accent, rgba(127, 127, 127, 0.14));
  --mm-hover-fg: var(--orca-accent-foreground, var(--orca-foreground, #1f2328));
  --mm-focus: var(--orca-ring, #3b82f6);
  --mm-primary: var(--orca-primary, #2563eb);
  --mm-danger: var(--orca-destructive, #dc2626);
  --mm-highlight: rgba(59, 130, 246, 0.15);
  --mm-search-bg: rgba(245, 158, 11, 0.22);
  --mm-search-ring: rgba(217, 119, 6, 0.45);
  --mm-search-current-bg: rgba(59, 130, 246, 0.2);
  --mm-search-current-ring: rgba(37, 99, 235, 0.5);
  --mm-diff-added: rgba(16, 185, 129, 0.22);
  --mm-diff-added-ring: rgba(16, 185, 129, 0.65);
  --mm-diff-modified: rgba(245, 158, 11, 0.24);
  --mm-diff-modified-ring: rgba(245, 158, 11, 0.7);
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: var(--orca-background, #ffffff);
  background-image: radial-gradient(circle, var(--mm-dot) 1px, transparent 1.3px);
  background-size: 22px 22px;
  background-position: 11px 11px;
  user-select: none;
  -webkit-user-select: none;
}
@supports (color: color-mix(in srgb, red, blue)) {
  .mm-app {
    --mm-highlight: color-mix(in srgb, var(--mm-primary) 15%, transparent);
    --mm-search-bg: color-mix(in srgb, #f59e0b 22%, transparent);
    --mm-search-ring: color-mix(in srgb, #d97706 45%, transparent);
    --mm-search-current-bg: color-mix(in srgb, var(--mm-primary) 20%, transparent);
    --mm-search-current-ring: color-mix(in srgb, var(--mm-primary) 50%, transparent);
    --mm-diff-added: color-mix(in srgb, #10b981 24%, transparent);
    --mm-diff-added-ring: color-mix(in srgb, #10b981 68%, transparent);
    --mm-diff-modified: color-mix(in srgb, #f59e0b 26%, transparent);
    --mm-diff-modified-ring: color-mix(in srgb, #f59e0b 72%, transparent);
  }
}
.mm-stage { position: absolute; inset: 0; }
.mm-svg {
  display: block;
  width: 100%;
  height: 100%;
  outline: none;
  touch-action: none;
  cursor: grab;
}
.mm-svg:active { cursor: grabbing; }
.mm-app.is-empty .mm-svg,
.mm-app.is-empty .mm-chip,
.mm-app.is-empty .mm-toolbar,
.mm-app.is-empty .mm-hint,
.mm-app.has-error .mm-svg,
.mm-app.has-error .mm-chip,
.mm-app.has-error .mm-toolbar,
.mm-app.has-error .mm-hint,
.mm-app.is-searching .mm-chip { display: none; }

/* ── Markmap nodes, themed through its CSS variables ────────────────────── */
.mm-app .markmap {
  --markmap-text-color: var(--orca-foreground, #1f2328);
  --markmap-font: 400 14px/1.5 var(--orca-font-sans, ui-sans-serif, system-ui, sans-serif);
  --markmap-max-width: 320px;
  --markmap-a-color: var(--mm-primary);
  --markmap-a-hover-color: var(--mm-primary);
  --markmap-code-bg: var(--orca-muted, rgba(127, 127, 127, 0.12));
  --markmap-code-color: var(--orca-foreground, #1f2328);
  --markmap-highlight-bg: rgba(250, 204, 21, 0.34);
  --markmap-circle-open-bg: var(--orca-background, #ffffff);
  --markmap-table-border: 1px solid var(--orca-border, rgba(127, 127, 127, 0.28));
  --markmap-highlight-node-bg: var(--mm-highlight);
}
.mm-app .markmap-foreign { display: inline-block; color: inherit; cursor: default; }
.mm-app .markmap-node[data-depth='1'] .markmap-foreign {
  font-size: 15.5px;
  font-weight: 600;
  letter-spacing: -0.01em;
}
.mm-app .markmap-node[data-depth='2'] .markmap-foreign { font-weight: 500; }
.mm-app .markmap-node > circle { transition: stroke-width 0.12s ease; }
.mm-app .markmap-node > circle:hover { stroke-width: 2.5px; }
.mm-app .markmap-highlight rect { rx: 6px; ry: 6px; }
.mm-app .markmap-foreign a { color: var(--mm-primary); text-decoration: none; cursor: pointer; }
.mm-app .markmap-foreign a:hover { text-decoration: underline; }
.mm-app .markmap-foreign code {
  font-family: var(--orca-font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
  font-size: 0.9em;
  padding: 1px 5px;
  border-radius: 4px;
}
.mm-app .markmap-foreign pre { margin: 4px 0 0; }
.mm-app .markmap-foreign pre > code {
  display: block;
  padding: 8px 10px;
  border-radius: 6px;
  overflow: hidden;
  white-space: pre;
  line-height: 1.45;
  background: var(--orca-muted, rgba(127, 127, 127, 0.12));
}
.mm-app .markmap-foreign table { font-size: 0.92em; }
.mm-app .markmap-foreign th, .mm-app .markmap-foreign td { padding: 2px 6px; }
.mm-app .markmap-foreign img { max-width: 100%; height: auto; border-radius: 4px; }
.mm-app .markmap-foreign .katex-display { margin: 0.25em 0; }
.mm-app .markmap-foreign .katex { font-size: 1.08em; }

/* highlight.js tokens (GitHub light / dark), scoped to node content */
.mm-app .markmap-foreign .hljs-doctag,
.mm-app .markmap-foreign .hljs-keyword,
.mm-app .markmap-foreign .hljs-meta .hljs-keyword,
.mm-app .markmap-foreign .hljs-template-tag,
.mm-app .markmap-foreign .hljs-template-variable,
.mm-app .markmap-foreign .hljs-type,
.mm-app .markmap-foreign .hljs-variable.language_ { color: #cf222e; }
.mm-app .markmap-foreign .hljs-title,
.mm-app .markmap-foreign .hljs-title.class_,
.mm-app .markmap-foreign .hljs-title.class_.inherited__,
.mm-app .markmap-foreign .hljs-title.function_ { color: #8250df; }
.mm-app .markmap-foreign .hljs-attr,
.mm-app .markmap-foreign .hljs-attribute,
.mm-app .markmap-foreign .hljs-literal,
.mm-app .markmap-foreign .hljs-meta,
.mm-app .markmap-foreign .hljs-number,
.mm-app .markmap-foreign .hljs-operator,
.mm-app .markmap-foreign .hljs-selector-attr,
.mm-app .markmap-foreign .hljs-selector-class,
.mm-app .markmap-foreign .hljs-selector-id,
.mm-app .markmap-foreign .hljs-variable { color: #0550ae; }
.mm-app .markmap-foreign .hljs-meta .hljs-string,
.mm-app .markmap-foreign .hljs-regexp,
.mm-app .markmap-foreign .hljs-string { color: #0a3069; }
.mm-app .markmap-foreign .hljs-built_in,
.mm-app .markmap-foreign .hljs-symbol { color: #953800; }
.mm-app .markmap-foreign .hljs-code,
.mm-app .markmap-foreign .hljs-comment,
.mm-app .markmap-foreign .hljs-formula { color: #6e7781; }
.mm-app .markmap-foreign .hljs-name,
.mm-app .markmap-foreign .hljs-quote,
.mm-app .markmap-foreign .hljs-selector-pseudo,
.mm-app .markmap-foreign .hljs-selector-tag { color: #116329; }
.mm-app .markmap-foreign .hljs-section { color: #0550ae; font-weight: 600; }
.mm-app .markmap-foreign .hljs-bullet { color: #735c0f; }
.mm-app .markmap-foreign .hljs-emphasis { font-style: italic; }
.mm-app .markmap-foreign .hljs-strong { font-weight: 700; }
.mm-app .markmap-foreign .hljs-addition { color: #116329; background-color: rgba(46, 160, 67, 0.15); }
.mm-app .markmap-foreign .hljs-deletion { color: #82071e; background-color: rgba(248, 81, 73, 0.15); }
html.dark .mm-app .markmap-foreign .hljs-doctag,
html.dark .mm-app .markmap-foreign .hljs-keyword,
html.dark .mm-app .markmap-foreign .hljs-meta .hljs-keyword,
html.dark .mm-app .markmap-foreign .hljs-template-tag,
html.dark .mm-app .markmap-foreign .hljs-template-variable,
html.dark .mm-app .markmap-foreign .hljs-type,
html.dark .mm-app .markmap-foreign .hljs-variable.language_ { color: #ff7b72; }
html.dark .mm-app .markmap-foreign .hljs-title,
html.dark .mm-app .markmap-foreign .hljs-title.class_,
html.dark .mm-app .markmap-foreign .hljs-title.class_.inherited__,
html.dark .mm-app .markmap-foreign .hljs-title.function_ { color: #d2a8ff; }
html.dark .mm-app .markmap-foreign .hljs-attr,
html.dark .mm-app .markmap-foreign .hljs-attribute,
html.dark .mm-app .markmap-foreign .hljs-literal,
html.dark .mm-app .markmap-foreign .hljs-meta,
html.dark .mm-app .markmap-foreign .hljs-number,
html.dark .mm-app .markmap-foreign .hljs-operator,
html.dark .mm-app .markmap-foreign .hljs-selector-attr,
html.dark .mm-app .markmap-foreign .hljs-selector-class,
html.dark .mm-app .markmap-foreign .hljs-selector-id,
html.dark .mm-app .markmap-foreign .hljs-variable { color: #79c0ff; }
html.dark .mm-app .markmap-foreign .hljs-meta .hljs-string,
html.dark .mm-app .markmap-foreign .hljs-regexp,
html.dark .mm-app .markmap-foreign .hljs-string { color: #a5d6ff; }
html.dark .mm-app .markmap-foreign .hljs-built_in,
html.dark .mm-app .markmap-foreign .hljs-symbol { color: #ffa657; }
html.dark .mm-app .markmap-foreign .hljs-code,
html.dark .mm-app .markmap-foreign .hljs-comment,
html.dark .mm-app .markmap-foreign .hljs-formula { color: #8b949e; }
html.dark .mm-app .markmap-foreign .hljs-name,
html.dark .mm-app .markmap-foreign .hljs-quote,
html.dark .mm-app .markmap-foreign .hljs-selector-pseudo,
html.dark .mm-app .markmap-foreign .hljs-selector-tag { color: #7ee787; }
html.dark .mm-app .markmap-foreign .hljs-section { color: #79c0ff; font-weight: 600; }
html.dark .mm-app .markmap-foreign .hljs-bullet { color: #f2cc60; }
html.dark .mm-app .markmap-foreign .hljs-addition { color: #aff5b4; background-color: rgba(46, 160, 67, 0.22); }
html.dark .mm-app .markmap-foreign .hljs-deletion { color: #ffdcd7; background-color: rgba(248, 81, 73, 0.22); }

/* ── Floating title + stats chip ────────────────────────────────────────── */
.mm-chip {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  max-width: min(44vw, 340px);
  padding: 0 11px 0 9px;
  border: 1px solid var(--mm-border);
  border-radius: 9px;
  background: var(--mm-surface);
  background: color-mix(in srgb, var(--mm-surface) 88%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: var(--mm-shadow);
  color: var(--orca-foreground, #1f2328);
  font-size: 12px;
  line-height: 1;
  pointer-events: none;
}
.mm-chip-icon { width: 17px; height: 17px; flex: none; color: var(--mm-primary); }
.mm-chip-icon svg { display: block; width: 100%; height: 100%; }
.mm-chip-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
}
.mm-chip-sep { flex: none; color: var(--mm-text-muted); opacity: 0.7; }
.mm-chip-stats {
  flex: none;
  color: var(--mm-text-muted);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* ── Floating toolbar ───────────────────────────────────────────────────── */
.mm-toolbar {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 1px;
  max-width: calc(100vw - 24px);
  padding: 4px;
  border: 1px solid var(--mm-border);
  border-radius: 10px;
  background: var(--mm-surface);
  background: color-mix(in srgb, var(--mm-surface) 90%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: var(--mm-shadow);
}
.mm-toolbar:focus-within {
  border-color: rgba(59, 130, 246, 0.45);
  border-color: color-mix(in srgb, var(--mm-focus) 50%, var(--mm-border));
}
.mm-btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--mm-text-muted);
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.mm-btn svg { display: block; width: 16px; height: 16px; }
.mm-btn:hover { background: var(--mm-hover); color: var(--mm-hover-fg); }
.mm-btn:active { background: var(--mm-hover); }
.mm-btn:focus-visible { outline: 2px solid var(--mm-focus); outline-offset: 1px; }
.mm-btn:disabled { opacity: 0.35; cursor: default; pointer-events: none; }
.mm-sep { flex: none; width: 1px; height: 18px; margin: 0 4px; background: var(--mm-border); }
.mm-zoom {
  width: auto;
  min-width: 46px;
  padding: 0 6px;
  font-size: 11.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
}
.mm-search {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  min-width: 0;
  height: 30px;
  padding-left: 4px;
}
.mm-search-input {
  width: 158px;
  min-width: 56px;
  height: 28px;
  padding: 0 4px;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--orca-foreground, #1f2328);
  font-size: 12.5px;
  user-select: text;
  -webkit-user-select: text;
}
.mm-search-input::placeholder { color: var(--mm-text-muted); opacity: 0.85; }
.mm-search-count {
  flex: none;
  min-width: 34px;
  padding: 0 2px;
  text-align: center;
  color: var(--mm-text-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.mm-search-count.is-empty { min-width: 0; color: var(--mm-danger); }
.mm-search .mm-btn { width: 26px; height: 26px; }
.mm-search .mm-btn svg { width: 14px; height: 14px; }

/* ── Shortcut hint ──────────────────────────────────────────────────────── */
.mm-hint {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 2;
  display: block;
  max-width: calc(100vw - 24px);
  padding: 6px 10px;
  overflow: hidden;
  border: 1px solid var(--mm-border);
  border-radius: 8px;
  background: var(--mm-surface);
  background: color-mix(in srgb, var(--mm-surface) 82%, transparent);
  -webkit-backdrop-filter: blur(8px);
  backdrop-filter: blur(8px);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
  color: var(--mm-text-muted);
  font-size: 11.5px;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}

/* ── Expand-level control ───────────────────────────────────────────────── */
.mm-levels {
  display: flex;
  align-items: center;
  flex: none;
  gap: 1px;
  padding: 2px;
  border-radius: 8px;
  background: var(--orca-muted, rgba(127, 127, 127, 0.1));
}
.mm-level {
  appearance: none;
  -webkit-appearance: none;
  flex: none;
  min-width: 24px;
  height: 26px;
  padding: 0 5px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--mm-text-muted);
  font-size: 11.5px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.12s ease, color 0.12s ease;
}
.mm-level-all { padding: 0 7px; }
.mm-level:hover { background: var(--mm-hover); color: var(--mm-hover-fg); }
.mm-level.is-active {
  background: var(--mm-surface);
  color: var(--mm-primary);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.14);
}
.mm-level:focus-visible { outline: 2px solid var(--mm-focus); outline-offset: 1px; }

/* ── Popover menus (export, node context menu) and toast ────────────────── */
.mm-menu {
  position: fixed;
  z-index: 6;
  min-width: 190px;
  padding: 4px;
  border: 1px solid var(--mm-border);
  border-radius: 10px;
  background: var(--mm-surface);
  background: color-mix(in srgb, var(--mm-surface) 96%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: var(--mm-shadow);
}
.mm-export-menu {
  position: absolute;
  top: 52px;
  right: 12px;
  z-index: 6;
  min-width: 148px;
}
.mm-node-menu { min-width: 208px; }
.mm-menu-item {
  appearance: none;
  -webkit-appearance: none;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--orca-foreground, #1f2328);
  font-size: 12.5px;
  line-height: 1.3;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.mm-menu-item svg { display: block; width: 14px; height: 14px; flex: none; color: var(--mm-text-muted); }
.mm-menu-item:hover, .mm-menu-item:focus-visible {
  background: var(--mm-hover);
  color: var(--mm-hover-fg);
  outline: none;
}
.mm-menu-item:hover svg, .mm-menu-item:focus-visible svg { color: currentColor; }
.mm-toast {
  position: absolute;
  left: 50%;
  bottom: 52px;
  z-index: 7;
  transform: translateX(-50%);
  padding: 8px 14px;
  border: 1px solid var(--mm-border);
  border-radius: 999px;
  background: var(--mm-surface);
  background: color-mix(in srgb, var(--mm-surface) 94%, transparent);
  box-shadow: var(--mm-shadow);
  color: var(--orca-foreground, #1f2328);
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  pointer-events: none;
  animation: mm-toast-in 0.16s ease-out;
}
@keyframes mm-toast-in {
  from { opacity: 0; transform: translate(-50%, 6px); }
  to { opacity: 1; transform: translate(-50%, 0); }
}

/* ── Diff pulse for live agent edits ────────────────────────────────────── */
@keyframes mm-diff-added {
  0% { background-color: var(--mm-diff-added); box-shadow: 0 0 0 2px var(--mm-diff-added-ring); }
  55% { background-color: var(--mm-diff-added); box-shadow: 0 0 0 2px var(--mm-diff-added-ring); }
  100% { background-color: transparent; box-shadow: 0 0 0 2px transparent; }
}
@keyframes mm-diff-modified {
  0% { background-color: var(--mm-diff-modified); box-shadow: 0 0 0 2px var(--mm-diff-modified-ring); }
  55% { background-color: var(--mm-diff-modified); box-shadow: 0 0 0 2px var(--mm-diff-modified-ring); }
  100% { background-color: transparent; box-shadow: 0 0 0 2px transparent; }
}

/* ── Empty and error cards ──────────────────────────────────────────────── */
.mm-overlay {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: none;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.mm-app.is-empty .mm-empty, .mm-app.has-error .mm-error { display: flex; }
.mm-overlay::before {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--orca-background, #ffffff);
  opacity: 0.55;
}
.mm-card {
  position: relative;
  width: min(360px, 100%);
  padding: 22px 24px 20px;
  border: 1px solid var(--mm-border);
  border-radius: 14px;
  background: var(--mm-surface);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.04), 0 16px 40px -16px rgba(0, 0, 0, 0.25);
  text-align: left;
  user-select: text;
  -webkit-user-select: text;
}
.mm-card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.12);
  background: color-mix(in srgb, var(--mm-primary) 12%, transparent);
  color: var(--mm-primary);
}
.mm-card-icon svg { width: 20px; height: 20px; }
.mm-card.is-error .mm-card-icon {
  background: rgba(220, 38, 38, 0.12);
  background: color-mix(in srgb, var(--mm-danger) 12%, transparent);
  color: var(--mm-danger);
}
.mm-card h2 {
  margin: 0 0 6px;
  color: var(--orca-foreground, #1f2328);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}
.mm-card p {
  margin: 0;
  color: var(--mm-text-muted);
  font-size: 12.5px;
  line-height: 1.6;
}
.mm-sample-label { margin: 14px 0 6px !important; font-size: 11px !important; font-weight: 500; letter-spacing: 0.02em; }
.mm-sample {
  margin: 0;
  padding: 10px 12px;
  overflow-x: auto;
  border-radius: 8px;
  background: var(--orca-muted, rgba(127, 127, 127, 0.1));
  color: var(--orca-foreground, #1f2328);
  font: 12px/1.6 var(--orca-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  white-space: pre;
}
.mm-error-detail {
  margin-top: 10px !important;
  font-family: var(--orca-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11.5px !important;
  overflow-wrap: anywhere;
}

/* ── Narrow panes ───────────────────────────────────────────────────────── */
@media (max-width: 760px) {
  .mm-hint { display: none; }
  .mm-chip-stats, .mm-chip-sep { display: none; }
}
@media (max-width: 660px) {
  .mm-chip { display: none; }
}
@media (max-width: 540px) {
  .mm-search-input { width: 104px; }
  .mm-sep { margin: 0 2px; }
}
@media (max-width: 540px) {
  .mm-level { min-width: 22px; padding: 0 4px; }
  .mm-level-all { padding: 0 6px; }
}
@media (max-width: 450px) {
  .mm-zoom { display: none; }
  .mm-search-input { width: 64px; }
  .mm-search-count { min-width: 0; }
  .mm-level { min-width: 21px; padding: 0 3px; height: 24px; }
  .mm-level-all { padding: 0 5px; }
  .mm-sep { margin: 0 2px; }
  .mm-overlay { padding: 14px; }
  .mm-card { padding: 18px 18px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .mm-btn, .mm-app .markmap-node > circle, .mm-level { transition: none; }
  .mm-toast { animation: none; }
}
`
