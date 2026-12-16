@echo off
setlocal
set PORT=4180
set TARGET_URL=http://127.0.0.1:%PORT%/ScentCuration/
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

where node >nul 2>&1
if %errorlevel%==0 (
  start "ScentCuration Offline Server" /min node "%~dp0scripts\serve-offline.mjs" %PORT%
) else (
  where python >nul 2>&1
  if %errorlevel%==0 (
    start "ScentCuration Offline Server" /min /D "%~dp0.." python -m http.server %PORT% --bind 127.0.0.1
  ) else (
    echo [ERROR] Node.js or Python is required.
    pause
    exit /b 1
  )
)

timeout /t 1 /nobreak >nul
start "" "%CHROME_EXE%" --user-data-dir="%PROFILE_DIR%" --kiosk --kiosk-printing --no-first-run --disable-session-crashed-bubble "%TARGET_URL%"
endlocal
