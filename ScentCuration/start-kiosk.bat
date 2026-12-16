@echo off
setlocal
set TARGET_URL=https://ieumart.site/ScentCuration/
set PROFILE_DIR=%~dp0..\.vscode\chrome-kiosk-profile
set CHROME_EXE=

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined CHROME_EXE if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" set "CHROME_EXE=%LocalAppData%\Google\Chrome\Application\chrome.exe"

if not defined CHROME_EXE (
  echo [ERROR] Google Chrome not found.
  pause
  exit /b 1
)

start "" "%CHROME_EXE%" --user-data-dir="%PROFILE_DIR%" --kiosk --kiosk-printing --no-first-run --disable-session-crashed-bubble "%TARGET_URL%"
endlocal
