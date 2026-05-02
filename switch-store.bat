@echo off
setlocal

echo ========================================
echo   Unlink Current Store & Link New Store
echo ========================================
echo.

echo Step 1: Unlinking from current store...
echo.

REM Delete .env.local to remove old credentials
if exist .env.local (
    del .env.local
    echo Deleted: .env.local
) else (
    echo No .env.local found
)

echo.
echo Step 2: Starting new store connection...
echo Browser will open for authentication...
echo.

REM Run Shopify app dev - will prompt for new store
call shopify app dev --path .

echo.
echo ========================================
echo   Connected to new store!
echo ========================================
pause