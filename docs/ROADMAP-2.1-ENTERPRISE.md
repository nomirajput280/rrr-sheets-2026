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

## Delivery roadmap: v2.2 → v2.8

These are release gates, not claims that the features already exist. Each release must be built from the previous accepted release and pass its own tests before the version is advanced.

### v2.2 — Word and Excel reliability
- Complete core document and workbook workflows: create/open/save, autosave recovery, undo/redo, find/replace, sheet/workbook management and print/export preview.
- Add DOCX/XLSX import-export fixtures and round-trip tests; preserve formulas, styles, merged cells, tables and images where supported.
- Add Excel 2016 compatibility mode and clearly mark functions that require newer Excel versions.
- Acceptance: automated document/workbook regression suite, no data-loss on reload, and documented unsupported-format warnings.

### v2.3 — PowerPoint and Publisher
- Add slide master/layout editing, reusable themes, speaker notes and reliable PPTX export.
- Add Publisher page setup, bleed/margins, guides, layers, templates and print-ready PDF/image export.
- Acceptance: PPTX/PDF export fixtures, print-dimension tests and keyboard-accessible editing flows.

### v2.4 — Access and data management
- Add relational table designer, primary/foreign keys, indexes, query editor, saved queries, forms and report layouts on SQLite.
- Add CSV/SQLite import-export, schema comparison, backup/restore and migration safeguards.
- Acceptance: SQL/schema integration tests, transaction rollback tests and verified backup restoration.

### v2.5 — Outlook and OneNote foundations
- Build local-first notebooks, sections, pages, tags, attachments and search.
- Add email/calendar integration through supported IMAP/SMTP, CalDAV and OAuth providers; credentials must use OS secure storage where available.
- Acceptance: offline queue tests, account-removal/data-deletion tests and provider-specific integration tests. Do not store mailbox passwords in plain text.

### v2.6 — Developer and interoperability
- Add a permissioned automation runtime for scripts/macros, isolated preview, console, project workspace and reusable templates.
- Expand file-format compatibility reporting, batch conversion, data import/query transforms and cross-module copy/paste.
- Acceptance: sandbox escape tests, malicious-file fixtures, import-size limits and end-to-end cross-module workflows.

### v2.7 — AI Hub and collaboration
- Add explicit provider routing, session-scoped BYOK by default, user-visible provider/cost controls and local model integration where supported.
- Add opt-in cloud sync/collaboration with conflict resolution, sharing permissions, audit history and export/delete controls.
- Acceptance: secret-leak scans, consent tests, offline fallback tests and multi-device conflict tests. No hidden paid API calls.

### v2.8 — Enterprise hardening and release
- Complete role/permission controls, policy settings, backup/restore, versioned migrations, diagnostics and accessibility/localization pass.
- Produce reproducible Windows x64 and Linux builds; separately validate macOS and Android. Build/sign iOS only on the required Apple toolchain and credentials.
- Add clean-install, upgrade, uninstall, offline restart, data-recovery, dependency audit and security regression suites.
- Acceptance: every platform is labelled only when its installable/signed artifact has been produced and tested. App Store / Play Store availability is not claimed until store approval is received.

### Cross-release rules
- Never mark a roadmap item complete from a UI mock or placeholder alone; require working behavior plus automated or documented acceptance evidence.
- Preserve existing user data and the current app identity during upgrades; database migrations must be reversible or backed up.
- Keep the GPL-3.0-or-later license and publish source corresponding to each distributed release.
- Keep production deployment separate from branch CI. Deploy only after the release candidate passes its platform-specific gates.
