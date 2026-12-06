# RRR Office 2026 — Enterprise Upgrade Roadmap (v2.1)

## Product direction
Evolve the existing RRR Sheets 2026 repository into a cross-platform office suite with a Microsoft 365-style web workspace and separately launchable desktop/mobile apps. Preserve RRR Tech Limited branding, GPL-3.0-or-later licensing, existing files and modules.

## Product surfaces
- Web: responsive workspace/PWA, individual app routes, local-first editing; optional sync/collaboration only with explicit consent.
- Desktop: Windows 10/11 x64 first, Linux x64 and macOS. Separate app windows, Start Menu/Desktop launchers, file associations and offline core.
- Mobile: Android APK/AAB and iOS App Store builds; touch-first layouts, native file picker/share sheet and offline storage.
- Common file layer: DOCX, XLSX, PPTX, PDF, CSV and ODF import/export where supported. Surface conversion warnings for unsupported features.

## Applications
1. RRR Word (Docs)
2. RRR Excel (Sheets)
3. RRR PowerPoint (Slides)
4. RRR Publisher
5. RRR Access (Base / SQLite)
6. RRR Outlook (IMAP/SMTP, CalDAV and supported OAuth providers; never collect mailbox passwords unnecessarily)
7. RRR OneNote (local notebooks, sections, pages, tags and attachments)
8. RRR Developer
9. Data Compare
10. RRR AI Hub (BYOK/free-first; no hidden paid API calls)

## Office 2019 parity scope
- Word: ribbon, page/section layout, styles, columns, tables, images/SVG, captions, footnotes/endnotes, TOC, citations, mail merge, spellcheck, accessibility, comments, tracked changes, print preview, DOCX/PDF.
- Excel: workbook/worksheet management, formula bar, named ranges, tables, filters, conditional formatting, data validation, charts, PivotTables, import/query transforms, what-if analysis, protection, print areas, XLSX/XLS/ODS/CSV, compatibility report. Do not claim VBA compatibility unless implemented and sandboxed.
- PowerPoint: slide master/layouts, themes, transitions, animations, SVG/images/video/audio, charts/tables, notes, presenter view, accessibility, PPTX/PDF export.
- Access: relational schema, indexes, foreign keys, forms, queries, reports, SQL editor, CSV/SQLite import/export, backups.
- Publisher: page sizes, bleed/margins, guides, layers, typography, templates, vector assets and print-ready exports.
- Outlook: email accounts, folders, contacts, calendar and tasks through supported standards/OAuth.
- OneNote: notebooks, sections, pages, attachments, tags, search and offline sync queue.

## Website reference centre
- Searchable shortcut and formula catalogues with copy actions.
- Export keyboard shortcuts to CSV; formula list to CSV and JSON.
- Clearly label newer Excel functions that are not available in Excel 2016.
- Source catalogue from actual app capabilities; do not claim every listed function is tested without automated engine tests.

## Engineering architecture
- Stable app IDs and deep links for each module.
- Electron: isolated windows, strict context isolation, sandbox, protocol allowlist, safe external links, per-app shortcuts and file associations.
- Capacitor: native file/share APIs, app-specific routes, signed Android/iOS packaging and offline asset validation.
- Storage: IndexedDB on web; SQLite/filesystem on native; versioned migrations and export/backup.
- Security: no API secrets in source/client bundles; protect BYOK keys or make session-only the default; CSP, dependency audits, validated imports and safe formula evaluation.
- QA: formula unit tests, import/export corpus, Playwright E2E, Windows/Linux/macOS build matrix, Android instrumentation and iOS archive validation.

## Release gates
1. No release until web build and smoke tests pass.
2. No installer link until the binary exists, checksum matches and clean install/uninstall is tested.
3. No native iOS claim until signed build and App Store approval.
4. No full Office 2019 compatibility claim until a feature matrix and interoperability corpus pass.
5. Prioritize Windows 10 x64; test x86 separately only where dependencies support it.

## Current source-review risks
- Electron currently builds one suite launcher, not separate Word/Excel/etc. launchers.
- Capacitor Android/iOS projects are shells around the web app, not independently packaged native editors.
- Formula help includes newer functions; Excel 2016 compatibility must be labeled and tested.
- Latest visible release workflow run failed; inspect its logs before advertising installers.
