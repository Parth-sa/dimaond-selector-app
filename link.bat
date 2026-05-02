@echo off

echo ========================================
echo   Unlink & Link - 2 Files Only
echo ========================================

echo [1] Unlink: Deleting .env.local
del .env.local 2>nul
echo Done

echo.
echo [2] Link: Starting new connection
call shopify app dev --path .

pause