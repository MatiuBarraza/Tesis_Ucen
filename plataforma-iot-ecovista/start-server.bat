@echo off
title EcoVista - Servidor
color 0C
echo.
echo ========================================
echo    EcoVista - Servidor
echo ========================================
echo.

cd server

if not exist "node_modules" (
    echo Instalando dependencias...
    call npm install
)

echo.
echo Inicializando base de datos...
call node init-db.js

echo.
echo Iniciando servidor en http://localhost:5000
echo.
call npm start

