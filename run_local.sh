#!/usr/bin/env bash
# Zero-setup local run (no Docker, Postgres or Redis). Needs Python 3.10+ and Node 18+.
# Works on Mac/Linux and in Git Bash on Windows. Windows users can also double-click run_local.bat.
set -e
cd "$(dirname "$0")"
export USE_SQLITE=1 USE_INMEMORY=1

if command -v python3 >/dev/null 2>&1 && python3 -c "import sys" >/dev/null 2>&1; then PY=python3
elif command -v python >/dev/null 2>&1; then PY=python
elif command -v py >/dev/null 2>&1; then PY="py -3"
else echo "Python 3.10+ not found. Install it from python.org (tick 'Add to PATH')."; exit 1; fi

[ -d backend/.venv ] || $PY -m venv backend/.venv
if [ -x backend/.venv/Scripts/python.exe ]; then VPY=backend/.venv/Scripts/python.exe; else VPY=backend/.venv/bin/python; fi

$VPY -m pip install -q -r backend/requirements.txt
[ -f backend/.env ] || cp backend/.env.example backend/.env
[ -f frontend/.env ] || cp frontend/.env.example frontend/.env
[ -f kiosk/.env ] || cp kiosk/.env.example kiosk/.env
(cd frontend && { [ -d node_modules ] || npm install --silent; })
(cd kiosk && { [ -d node_modules ] || npm install --silent; })

(cd backend && ../$VPY manage.py migrate --noinput && ../$VPY manage.py seed_demo)

trap 'kill 0' EXIT
(cd backend && ../$VPY -m daphne -b 0.0.0.0 -p 8000 sars_core.asgi:application) &
(cd frontend && npm run dev -- --port 5173) &
(cd kiosk && npm run dev) &
sleep 4
echo
echo "Dashboard : http://localhost:5173   (admin / admin12345)"
echo "Kiosk     : http://localhost:5174   (ATM-001, try withdrawing 20000 to see a redirect)"
echo "SMS       : real via Twilio if keys are in backend/.env, otherwise printed here"
echo "Live demo : in another terminal: cd backend; export USE_SQLITE=1 USE_INMEMORY=1; ../$VPY manage.py simulate_heartbeats"
wait
