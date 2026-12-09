@echo off
echo ==============================================
echo Void X Arena — Targeted Dev Server Cleanup
echo ==============================================
node "%~dp0scripts\clean-dev.js"
echo.
echo Dev server cleanup completed. You can start cleanly with: npm run dev
