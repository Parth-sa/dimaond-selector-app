@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Shopify Diamond Selector - Auto Setup
echo ========================================
echo.
echo This will:
echo   1. Open browser for Shopify authentication
echo   2. Select your store
echo   3. Install/update the app
echo   4. Start development server
echo.
echo ========================================
echo.

REM Check if Shopify CLI is installed
where shopify >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Shopify CLI not found!
    echo Install with: npm install -g @shopify/cli
    echo.
    pause
    exit /b 1
)

echo Starting Shopify App Dev...
echo Browser will open for authentication...
echo.
echo ========================================
echo.

REM Run Shopify app dev - handles auth automatically via browser
call shopify app dev --path .

echo.
echo ========================================
echo   Development Server Stopped
echo ========================================
echo.
pause