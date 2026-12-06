# RRR Office 2026 — v2.2 to v2.8 implementation status

This document separates features already present in the code from work that still needs engineering or external credentials. A module appearing in the launcher is not, by itself, evidence of Office-format parity or a completed cloud integration.

## Implemented in the current upgrade branch

### v2.2 — Word and Excel reliability
- RRR Word now debounces document edits into local saves and flushes pending edits when leaving the editor.
- RRR Excel autosaves previously saved workbooks and flushes on module exit.
- Excel 2016 compatibility mode filters modern formula autocomplete and warns about newer formula names.
- A workbook compatibility report scans for newer-than-Excel-2016 functions.
- Existing DOCX/XLSX/ODS/CSV import/export paths remain in place; full-fidelity round-trip coverage for every third-party workbook/document feature is not claimed.

### v2.3 — Presentations and publishing
- Existing RRR PowerPoint includes slide layouts, themes, transitions, speaker notes, presentation mode and PPTX/PDF export.
- Existing RRR Publisher includes multi-page canvas editing, templates, page sizes, high-resolution PNG/JPG and PDF export.
- A complete PowerPoint master-slide system, advanced print bleed/preflight and exhaustive cross-editor round-trip validation remain future work.

### v2.4 — Database and data management
- RRR Access remains a local SQLite-backed database workspace with table/query workflows.
- The existing import/export and SQL paths require additional integration coverage for relational constraints, migration rollback, large datasets and restore guarantees before enterprise-grade database parity can be claimed.

### v2.5 — Notes, calendar and mail foundations
- RRR OneNote: local notebooks, pages, tags, Markdown/text import, Markdown export and debounced local autosave.
- RRR Outlook: local calendar events, tasks, contacts and iCalendar import/export.
- Email composition hands off to the operating system's configured mail client through `mailto:`.
- No IMAP/SMTP mailbox sync, Gmail/Microsoft OAuth, shared calendars or server-side contact sync is implemented.

### v2.6 — Developer and interoperability
- RRR Developer's web preview now uses a sandboxed iframe with a restrictive Content Security Policy that blocks network requests and external resources.
- Spreadsheet macros execute in an isolated sandboxed frame with a five-second timeout and no network access or same-origin access to the main app.
- File conversion and full interoperability testing across all formats still require additional fixtures and coverage.

### v2.7 — AI Hub and provider routing
- BYOK keys are scoped to the browser tab session and excluded from backups.
- Provider fallback is explicit opt-in, off by default, and limited to providers with keys already configured in the current session.
- Cloud sync, collaboration, tenant roles, audit trails and server-side provider routing are not implemented.

### v2.8 — Backup and release hardening
- Workspace & Backup exports local app files in a versioned JSON format and validates imported records, app identifiers, duplicate IDs and a 100 MB restore limit.
- Optional encrypted backups use PBKDF2-SHA256 key derivation and AES-256-GCM. Passwords are masked, never stored, and cannot be recovered if lost.
- Restore keeps existing files and imports collisions as separate copies.
- Windows x64 and Linux x64 desktop installers are built in CI. The Windows CI path performs an install/uninstall smoke test.
- Multi-user roles, cloud backup, complete migration rollback, macOS signing/notarization, Android signing, iOS signing and store approvals remain outstanding.

## Release status

- This is a development branch based on the v2.1 foundation. It is not a production deployment.
- The development branch package metadata is aligned to **2.8.0 release candidate**. This is not yet a public GitHub Release or production deployment.
- Latest CI run #71 passed on the current 2.8.0 candidate commit: Windows x64 and Linux x64 builds, enterprise regression tests, office file-format checks, and Windows installer install/uninstall smoke test.
- The Windows hosted runner is Windows Server 2025, not Windows 10. Manual validation is still required on Windows 10 22H2 and Windows 11 devices, and representative Android/iOS devices.
- The latest CI audit reports 6 fixable dependency vulnerabilities (3 moderate, 3 high; 0 critical). Resolve and re-audit before production security sign-off.
- Production Cloudflare Pages remains on its existing `main` branch until the complete release is approved and merged.
