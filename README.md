# RRR Office 2026 · Powered by RRR Tech Limited

Free, offline-first office suite: **Word, Excel, PowerPoint, Publisher, Access, Developer, Data Compare, OneNote, Outlook, AI Hub and AI Office**.
Live web app: https://rrr-sheets-2026.pages.dev

Reference library: https://rrr-sheets-2026.pages.dev/reference/ (keyboard shortcuts + formula catalogue; copy and CSV/JSON export).

> Roman Urdu: Ye ek muft office suite hai. Pehli dafa website kholne ke baad internet ke baghair bhi chalta hai. Files aap ke apne device par save hoti hain.

## Download (v2.8.0 candidate)
| Platform | Link |
|---|---|
| Windows 10 Home/Pro 22H2 x64 and Windows 11 x64 | [RRR-Office-2026-Setup.exe](https://github.com/nomirajput280/rrr-sheets-2026/releases/latest/download/RRR-Office-2026-Setup.exe) (not code-signed yet → SmartScreen "More info → Run anyway"; see [docs/CODE-SIGNING.md](docs/CODE-SIGNING.md)) |
| Linux | [RRR-Office-2026-linux-x86_64.AppImage](https://github.com/nomirajput280/rrr-sheets-2026/releases/latest/download/RRR-Office-2026-linux-x86_64.AppImage) |
| Android 7+ | https://rrr-sheets-2026.pages.dev/download/ |
| iPhone / iPad / Mac / Chromebook | Install the web app: https://rrr-sheets-2026.pages.dev/app.html |

Windows compatibility details: [docs/WINDOWS-COMPATIBILITY.md](docs/WINDOWS-COMPATIBILITY.md). Windows x86 (32-bit) is not supported. Windows 10 standard support ended on 14 October 2025; use the applicable ESU programme or upgrade Windows to remain security-supported.\n\nInstallers are built by GitHub Actions (`.github/workflows/release.yml`) whenever `RELEASE_VERSION` changes.
Binary assets (icons, images) are stored base64-encoded in `tools/assets/`; run `node tools/restore-assets.cjs` after cloning.

## Windows app launchers
The Windows installer defines separate Start Menu shortcuts for RRR Word, RRR Excel, RRR PowerPoint, RRR Publisher, RRR Access, RRR Developer, Data Compare, AI Hub, AI Office, OneNote, Outlook and Workspace & Backup. Each shortcut opens its module in a separate Electron window using `--app=<module-id>`. OneNote is a local notebook. Outlook currently provides a local calendar, tasks, contacts and mailto composition; mailbox synchronization is not implemented. Workspace & Backup exports and restores local app files. RRR AI Office adds multi-file conversations, Office-aware Gemini Q&A and local conversion for supported text/document/spreadsheet formats. It currently extracts TXT, Markdown, CSV/TSV, JSON, XML, HTML, DOCX, XLSX, XLS, XLSM and ODS; exports TXT, Markdown, HTML, JSON, CSV, XLSX, DOCX and PDF. This first implementation is not a universal any-format converter; PDF import/OCR, full layout-preservation and high-fidelity ODF/PPTX conversion are planned. AI requests require the user's own Gemini API key and internet connection; the key is held in tab session storage and is sent directly to Google. These are separate launch entries/windows within one installed desktop package, not separate independently maintained native codebases.

## Develop
```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # -> dist/ (web app, website, _worker.js for Cloudflare Pages)
node test/smoke.cjs  # Playwright smoke test against `npm run preview` (BASE=url to test another host)
```

## Deploy web (Cloudflare Pages)
```bash
npm run build
npx wrangler d1 create rrr-sheets-db          # once; bind it as DB in the Pages project
npx wrangler pages deploy dist --project-name rrr-sheets-2026 --branch main
```
The site uses Pages Functions (`worker/` -> `dist/_worker.js`) with a D1 database (binding `DB`) for the download counter,
feedback and site content. Secrets: `ADMIN_PASS_HASH` (PBKDF2) and `SESSION_SECRET`.
Cloudflare Pages allows max 25 MB per file, so the Windows/Linux installers (~120 MB) must be hosted elsewhere (GitHub Releases or Cloudflare R2). Put their URLs in `public/downloads/manifest.json`, e.g.
`"windows": { "url": "https://…/RRR-Sheets-2026-Setup-1.0.0.exe", "size": "118 MB" }` (keys: windows, linux, android, mac).

## Desktop (Electron, `electron/`)
```bash
npm run build && cd electron && npm install
npm start            # run locally
npm run dist:linux   # AppImage
npm run dist:win     # Windows NSIS .exe (on Linux needs wine)
npm run dist:mac     # macOS .dmg (must run on a Mac)
```
### macOS .dmg (needs a Mac)
1. Install Node 20+ and Xcode command line tools: `xcode-select --install`.
2. Copy this folder to the Mac, then `npm install && npm run build && cd electron && npm install && npm run dist:mac`.
3. For distribution without "unidentified developer" warnings you need an Apple Developer account ($99/yr): set `CSC_LINK`/`CSC_KEY_PASSWORD` (Developer ID certificate) and `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` for notarization, and add `"notarize": true` under `build.mac`.

## Android (Capacitor, `android/`)
```bash
npm run android:sync
cd android && ./gradlew assembleRelease   # signed with keys/keystore.properties if present
./gradlew bundleRelease                   # .aab for Google Play
```
Needs JDK 21 and Android SDK (ANDROID_HOME). Exports on Android are saved to Documents/RRR Office and the share sheet opens.

## iOS (Capacitor, `ios/`) – needs a Mac + Xcode + Apple Developer account
1. On a Mac: `npm install && npm run ios:sync && npx cap open ios`.
2. In Xcode select the **App** target → Signing & Capabilities → choose your Team (Apple Developer account), bundle id `com.rrrtech.sheets2026`.
3. Product → Archive → Distribute App → App Store Connect (TestFlight / App Store).
Until then, iPhone users can install the PWA: Safari → Share → Add to Home Screen.

## Licences
HyperFormula is used under GPL-3.0, so this product is distributed under **GPL-3.0-or-later** (free software, source must be offered). Other libraries: MIT/Apache/BSD (see /licenses on the website). Not affiliated with Microsoft.
