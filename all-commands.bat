@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Shopify All Commands - Reauth & Connect
echo ========================================
echo.

echo ========================================
echo AVAILABLE COMMANDS
echo ========================================
echo.
echo [1] AUTO CONNECT (Recommended)
echo     Opens browser - select any store
echo     Command: auto-connect.bat
echo.
echo [2] LOGOUT & RECONNECT
echo     Logout from current store, then reconnect
echo     Command: shopify auth logout
echo.
echo [3] LIST CONNECTED STORES
echo     Show all stores you can access
echo     Command: shopify store list
echo.
echo [4] SWITCH STORE
echo     Disconnect from current, connect to new
echo     Command: shopify app dev --path .
echo.
echo [5] REFRESH TOKENS
echo     Force refresh authentication tokens
echo     Command: shopify auth refresh
echo.
echo [6] CLEAR SESSION & RECONNECT
echo     Full logout, then reconnect
echo.
echo [7] CHECK CURRENT CONNECTION
echo     Show which store is connected
echo     Command: shopify whoami
echo.
echo ========================================
echo.

echo Running check on current connection...
echo.
shopify whoami 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Not connected to any store.
    echo.
    echo To connect, run: auto-connect.bat
)

echo.
echo ========================================
echo   For Full Auto Connect to Any Store:
echo ========================================
echo.
echo   Just run: auto-connect.bat
echo.
echo   It will:
echo   - Open browser for authentication
echo   - Let you select any store
echo   - Auto install app
echo   - Start dev server
echo.
pause