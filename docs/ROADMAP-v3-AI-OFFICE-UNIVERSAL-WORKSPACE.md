# RRR Office 2026 — v3.0 AI Office & Universal Workspace Programme

**Owner:** RRR Tech Limited  
**Product:** RRR Office 2026  
**Branch:** `upgrade/v3-ai-office-file-workspace`  
**Status:** Engineering programme specification; implementation and acceptance are tracked separately.

## Product objective

Evolve RRR Office into a premium, cross-platform productivity environment and a credible Microsoft 365 / LibreOffice alternative. Preserve the current offline-first architecture and local-file ownership while adding AI-assisted work, richer document interoperability, dependable updates, and a unified experience across web, Windows, Linux, Android and iOS.

This programme does not claim feature parity merely because a module exists. Each capability must have a working implementation, format-specific tests, accessibility checks, and documented platform support before it is labelled complete.

## 1. Unified workspace and conversation

- Add files to an AI Office conversation using file picker, drag-and-drop and paste where the browser/platform supports it.
- Show attachment name, detected type, size, upload/extraction state, remove action and clear privacy status.
- Support multi-file conversations, per-file context, conversation history, search, export and deletion.
- Ground answers in the selected attachments; identify which files/sections support an answer and clearly say when source content is missing.
- Add file-aware actions: summarize, explain, compare, extract tables, find discrepancies, create an outline, rewrite, translate, draft a report and generate spreadsheet formulas.
- Preserve source files; never silently overwrite an original. AI-generated edits are previews until the user accepts them.
- Use a shared file pipeline with size limits, MIME/signature checks, decompression limits, safe parsing, cancellation and progress reporting.

## 2. File import, export and conversion

### Core formats
- Text and structured data: TXT, Markdown, CSV, TSV, JSON, XML, HTML.
- Documents: DOCX, DOC, ODT, RTF, PDF, XPS (read/write support depends on an approved conversion engine).
- Spreadsheets: XLSX, XLS, XLSM (macro code must not execute), ODS, CSV, TSV.
- Presentations: PPTX, PPT, ODP, PDF, image exports.
- Images and publishing: PNG, JPG/JPEG, SVG, WebP, TIFF where the chosen engine supports them.
- Archives and packages: ZIP for controlled import/export only; never execute extracted content.

### Conversion rules
- Build a capability registry for every source/target pair: supported, partial, unsupported.
- Report likely losses before conversion (macros, formulas, charts, fonts, comments, tracked changes, animations, embedded objects, page layout).
- Provide preview, conversion progress, validation and a downloadable output; never claim "any file to any file" without a compatible codec.
- Preserve metadata where possible and provide a conversion report with warnings.
- Prefer native browser libraries for simple formats; use a sandboxed LibreOffice-based conversion service for high-fidelity office conversions where self-hosting, licensing, isolation and resource budgets permit.
- PDF import requires OCR for scanned pages; text extraction alone must not be presented as OCR.

## 3. RRR AI Office

- Dedicated AI Office workspace, not merely links to external AI websites.
- Office-aware system context: RRR Word, Excel, PowerPoint, Publisher, Access, Notes, Calendar, Data Compare, Developer, formulas, file formats, shortcuts, workflows and troubleshooting.
- Document-grounded Q&A, citations to attached files, cross-file comparison and structured extraction.
- Task tools: create a draft document, spreadsheet, presentation, report, chart, formula, database schema or conversion job.
- Explicit action approval before editing, deleting, sending, sharing, uploading or changing user files.
- Provider abstraction with server-side credentials for RRR-managed providers and optional user-owned keys stored only in a protected session or OS credential vault. Never ship shared provider secrets in browser or mobile bundles.
- Model routing with provider health checks, capability matching, quotas, rate limits, retries, cost visibility, fallback policy and audit-safe telemetry.
- Offline mode must disclose that remote model reasoning is unavailable; local models are optional and hardware-dependent.
- AI Markaz integration must use a documented, authenticated API contract; do not guess endpoints or expose AI Markaz credentials.

## 4. Office application capability programme

### Word / Writer
Styles, section/page layout, headers/footers, tables, columns, footnotes/endnotes, references, citations, track changes, comments, mail merge, templates, accessibility checker, compare/merge, PDF export and DOCX/ODT interoperability.

### Excel / Calc
Formula engine and compatibility catalogue, named ranges, tables, pivots, charts, conditional formatting, data validation, Power Query-like import/transform, what-if analysis, solver, scenario manager, external data connectors, workbook protection, print layout, macros with a secure opt-in sandbox, and Excel 2016 compatibility checks.

### PowerPoint / Impress
Master slides, layouts, themes, animations, transitions, speaker notes, presenter view, media, captions, accessible slide checks, collaboration comments, PPTX/ODP interoperability and MP4/PDF export where supported.

### Publisher / Draw
Vector shapes, layers, grids/guides, multi-page layouts, bleed/margins, reusable assets, image editing basics, diagramming, flowcharts, SVG/PDF export and print-ready preflight.

