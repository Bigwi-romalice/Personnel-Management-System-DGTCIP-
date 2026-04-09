@echo off
echo ===================================================
echo DGTCP Personnel Management System - Auto Setup
echo ===================================================
echo.

echo [1/5] Setting up environment variables...
cd Backend
if not exist .env (
    copy .env.example .env
    echo Created .env from .env.example
) else (
    echo .env already exists
)

echo.
echo [2/5] Installing Backend dependencies...
call npm install
if %errorlevel% neq 0 (
    echo Error installing backend dependencies.
    pause
    exit /b %errorlevel%
)

echo.
echo [3/5] Initializing Database (PostgreSQL)...
echo ---------------------------------------------------
echo CRITICAL: You MUST create a database named 'dgtcip_db' in pgAdmin first.
echo ---------------------------------------------------
call npx prisma generate
call npx prisma db push
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Could not connect to PostgreSQL.
    echo 1. Create a database named 'dgtcip_db' manual in pgAdmin.
    echo 2. Check your password in Backend/.env
    pause
    exit /b %errorlevel%
)
echo.
echo seeding database with test accounts...
node seed_roles.js
echo.
echo ✅ Database is ready with test accounts!
echo - supervisor@gmail.com (password123)
echo - it@gmail.com (password123)

echo.
echo [4/5] Installing Frontend dependencies...
cd ../Frontend
call npm install
if %errorlevel% neq 0 (
    echo Error installing frontend dependencies.
    pause
    exit /b %errorlevel%
)

echo.
echo [5/5] Setup Complete! 
echo.
echo You can now start the application using 'start-app.bat' in the project root.
echo.
pause
