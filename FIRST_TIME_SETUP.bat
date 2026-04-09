@echo off
echo ==================================================
echo   DGTCIP SYSTEM - FIRST TIME SETUP
echo ==================================================
echo.
echo 1. Installing libraries (this takes 1-2 minutes)...
call npm run install-all

echo.
echo 2. Initializing Database Tables...
cd Backend
call npx prisma db push
cd ..

echo.
echo ==================================================
echo   SETUP COMPLETE!
echo ==================================================
echo.
echo IMPORTANT: Make sure your PostgreSQL is running!
echo You can now run the system using:
echo 1. start-app.bat (to run the management system)
echo 2. open-website.bat (to view the public website)
echo.
pause
