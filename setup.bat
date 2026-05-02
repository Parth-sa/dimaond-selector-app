@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Shopify Diamond Selector Setup
echo ========================================
echo.

if "%1"=="" goto :noargs
if "%2"=="" goto :noargs
if "%3"=="" goto :noargs
if "%4"=="" goto :noargs

set STORE_URL=%1
set API_KEY=%2
set API_SECRET=%3
set ACCESS_TOKEN=%4

echo Store URL: %STORE_URL%
echo.

echo Updating .env.local file...

(
echo NEXT_PUBLIC_SHOPIFY_API_KEY=%API_KEY%
echo SHOPIFY_API_KEY=%API_KEY%
echo SHOPIFY_API_SECRET=%API_SECRET%
echo SHOPIFY_APP_URL=https://%STORE_URL%
echo SHOPIFY_APP_HANDLE=diamond-shell
echo SHOPIFY_SCOPES=read_products,write_products,read_orders,read_inventory,write_inventory
echo SHOPIFY_ADMIN_API_VERSION=2026-04
echo SHOPIFY_DEV_STORE_URL=%STORE_URL%
echo SHOPIFY_STORE_DOMAIN=%STORE_URL%
echo SHOPIFY_ADMIN_ACCESS_TOKEN=%ACCESS_TOKEN%
echo SHOPIFY_USE_EXPIRING_OFFLINE_TOKENS=1
) > .env.local

echo .env.local updated successfully!
echo.
echo ========================================
echo Running build...
echo ========================================
echo.

call npm run build

if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Starting dev server...
echo ========================================
echo.

call npm run dev

goto :end

:noargs
echo Usage: setup.bat STORE_URL API_KEY API_SECRET ACCESS_TOKEN
echo.
echo Example: 
echo   setup.bat mystore.myshopify.com shpat_xxx xxx xxx
echo.
echo To get credentials:
echo   1. Go to Shopify Admin > Settings > Apps and sales channels
echo   2. Click "Develop apps" > "Create an app"
echo   3. Configure Admin API scopes
echo   4. Install app and get Access Token
echo.

:end
pause