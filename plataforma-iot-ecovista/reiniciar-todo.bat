@echo off
title EcoVista - Reiniciar Todo
color 0A
echo.
echo ========================================
echo    EcoVista - Reiniciar Todo
echo ========================================
echo.

echo [1/5] Deteniendo procesos existentes...
taskkill /F /IM node.exe 2>nul
timeout /t 2 /nobreak >nul

echo [2/5] Reinicializando base de datos...
cd server
if not exist "node_modules" (
    echo       Instalando dependencias del servidor...
    call npm install
)
call node init-db.js
if errorlevel 1 (
    echo.
    echo ERROR: No se pudo inicializar la base de datos
    echo Verifica que PostgreSQL este corriendo
    pause
    exit /b 1
)
cd ..

echo [3/5] Verificando dependencias del cliente...
cd client
if not exist "node_modules" (
    echo       Instalando dependencias del cliente...
    call npm install
)
cd ..

echo [4/5] Iniciando servidor...
cd server
start "EcoVista Server" cmd /k "title EcoVista Server && npm start"
cd ..

echo [5/5] Esperando servidor e iniciando cliente...
timeout /t 5 /nobreak >nul

cd client
start "EcoVista Client" cmd /k "title EcoVista Client && npm start"
cd ..

echo.
echo ========================================
echo    Sistema iniciado correctamente
echo ========================================
echo.
echo Servidor: http://localhost:5000
echo Cliente:  http://localhost:3000
echo.
echo Credenciales de acceso:
echo   Usuario:     admin
echo   Contraseña:  admin123
echo.
echo Las ventanas del servidor y cliente se abrieron
echo El navegador se abrira automaticamente
echo.
pause

