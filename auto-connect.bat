@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Shopify Diamond Selector - Auto Credentials
echo ========================================
echo.

REM Check if Shopify CLI is installed
where shopify >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Shopify CLI not found!
    echo Installing now...
    npm install -g @shopify/cli
)

echo Starting development...
echo Browser will open for you to select your store.
echo.
echo After authentication, credentials will be auto-saved.
echo.

REM Run Shopify app dev - handles everything automatically
REM It will: auth, get tokens, create .env, start server
call shopify app dev --path .

echo.
echo ========================================
echo   Session Ended
echo ========================================
pause