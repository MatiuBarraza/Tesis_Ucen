# EcoVista Server - Backend API

Servidor backend para la plataforma IoT EcoVista.

## Inicio Rápido

Ver el README.md principal en la raíz del proyecto para instrucciones completas.

### Comandos Básicos

```bash
npm install          # Instalar dependencias
npm start            # Iniciar servidor
npm run dev          # Modo desarrollo (con auto-reload)
node init-db.js      # Reinicializar base de datos
node check-db.js     # Verificar estado de la base de datos
```

## Endpoints

- `GET /api/health` - Health check
- `POST /api/auth/login` - Iniciar sesión
- `GET /api/data` - Obtener datos de sensores (requiere auth)
- `GET /api/dashboard` - Obtener datos del dashboard (requiere auth)
- `GET /api/sensors/:id/readings` - Historial de lecturas
- `POST /api/sensors/:id/readings` - Crear nueva lectura

## Configuración

Crea un archivo `.env` (opcional) con:

```
PORT=5000
JWT_SECRET=tu-secreto-super-seguro
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecovista
DB_USER=postgres
DB_PASSWORD=tu_contraseña_postgres
```
