; NSIS installer hooks for Mi Bitácora.
;
; Why this exists:
; When the in-app updater runs on Windows, tauri-plugin-updater launches the
; downloaded NSIS installer and exits the app immediately (ShellExecuteW +
; std::process::exit(0)). Tauri CLI 2.12+ checks whether the app is running
; with the Windows Restart Manager. If the old process is still on its way
; out, RmShutdown fails and the installer aborts, leaving the app closed and
; the update not installed (tauri-apps/tauri#16277 and #16809).
;
; NSIS_HOOK_PREINSTALL runs right before Tauri's CheckIfAppIsRunning. In update
; mode it waits (at most 10 seconds) until the old executable is released both
; by file locking and by Restart Manager. If the app is genuinely still open
; after that, Tauri's own check handles it as before.

!macro NSIS_HOOK_PREINSTALL
  ${If} $UpdateMode = 1
    Push $0
    Push $1
    Push $2
    Push $3
    Push $R8
    Push $R9
    StrCpy $R9 0
    mybitacora_wait_loop:
      ; 1) The image file must be writable again, which means the old process ended.
      StrCpy $0 0
      IfFileExists "$INSTDIR\${MAINBINARYNAME}.exe" 0 mybitacora_file_free
      ClearErrors
      FileOpen $R8 "$INSTDIR\${MAINBINARYNAME}.exe" a
      IfErrors mybitacora_still_held
      FileClose $R8
      mybitacora_file_free:
      ; 2) Restart Manager must report no process holding the executable.
      StrCpy $0 0
      !insertmacro RestartManager_StartSession $R8
      ${If} $R8 != ""
        !insertmacro RestartManager_RegisterFile $R8 "$INSTDIR\${MAINBINARYNAME}.exe"
        ${If} $0 = 0
          System::Call 'RSTRTMGR::RmGetList(p R8, *i .r1, *i .r2, p 0, *i .r3) i .r0'
        ${EndIf}
        !insertmacro RestartManager_EndSession $R8
      ${EndIf}
      ${If} $0 != ${ERROR_MORE_DATA}
        Goto mybitacora_wait_done
      ${EndIf}
    mybitacora_still_held:
      ${If} $R9 >= 40
        Goto mybitacora_wait_done
      ${EndIf}
      Sleep 250
      IntOp $R9 $R9 + 1
      Goto mybitacora_wait_loop
    mybitacora_wait_done:
    Pop $R9
    Pop $R8
    Pop $3
    Pop $2
    Pop $1
    Pop $0
  ${EndIf}
!macroend
