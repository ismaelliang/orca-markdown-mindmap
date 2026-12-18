# Third-party notices

MarkBrief for Orca is MIT-licensed (see [LICENSE](LICENSE)). The bundled files under
`editor/vendor/` include the following open-source packages, built from the versions pinned in
`tools/package-lock.json`. Their license texts are available in the upstream packages.

## Bundled into `editor/vendor/markmap.js`

| Package | Version | License | Copyright |
| --- | --- | --- | --- |
| markmap-lib | 0.18.13 | MIT | Gerald / Markmap contributors |
| markmap-view | 0.18.13 | MIT | Gerald / Markmap contributors |
| markmap-common | 0.18.9 | MIT | Gerald / Markmap contributors |
| markmap-html-parser | 0.18.11 | MIT | Gerald / Markmap contributors |
| d3, d3-zoom, d3-selection, d3-transition, d3-timer and other d3 modules | 7.9.2 | ISC | Mike Bostock |
| markdown-it | 14.3.4 | MIT | Vitaly Puzrin, Alex Kocharin |
| markdown-it-ins, markdown-it-sub, markdown-it-sup, markdown-it-mark | 4.x / 2.x | MIT | Vitaly Puzrin, Alex Kocharin |
| @vscode/markdown-it-katex | 1.1.2 | MIT | Microsoft Corporation and contributors |
| highlight.js | 11.13.0 | BSD-3-Clause | Ivan Sagalaev, Josh Goebel and contributors |
| KaTeX | 0.16.47 | MIT | Khan Academy and contributors |
| yaml | 2.9.1 | ISC | Eemeli Aro |
| prismjs | 1.30.0 | MIT | Lea Verou |
| @babel/runtime | 7.29.20 | MIT | The Babel Team |
| npm2url | 0.2.4 | MIT | Gerald |
| @gera2ld/jsx-dom | 2.2.2 | ISC | Gerald |

## Bundled under `editor/vendor/katex/`

KaTeX 0.16.47 (MIT): `katex.min.css` and the WOFF2 font files under `fonts/`, copied from the
`katex` npm package.

## Build-time only

esbuild 0.28.2 (MIT) and TypeScript 5.9.3 (Apache-2.0) are used by `tools/build.mjs` and
`npm run typecheck`; they are not part of the installed plugin.

## License summaries

- **MIT**: Permission is granted to use, copy, modify, merge, publish, distribute, sublicense and
  sell copies, provided the copyright and permission notice are included. The software is provided
  "as is", without warranty of any kind.
- **ISC**: Permission to use, copy, modify and distribute this software for any purpose with or
  without fee is granted, provided the copyright and permission notice appear in all copies. The
  software is provided "as is".
- **BSD-3-Clause** (highlight.js): Redistribution and use in source and binary forms, with or
  without modification, are permitted provided the copyright notice, conditions and disclaimer are
  retained; neither the name of the copyright holder nor contributors may be used to endorse
  derived products without permission.
