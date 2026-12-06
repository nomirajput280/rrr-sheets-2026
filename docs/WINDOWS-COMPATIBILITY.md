# Windows desktop compatibility

## Supported target

RRR Office 2026 desktop is built as a **64-bit x64 Windows application** for:

- Windows 10 Home, 64-bit — target baseline: version 22H2 (build 19045).
- Windows 10 Pro, 64-bit — same installer and runtime as Home.
- Windows 11 Home and Pro, 64-bit.

There is no separate Windows 10 Pro installer. Windows edition does not change the Electron runtime requirement.

## Architecture limitation

The Windows installer is x64 only. Windows 10/11 32-bit (x86) is not supported. Electron 44 and later no longer publish Windows ia32 binaries; the current Electron 45 line provides Windows x64 and arm64 binaries. RRR Office currently targets x64, not Windows ARM64.

## Runtime baseline

The desktop app uses Electron 45. The Electron project lists Windows 10 and later as supported platforms and publishes x64 Windows binaries. The application installer must still be tested on a clean Windows 10 22H2 x64 machine before the release is described as physically verified.

## Windows 10 security status

Microsoft ended standard support for Windows 10 Home and Pro on October 14, 2025. Windows 10 continues to run applications, but standard security updates and technical support have ended. Users should enroll in the applicable Extended Security Updates programme or move to a supported Windows release. This operating-system lifecycle is separate from RRR Office application compatibility.

## Validation gates

- CI must build the Windows x64 NSIS installer.
- CI must install and uninstall the generated installer and verify all Start Menu shortcuts.
- Release QA must install, launch, save, close, reopen and uninstall on a clean Windows 10 22H2 x64 system.
- Repeat smoke testing on Windows 11 x64.
- Test Windows 10 Home and Pro where practical; no separate package is required.
- Do not claim Windows 10 physical-device verification from a Windows Server GitHub-hosted runner.
