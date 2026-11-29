# Windows code signing (free, via SignPath Foundation)

Windows shows a SmartScreen warning for unsigned installers. Paid certificates cost money, but
**SignPath Foundation** signs open-source projects for free. RRR Sheets 2026 is GPL-3.0 and its
source is public, so it qualifies if the conditions below are met.

## 1. Apply
Apply at https://signpath.org/apply (SignPath Foundation, "Open Source Code Signing").

Suggested answers:

| Field | Answer |
|---|---|
| Project name | RRR Sheets 2026 |
| Repository | https://github.com/nomirajput280/rrr-sheets-2026 |
| Homepage | https://rrr-sheets-2026.pages.dev |
| License | GPL-3.0-or-later (OSI-approved) |
| Description | Free, offline office suite (word processor, spreadsheet, presentations, publisher, database, code editor, data compare) for Windows, Linux, Android and web. |
| Maintainer | RRR Tech Limited · admin@aimarkaz.xyz |
| Build system | GitHub Actions (`.github/workflows/release.yml`), Electron + electron-builder (NSIS) |
| Artifacts to sign | `RRR-Sheets-2026-Setup.exe` (NSIS installer) and the bundled `RRR Sheets 2026.exe` |

SignPath requirements to keep in mind: the project must be open source with no proprietary parts,
binaries must be built from the public repository by CI (not on a personal PC), the project page
must name the people responsible, and the release must be reviewed before signing.

## 2. After approval
1. In SignPath, create project slug `rrr-sheets-2026` and signing policy `release-signing`, linked
   to this GitHub repository (trusted build system: GitHub Actions).
2. In GitHub → Settings → Secrets and variables → Actions:
   - Secret `SIGNPATH_API_TOKEN` = the CI user's API token from SignPath
   - Variable `SIGNPATH_ORGANIZATION_ID` = your SignPath organisation ID
3. Bump `RELEASE_VERSION` and push. The workflow builds, sends the installer to SignPath, waits for
   approval, and publishes the **signed** installer to GitHub Releases.

Until then the workflow publishes the unsigned installer automatically, and the website explains
the SmartScreen "More info → Run anyway" step.

Note: even signed installers can show SmartScreen for a short time until the certificate builds
reputation from downloads. This is normal for new publishers.
