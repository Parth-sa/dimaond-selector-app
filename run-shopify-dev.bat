@echo off
setlocal

REM Run from the project root so paths are stable.
cd /d "%~dp0"

set "OUT=%~dp0dev-shopify.out.log"
set "ERR=%~dp0dev-shopify.err.log"
if exist "%OUT%" del "%OUT%"
if exist "%ERR%" del "%ERR%"

for /f "delims=" %%I in ('where node') do (
  set "NODE_EXE=%%I"
  goto :node_found
)

echo Could not find Node.js in PATH.
pause
exit /b 1

:node_found
set "CLI_RUN=%APPDATA%\npm\node_modules\@shopify\cli\bin\run.js"

if not exist "%CLI_RUN%" (
  echo Could not find Shopify CLI at "%CLI_RUN%".
  pause
  exit /b 1
)

echo Starting Shopify dev for ab159-ysv5urnh.myshopify.com...
echo Logs will be written to:
echo   %OUT%
echo   %ERR%
echo.

"%NODE_EXE%" "%CLI_RUN%" app dev -s ab159-ysv5urnh.myshopify.com --verbose > "%OUT%" 2> "%ERR%"

if errorlevel 1 (
  echo.
  echo Shopify dev exited with an error.
  pause
  exit /b 1
)

endlocal