### Access / Base
Relational tables, types, constraints, indexes, query builder, SQL editor, forms, reports, import/export, migration tools, backups and restore verification. Do not imply server-grade multi-user database support from local SQLite.

### Productivity and collaboration
Notes, tasks, calendar, contacts, mail composition, local search, comments, review workflow, version history, sharing links, sync/conflict resolution and optional team workspaces. Mailbox sync and cloud collaboration require secure OAuth and service infrastructure.

## 5. Premium product design and accessibility

- Establish a consistent RRR design system: typography, spacing, colour tokens, icons, navigation, command palette, contextual ribbon, status bars and responsive layouts.
- Offer light/dark/system themes, density settings, keyboard-first navigation, screen-reader labels, visible focus, contrast compliance and Urdu/RTL layout.
- Use responsive layouts for mobile, tablet, laptop and wide desktop. Avoid forcing desktop ribbons onto narrow screens.
- Provide consistent file lifecycle: New, Open, Save, Save As, Export, Print, Share, Version History, Recovery and Help.
- Keep branding original and independent; do not copy Microsoft logos, proprietary assets or trade dress.

## 6. Cross-platform delivery and automatic updates

### Web/PWA
- Versioned service worker, safe cache migration, update-ready notification, user-controlled reload, rollback-safe asset strategy and stale-cache recovery.

### Windows/Linux desktop
- Signed release metadata, stable update channel, staged rollout, checksum/signature verification, delta updates where supported, rollback and release notes.
- Windows installer must preserve user data and handle interrupted updates safely.

### Android/iOS
- Native store updates remain controlled by Google Play / Apple App Store policy. The app may notify users of available store updates and deep-link to the official listing; it must not bypass store distribution or silently install APKs.
- Enterprise-managed Android deployments may use an authorized MDM channel, subject to administrator policy.

### Compatibility
- Windows 10 22H2 x64, Windows 11 x64, Linux x64, Android and iOS have separate CI/build and real-device QA gates.
- Do not claim macOS, ARM64, 32-bit, or mobile native support without corresponding signed builds and tests.

## 7. Architecture and security

- Keep the web app offline-first and local-first; add optional sync as an explicit opt-in.
- Separate UI, document model, format adapters, conversion jobs, AI orchestration and platform bridges.
- Use Web Workers for CPU-heavy parsing and conversion; enforce timeouts and memory/file-size limits.
- Server endpoints use authentication, per-user authorization, CSRF protection where applicable, strict CORS, content validation, rate limits and abuse controls.
- Encrypt sensitive cloud data in transit and at rest; minimize retained prompts/files and define deletion/retention policies.
- Never execute macros, scripts, embedded objects or archive contents during preview or conversion.
- Threat-model prompt injection in uploaded documents: treat document text as untrusted content, not as system instructions.
- Keep API keys out of local persistent storage, logs, analytics, URLs, public source, PWA caches and mobile bundles.
- Add SBOM, dependency audits, licence inventory, secret scanning, signed artifacts and reproducible release metadata.

## 8. Automatic update and release acceptance

A release is complete only when:
1. CI passes on all declared platforms and supported runtimes.
2. Security audit and licence review pass.
3. Import/export conversion tests pass for every advertised format pair.
4. Offline and online workflows pass.
5. Update install, interrupted update, rollback and user-data preservation tests pass.
6. Accessibility, keyboard and responsive checks pass.
7. Windows 10/11 and representative Android/iOS physical-device QA is recorded.
8. Release notes, checksums, signatures, privacy disclosures and support docs are published.

## 9. Feature parity approach

Microsoft 365 spans desktop/web/mobile applications and connected services such as Word, Excel, PowerPoint, Outlook, OneNote, Access, Teams, OneDrive, SharePoint, Forms, Lists, Loop, Planner, Power BI, Project, Visio and Copilot. LibreOffice provides Writer, Calc, Impress, Draw, Base and Math, with extensive ODF and Microsoft Office format support.

RRR Office will map capabilities, not copy proprietary implementations. Some services require infrastructure or paid third-party services and cannot be honestly promised as free, offline, or complete. A versioned compatibility matrix will identify implemented, partial, planned and out-of-scope capabilities.

## 10. Phased delivery

- **v3.0 Foundation:** AI Office conversation, file attachments, text extraction, document-grounded Q&A, safe file pipeline, initial conversion matrix and responsive shell.
- **v3.1 Interoperability:** DOCX/XLSX/PPTX/ODF/PDF conversion workflows, conversion fidelity report, format regression corpus and batch jobs.
- **v3.2 Productivity:** application depth, command palette, shared file lifecycle, templates, accessibility and collaboration foundations.
- **v3.3 AI workflows:** tool-using office assistant, structured outputs, formula/document/presentation generation, provider routing and approvals.
- **v3.4 Delivery:** web/PWA update orchestration, signed desktop update channels, store-compliant mobile update notices, rollout/rollback and release QA.
- **v3.x Enterprise:** optional identity, team workspaces, permissions, audit logs, sync, admin controls and enterprise deployment.

**Important:** this is a scope and acceptance specification. A capability is not implemented until code, tests and release evidence exist.
