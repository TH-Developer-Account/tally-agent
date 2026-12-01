@echo off
setlocal

cd /d "%~dp0"

set SERVICE_NAME=TallyAgent
set NSSM_PATH=%~dp0nssm.exe

echo Stopping and removing service "%SERVICE_NAME%"...
"%NSSM_PATH%" stop %SERVICE_NAME%
"%NSSM_PATH%" remove %SERVICE_NAME% confirm

echo Done. Service removed. The .env file and logs folder were left in place.