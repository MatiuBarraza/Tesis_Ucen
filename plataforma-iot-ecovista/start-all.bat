@echo off
title EcoVista - Iniciar Todo
color 0B
echo.
echo ========================================
echo    EcoVista - Iniciar Servidor y Cliente
echo ========================================
echo.

echo Iniciando servidor...
cd server
start "EcoVista Server" cmd /k "title EcoVista Server && npm start"
cd ..

timeout /t 3 /nobreak >nul

echo Iniciando cliente...
cd client
start "EcoVista Client" cmd /k "title EcoVista Client && npm start"
cd ..

echo.
echo ========================================
echo    Sistema iniciado
echo ========================================
echo.
echo Servidor: http://localhost:5000
echo Cliente:  http://localhost:3000
echo.
echo Credenciales: admin / admin123
echo.
pause

