@echo off
title EcoVista - Cliente
color 0D
echo.
echo ========================================
echo    EcoVista - Cliente
echo ========================================
echo.

cd client

if not exist "node_modules" (
    echo Instalando dependencias...
    call npm install
)

echo.
echo Iniciando cliente en http://localhost:3000
echo.
call npm start

