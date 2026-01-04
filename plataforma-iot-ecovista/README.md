# 🚀 EcoVista - Plataforma IoT de Monitoreo Ambiental

Sistema completo de monitoreo de consumo de electricidad y agua con dashboard interactivo.

## 📋 Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

1. **Node.js** (versión 14 o superior)
   - Descarga: https://nodejs.org/
   - Verifica instalación: `node --version` y `npm --version`

2. **PostgreSQL** (versión 12 o superior)
   - Descarga: https://www.postgresql.org/download/
   - Asegúrate de que el servicio esté corriendo

3. **Git** (opcional, para clonar el repositorio)

## 🎯 Inicio Rápido (Windows)

### Opción 1: Automático (Recomendado) ⭐

1. **Doble clic** en el archivo: `reiniciar-todo.bat`
2. Espera a que se abran 2 ventanas:
   - Ventana del servidor (puerto 5000)
   - Ventana del cliente (puerto 3000)
3. El navegador se abrirá automáticamente en http://localhost:3000
4. Inicia sesión con:
   - **Usuario:** `admin`
   - **Contraseña:** `admin123`

¡Listo! El sistema está funcionando.

### Opción 2: Manual

Si prefieres iniciar manualmente o estás en Linux/Mac:

#### Paso 1: Configurar Base de Datos

1. Asegúrate de que PostgreSQL esté corriendo
2. (Opcional) Crea un archivo `.env` en `server/` con:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=ecovista
   DB_USER=postgres
   DB_PASSWORD=tu_contraseña_postgres
   ```

#### Paso 2: Inicializar Base de Datos

```bash
cd plataforma-iot-ecovista/server
node init-db.js
```

Esto creará:
- ✅ Tablas necesarias
- ✅ Usuarios: `admin`/`admin123` y `usuario`/`usuario123`
- ✅ Sensores de electricidad y agua
- ✅ 1,440 lecturas de ejemplo (30 días)

#### Paso 3: Iniciar Servidor

```bash
cd plataforma-iot-ecovista/server
npm start
```

Deberías ver:
```
✅ Servidor corriendo en http://localhost:5000
📡 Endpoints disponibles:
   GET  http://localhost:5000/api/health
   POST http://localhost:5000/api/auth/login
   GET  http://localhost:5000/api/dashboard
```

#### Paso 4: Iniciar Cliente (en otra terminal)

```bash
cd plataforma-iot-ecovista/client
npm start
```

El navegador se abrirá automáticamente en http://localhost:3000

## 🔑 Credenciales de Acceso

- **Usuario Administrador:**
  - Usuario: `admin`
  - Contraseña: `admin123`

- **Usuario Regular:**
  - Usuario: `usuario`
  - Contraseña: `usuario123`

## 📁 Estructura del Proyecto

```
plataforma-iot-ecovista/
├── client/                 # Frontend React
│   ├── src/
│   │   ├── App.js         # Componente principal
│   │   ├── Login.js       # Pantalla de login
│   │   ├── Dashboard.js   # Dashboard principal
│   │   └── ...
│   └── package.json
├── server/                 # Backend Node.js/Express
│   ├── server.js          # Servidor principal
│   ├── database.js        # Configuración de base de datos
│   ├── init-db.js         # Script de inicialización
│   └── package.json
├── reiniciar-todo.bat     # Script automático (Windows)
└── README.md              # Este archivo
```

## 🛠️ Scripts Disponibles

### Windows (.bat)

- **`reiniciar-todo.bat`** ⭐ - Reinicia todo (base de datos + servidor + cliente)
- `start-all.bat` - Inicia servidor y cliente
- `start-server.bat` - Solo servidor
- `start-client.bat` - Solo cliente

### NPM (Server)

```bash
cd server
npm start          # Inicia el servidor
npm run dev        # Modo desarrollo (con auto-reload)
node init-db.js    # Reinicializa la base de datos
node check-db.js   # Verifica estado de la base de datos
```

### NPM (Client)

```bash
cd client
npm start          # Inicia el cliente React
npm run build      # Construye para producción
```

## 🔧 Configuración de Base de Datos

### Variables de Entorno (Opcional)

Crea un archivo `server/.env` si necesitas cambiar la configuración:

```env
PORT=5000
JWT_SECRET=tu-secreto-super-seguro
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecovista
DB_USER=postgres
DB_PASSWORD=tu_contraseña_postgres
```

Si no creas el archivo `.env`, se usarán los valores por defecto.

### Reinicializar Base de Datos

Si necesitas reinicializar completamente la base de datos:

```bash
cd server
node init-db.js
```

Esto eliminará y recreará:
- Todos los usuarios
- Todos los sensores
- Todas las lecturas

## 🌐 URLs y Endpoints

### Frontend
- **Cliente:** http://localhost:3000
- **Login:** http://localhost:3000 (automático)

### Backend API
- **Servidor:** http://localhost:5000
- **Health Check:** http://localhost:5000/api/health
- **Login:** `POST http://localhost:5000/api/auth/login`
- **Dashboard:** `GET http://localhost:5000/api/dashboard` (requiere autenticación)
- **Datos:** `GET http://localhost:5000/api/data` (requiere autenticación)

