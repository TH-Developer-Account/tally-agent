@echo off
setlocal

rem Run this as Administrator. Everything here assumes tally-agent.exe and nssm.exe
rem sit in this same folder, which becomes the service's working directory.
cd /d "%~dp0"

rem %~dp0 always ends in a trailing backslash. Passed straight into a quoted argument
rem ("%~dp0") that trailing backslash escapes the closing quote instead of ending the
rem path, so NSSM ends up with a literal stray " stuck on the directory. Strip it here.
set "INSTALL_DIR=%~dp0"
if "%INSTALL_DIR:~-1%"=="\" set "INSTALL_DIR=%INSTALL_DIR:~0,-1%"

set SERVICE_NAME=TallyAgent
set EXE_PATH=%INSTALL_DIR%\tally-agent.exe
set NSSM_PATH=%INSTALL_DIR%\nssm.exe
set LOG_DIR=%INSTALL_DIR%\logs

if not exist "%LOG_DIR%" mkdir "%LOG_DIR%"

echo.
echo === Tally Agent setup ===
echo.
"%EXE_PATH%" --setup
if errorlevel 1 (
  echo Setup failed or was cancelled. Aborting install.
  exit /b 1
)

echo.
echo === Registering Windows service "%SERVICE_NAME%" ===
echo.

"%NSSM_PATH%" install %SERVICE_NAME% "%EXE_PATH%"
"%NSSM_PATH%" set %SERVICE_NAME% AppDirectory "%INSTALL_DIR%"
"%NSSM_PATH%" set %SERVICE_NAME% Start SERVICE_AUTO_START
rem Restart on crash/exit so a bad poll or a Tally hang doesn't take the service down for good.
"%NSSM_PATH%" set %SERVICE_NAME% AppExit Default Restart
"%NSSM_PATH%" set %SERVICE_NAME% AppRestartDelay 5000
"%NSSM_PATH%" set %SERVICE_NAME% AppStdout "%LOG_DIR%\service.out.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppStderr "%LOG_DIR%\service.err.log"
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateFiles 1
"%NSSM_PATH%" set %SERVICE_NAME% AppRotateBytes 10485760

"%NSSM_PATH%" start %SERVICE_NAME%

echo.
echo Done. "%SERVICE_NAME%" is installed and running, and will start automatically on reboot.