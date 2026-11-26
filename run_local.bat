@echo off
REM Zero-setup local run on Windows (no Docker/Postgres/Redis). Needs Python 3.10+ and Node 18+ on PATH.
setlocal
cd /d "%~dp0"
set USE_SQLITE=1
set USE_INMEMORY=1

set PY=
where py >nul 2>nul && set PY=py -3
if not defined PY ( where python >nul 2>nul && set PY=python )
if not defined PY (
  echo Python 3.10+ not found. Install it from python.org and tick "Add python.exe to PATH".
  pause & exit /b 1
)
where npm >nul 2>nul || ( echo Node.js not found. Install it from nodejs.org. & pause & exit /b 1 )

if not exist backend\.venv ( %PY% -m venv backend\.venv || ( pause & exit /b 1 ) )
set VPY=%CD%\backend\.venv\Scripts\python.exe

"%VPY%" -m pip install -q -r backend\requirements.txt || ( pause & exit /b 1 )
if not exist backend\.env copy backend\.env.example backend\.env >nul
if not exist frontend\.env copy frontend\.env.example frontend\.env >nul
if not exist kiosk\.env copy kiosk\.env.example kiosk\.env >nul
if not exist frontend\node_modules ( pushd frontend & call npm install --silent & popd )
if not exist kiosk\node_modules ( pushd kiosk & call npm install --silent & popd )

pushd backend
"%VPY%" manage.py migrate --noinput || ( pause & exit /b 1 )
"%VPY%" manage.py seed_demo || ( pause & exit /b 1 )
popd

start "SARS backend" /D backend cmd /k ""%VPY%" -m daphne -b 0.0.0.0 -p 8000 sars_core.asgi:application"
start "SARS dashboard" /D frontend cmd /k "npm run dev -- --port 5173"
start "SARS kiosk" /D kiosk cmd /k "npm run dev"

timeout /t 6 >nul
start http://localhost:5173
start http://localhost:5174
echo.
echo Dashboard : http://localhost:5173   (admin / admin12345)
echo Kiosk     : http://localhost:5174
echo SMS goes through Twilio if keys are set in backend\.env, otherwise it is printed in the "SARS backend" window.
echo Close the three SARS windows to stop.
endlocal
