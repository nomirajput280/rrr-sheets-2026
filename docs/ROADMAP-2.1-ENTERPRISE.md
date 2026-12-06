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

## Implementation status on the v2.1 upgrade branch
### Implemented in source (not yet merged or deployed)
- Reference centre at `public/reference/index.html`: 83 keyboard shortcuts and 127 entries copied from the in-app formula-help catalogue; search, copy, CSV and JSON exports.
- Reference link added to generated website navigation and sitemap.
- Microsoft 365-inspired workspace dashboard: global search across app launchers and local recent files, quick-create Word/Excel/PowerPoint actions, app grid.
- Electron app-specific routes/windows and Windows Start Menu launch entries.
- Cross-platform Node.js copy script for desktop web assets.
- Windows-safe static-site builder path resolution.
- Release metadata aligned to v2.1.0.
- Windows/Linux CI matrix plus reference/offline-artifact smoke checks.

### Not yet implemented or verified
- Latest Windows/Linux CI matrix must finish green; installer artifacts must be inspected and installed in a clean Windows 10 VM.
- App windows are separate launch entries/routes inside one Electron package, not independent native codebases or separate app installers.
- Word/Excel/PPTX feature parity is not complete; each module needs feature-level tests and file-format interoperability coverage.
- Access, Publisher, Outlook and OneNote require deeper feature implementation and acceptance tests.
- Android/iOS are existing Capacitor shells; native signing, Android release APK/AAB validation, iOS Xcode archive and store submission are outstanding.
- Offline tests must cover first install, restart, local save/reopen, import/export and upgrade migration with network disabled.
- Security review must verify Electron protocol path allowlisting, context bridge APIs, untrusted document import handling, API-key storage and CSP.

## Version acceptance gates
A version is complete only when its documented acceptance tests pass, CI artifacts are retained, and release notes identify known limitations. Do not mark a platform available until its signed or installable artifact has been produced and tested on that platform.
