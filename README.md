# RRR Sheets 2026 · by RRR Tech Limited

Free, offline-first office suite: **Docs, Sheets, Slides, Publisher, Base, Developer, Data Compare, AI Hub**.
Live web app: https://rrr-sheets-2026.pages.dev

> Roman Urdu: Ye ek muft office suite hai. Pehli dafa website kholne ke baad internet ke baghair bhi chalta hai. Files aap ke apne device par save hoti hain.

## Ready files (`releases/`)
| File | What |
|---|---|
| `RRR-Sheets-2026-Setup-1.0.0.exe` | Windows 10/11 installer (NSIS, x64, **not code-signed** → SmartScreen "More info → Run anyway") |
| `RRR-Sheets-2026-1.0.0-linux-x86_64.AppImage` | Linux desktop app (`chmod +x` then run) |
| `RRR-Sheets-2026-1.0.0-release.apk` | Android 7+ APK, signed with the RRR release key (`keys/`, keep it safe: same key is needed for every update) |
| `RRR-Sheets-2026-1.0.0-debug.apk` | Android debug build (testing only) |
| `rrr-sheets-2026-web-1.0.0.zip` | Static web build (upload to any static host) |
| `rrr-sheets-2026-source-1.0.0.zip` | Source code (no node_modules, no keys) |

## Develop
```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # -> dist/ (PWA with service worker)
node test/smoke.cjs  # Playwright smoke test against `npm run preview` (BASE=url to test another host)
```

## Deploy web (Cloudflare Pages)
```bash
npm run build
npx wrangler pages deploy dist --project-name rrr-sheets-2026 --branch main
```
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
npm run build && npx cap sync android
cd android && ./gradlew assembleRelease   # signed with keys/keystore.properties if present
./gradlew bundleRelease                   # .aab for Google Play
```
Needs JDK 21 and Android SDK (ANDROID_HOME). Exports on Android are saved to Documents/RRR Sheets and the share sheet opens.

## iOS (Capacitor, `ios/`) – needs a Mac + Xcode + Apple Developer account
1. On a Mac: `npm install && npm run build && npx cap sync ios && npx cap open ios`.
2. In Xcode select the **App** target → Signing & Capabilities → choose your Team (Apple Developer account), bundle id `com.rrrtech.sheets2026`.
3. Product → Archive → Distribute App → App Store Connect (TestFlight / App Store).
Until then, iPhone users can install the PWA: Safari → Share → Add to Home Screen.

## Licences
HyperFormula is used under GPL-3.0, so this product is distributed under **GPL-3.0-or-later** (free software, source must be offered). Other libraries: MIT/Apache/BSD (see About page). Not affiliated with Microsoft.
