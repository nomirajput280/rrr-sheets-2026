!macro customInstall
  CreateDirectory "$SMPROGRAMS\RRR Tech Limited"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Office 2026.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Word.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=docs"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Excel.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=sheets"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR PowerPoint.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=slides"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Publisher.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=publisher"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Access.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=base"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Developer.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=developer"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR Data Compare.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=compare"
  CreateShortCut "$SMPROGRAMS\RRR Tech Limited\RRR AI Hub.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "--app=ai"
!macroend

!macro customUnInstall
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Office 2026.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Word.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Excel.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR PowerPoint.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Publisher.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Access.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Developer.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR Data Compare.lnk"
  Delete "$SMPROGRAMS\RRR Tech Limited\RRR AI Hub.lnk"
  RMDir "$SMPROGRAMS\RRR Tech Limited"
!macroend
