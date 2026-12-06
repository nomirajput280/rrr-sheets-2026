; These AppUserModelIDs match the BrowserWindow IDs in main.cjs.
!macro RrrModule ID LABEL
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\${LABEL}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=${ID}"
  WinShell::SetLnkAUMI "$SMPROGRAMS\RRR Tech Limited\${LABEL}.lnk" "${APP_ID}.${ID}"
!macroend

!macro customInstall
  CreateDirectory "$SMPROGRAMS\RRR Tech Limited"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Office 2026.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  WinShell::SetLnkAUMI "$SMPROGRAMS\RRR Tech Limited\RRR Office 2026.lnk" "${APP_ID}"
  !insertmacro RrrModule docs "RRR Word"
  !insertmacro RrrModule sheets "RRR Excel"
  !insertmacro RrrModule spreadsheet "RRR Spreadsheet"
  !insertmacro RrrModule slides "RRR PowerPoint"
  !insertmacro RrrModule publisher "RRR Publisher"
  !insertmacro RrrModule base "RRR Access"
  !insertmacro RrrModule developer "RRR Developer"
  !insertmacro RrrModule compare "RRR Data Compare"
  !insertmacro RrrModule clean "RRR Data Cleaning"
  !insertmacro RrrModule converter "RRR File Converter"
  !insertmacro RrrModule ai "RRR AI Hub"
  !insertmacro RrrModule ai-office "RRR AI Office"
  !insertmacro RrrModule notes "RRR OneNote"
  !insertmacro RrrModule outlook "RRR Outlook"
  !insertmacro RrrModule settings "Workspace & Backup"
!macroend

!macro customUnInstall
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Office 2026.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Word.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Excel.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Spreadsheet.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR PowerPoint.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Publisher.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Access.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Developer.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Data Compare.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Data Cleaning.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR File Converter.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR AI Hub.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR AI Office.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR OneNote.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Outlook.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\Workspace & Backup.lnk"
  RMDir "$SMPROGRAMS\RRR Tech Limited"
!macroend