## 🐛 Solución de Problemas

### El servidor no inicia

1. **Verifica PostgreSQL:**
   - Windows: Busca "Services" → busca "postgresql" → verifica que esté "Running"
   - Linux: `sudo systemctl status postgresql`
   - Mac: `brew services list`

2. **Verifica las credenciales:**
   - Edita `server/.env` con las credenciales correctas de PostgreSQL

3. **Verifica el puerto:**
   - Asegúrate de que el puerto 5000 no esté en uso

### El cliente no inicia

1. **Instala dependencias:**
   ```bash
   cd client
   npm install
   ```

2. **Verifica el puerto:**
   - Asegúrate de que el puerto 3000 no esté en uso

### Error 401 (Unauthorized) en login

1. **Verifica credenciales:**
   - Usa: `admin` / `admin123`

2. **Reinicializa la base de datos:**
   ```bash
   cd server
   node init-db.js
   ```

### Error 404 en dashboard

1. **Reinicia el servidor** después de inicializar la base de datos
2. **Verifica que el servidor esté corriendo** en http://localhost:5000
3. **Verifica la base de datos:**
   ```bash
   cd server
   node check-db.js
   ```

### PostgreSQL no se conecta

1. **Verifica que PostgreSQL esté corriendo**
2. **Verifica las credenciales** en `server/.env`
3. **Verifica que la base de datos exista:**
   ```sql
   CREATE DATABASE ecovista;
   ```
   (El script `init-db.js` la crea automáticamente si tiene permisos)

## 📊 Características del Dashboard

- ✅ **Sidebar colapsable** con navegación
- ✅ **Tarjetas de consumo actual** (Electricidad y Agua)
- ✅ **Gráfico de tendencias** con selector de tiempo
- ✅ **Tabla de lecturas detalladas** con exportación CSV
- ✅ **Diseño responsive** y profesional
- ✅ **Botón de cerrar sesión** al lado del nombre de usuario

## 🔄 Flujo de Trabajo Típico

1. **Primera vez:**
   - Ejecuta `reiniciar-todo.bat` (o sigue los pasos manuales)
   - Espera a que se inicialice la base de datos
   - Inicia sesión con `admin` / `admin123`

2. **Uso diario:**
   - Ejecuta `reiniciar-todo.bat` para iniciar todo
   - O inicia manualmente servidor y cliente

3. **Si algo falla:**
   - Ejecuta `reiniciar-todo.bat` para reiniciar todo
   - O reinicializa la base de datos con `node init-db.js`

## 📝 Notas Importantes

- El servidor debe estar corriendo **antes** de usar el cliente
- La base de datos se inicializa automáticamente al iniciar el servidor
- Los datos de ejemplo se generan automáticamente (30 días de lecturas)
- El token JWT expira después de 24 horas

## 🆘 Soporte

Si tienes problemas:

1. Verifica que PostgreSQL esté corriendo
2. Verifica que Node.js esté instalado correctamente
3. Revisa los logs en las ventanas del servidor y cliente
4. Ejecuta `node server/check-db.js` para verificar la base de datos

## 📄 Licencia

Este proyecto es parte de una tesis universitaria.

---

**Desarrollado con ❤️ para monitoreo ambiental**

