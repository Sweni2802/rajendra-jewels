@echo off
echo ========================================================
echo   Starting Rajendra Diamond Jewels (Backend + Frontend)
echo ========================================================

start "Rajendra Jewels - Backend API" cmd /k "cd /d D:\jewellery\backend && .\venv\Scripts\python.exe run.py"

timeout /t 2 /nobreak >nul

start "Rajendra Jewels - Frontend Store" cmd /k "cd /d D:\jewellery\frontend && npm run dev"

echo.
echo Both servers are launching!
echo Backend API:  http://127.0.0.1:8000 (Swagger docs at /docs)
echo Storefront:   http://localhost:5173
echo.
pause
