# RRR Office workspace and compatibility roadmap

RRR Office is an independent suite. Familiar command groups, file formats and launch workflows are the compatibility targets; Microsoft 365 and LibreOffice feature parity is not a claim. The Windows package installs one offline runtime, with separately named Start menu shortcuts and windows. RRR Excel and RRR Spreadsheet share the workbook engine.

## First workspace release

- Public responsive site: browsable app catalog, filter controls, device-specific entry points, compatibility notes and links to working modules.
- Editor navigation: command-category ribbons use existing wired editor controls. Module switching works across document, workbook, presentation, publishing, SQLite, developer, comparison and standalone data-tool views.
- Local data tools: compare supported data; clean CSV, TSV, XLSX or ODS tables and export CSV; use the separate File Converter view for supported format pairs. Workbook cleaning is a first-sheet value export, not a formatting-preserving rewrite.
- Windows: add per-module launch identities and separate windows. Native Windows installation and retention tests are release gates. Do not advertise standalone native Android/iOS apps based on an installable web app.

## Compatibility targets and acceptance tests

| Area | Next priority | Acceptance check |
| --- | --- | --- |
| Documents | Preserve section layouts, tracked changes, styles, footnotes and content controls on round trips | Open and save fixtures from both Word and Writer; compare structure and rendering before enabling round-trip claims |
| Workbooks | Improve chart/pivot fidelity, external-reference reporting and Excel 2016 compatibility | Round-trip multi-sheet fixtures from Excel and Calc; compare cell formulas, cached values, charts and named ranges |
| Presentations | Import PPTX and test masters, grouped shapes, transitions and speaker notes | Render matched reference decks before and after export and measure expected structural/visual differences |
| Publishing | Print layout, master pages, bleed and multi-page PDF fidelity | Compare page boxes, margins and exported layout against print fixtures |
| Databases | Improve schema design, filtered forms, queries and relational reports | Run create/import/edit/report/export fixtures including foreign keys; describe SQLite separately from native Access formats |
| Data tools | Add key-column deduplication, typed cleanup and conversion diagnostics | Fixtures for leading zeros, locale separators, duplicate keys, encoding, invalid files and spreadsheet-safe CSV |
| Collaboration | Design opt-in sync and conflict recovery without removing local workflows | Offline editing, reconnect conflict, data isolation and recovery tests before public availability |
| Desktop | Verify shortcut metadata, direct file open, upgrade safety and pinned-window behavior on Windows | Install over a prior build, launch each Start entry, open fixtures in the right app, verify user data remains and uninstall only app files |
| Advanced features | Evaluate macro compatibility, mail merge, advanced pivots, automation, file associations and accessibility in separate releases | Publish status per feature with fixtures or test evidence, not parity labels |

Reference: [Microsoft 365 application catalog](https://www.microsoft.com/en-us/microsoft-365/products-apps-services); [Microsoft Office ribbon documentation](https://support.microsoft.com/en-us/office/foundations-experiences/show-or-hide-the-ribbon-in-office); [LibreOffice application guides](https://books.libreoffice.org/en/).
