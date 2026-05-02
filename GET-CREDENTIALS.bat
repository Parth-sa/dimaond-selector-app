@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Shopify - How to Get Credentials Auto
echo ========================================
echo.

echo Step 1: Run this command (NO manual config needed)
echo.
echo    shopify app dev --path .
echo.
echo Step 2: Browser opens - LOGIN to Shopify
echo.
echo Step 3: Select your store from the list
echo.
echo Step 4: App installs automatically
echo.
echo Step 5: Dev server starts - DONE!
echo.
echo ========================================
echo WHAT HAPPENS AUTOMATICALLY:
echo ========================================
echo.
echo - Opens Shopify OAuth in browser
echo - You select your store
echo - App gets installed to that store
echo - Admin API access token generated
echo - Dev server connects automatically
echo.
echo NO NEED TO:
echo - Create .env file
echo - Get API keys manually
echo - Configure anything
echo.
echo ========================================
echo TO SWITCH STORES:
echo ========================================
echo.
echo Just run again and select different store:
echo    shopify app dev --path .
echo.
echo ========================================
echo.

REM Check if shopify CLI exists
where shopify >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Installing Shopify CLI first...
    npm install -g @shopify/cli
)

echo Starting now...
echo.
call shopify app dev --path .

pause