# RRR-1 · RRR Sheets 2026 v1 (MVP) findings · 29 Nov 2026

Live: https://rrr-sheets-2026.pages.dev (new Cloudflare Pages project; no other project touched)
Source: /workspace/rrr-sheets-2026 (git, 127 files) · Artifacts: /workspace/rrr-sheets-2026/releases
Tests: test/smoke.cjs (Playwright) 49/49 pass locally and on the live URL, including offline reload; Electron AppImage build smoke-tested (all 8 apps load).

## Apps
- Docs: rich text (fonts, sizes, B/I/U/S, colors, headings, lists, indent, align, RTL), tables (+/- rows/cols), images, links, page breaks, find/replace, A4/Letter/landscape page view; import .docx/.html/.txt; export .docx, PDF, HTML, print.
- Sheets: HyperFormula engine (~390 functions), multiple sheets, formatting, number formats (PKR/USD/%/date), insert/delete rows/cols, AutoSum, sort (formulas follow rows), filter, undo/redo, copy/paste, charts (7 types, Chart.js); import xlsx/xls/ods/csv; export xlsx (formulas kept), ods, csv.
- Slides: text/shapes/images, drag/resize, 6 themes, 4 layouts, presenter fullscreen, export pptx/PDF/PNG.
- Publisher: 7 templates (flyer, poster, business card, invitation, certificate, social post, blank), 9 page sizes, export PDF/PNG/JPG.
- Base: SQLite (sql.js WASM): tables, field types, datasheet edit, record form, SQL queries, saved views, CSV import/export, .sqlite open/download.
- Developer: CodeMirror HTML/CSS/JS with live preview + console; Sheets macro runner (sandboxed worker).
- Data Compare: text diff (word-level), CSV/XLSX diff by key column or row position; HTML/XLSX report.
- AI Hub: 8 links (AI Markaz, ChatGPT, Grok, Gemini, DeepSeek, Meta AI, Claude, Notion), a note that paid plans are paid by the user, optional bring-your-own API key (kept in localStorage only).

## Packaging
- PWA: installable, offline (Workbox precache 5.3 MB).
- Windows: RRR-Sheets-2026-Setup-1.0.0.exe (NSIS x64, built with wine, unsigned, not run on real Windows).
- Linux: AppImage (tested).
- Android: release APK signed with the RRR key (keys/, back it up!) + debug APK; Capacitor 8, API 24-36. Not run on a device (the emulator didn't boot on the box).
- macOS/iOS: config + steps in README (need a Mac / Apple Developer account).

## Limitations
- Desktop installers are about 120 MB, larger than the Pages 25 MB per-file limit, so they aren't linked on the site yet (host them on GitHub Releases/R2, then add the URLs to public/downloads/manifest.json).
- Exports are faithful for common content only (complex Word/Excel/PowerPoint styling, merged cells, conditional formatting and pivot tables are not supported). There is no real-time collaboration or cloud sync.
- GPL-3.0 licence (because of HyperFormula).
