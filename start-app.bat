@echo off
echo Starting DGTCP Personnel Management System...

start "DGTCP Backend" cmd /k "cd Backend && npm start"
start "DGTCP Frontend" cmd /k "cd Frontend && npm run dev"

echo Servers started!
echo Frontend: http://localhost:5173
echo Backend: http://localhost:5000
