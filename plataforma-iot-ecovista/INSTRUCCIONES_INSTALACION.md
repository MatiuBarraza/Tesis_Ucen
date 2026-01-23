# 🚀 Instrucciones de Instalación - EcoVista Integrado

## ✅ Todo Integrado y Listo

Todos los módulos de las Fases 1 y 2 han sido completamente integrados en el `server.js` principal.

## 📦 Paso 1: Instalar Dependencias

```bash
cd server
npm install
```

Esto instalará todas las nuevas dependencias:
- helmet
- express-rate-limit
- joi
- sanitize-html
- winston
- compression
- nodemailer
- handlebars

## ⚙️ Paso 2: Configurar Variables de Entorno

1. Copia el archivo de ejemplo:
```bash
cp env.example .env
```

2. Edita el archivo `.env` y configura:

```env
# IMPORTANTE: Genera un JWT_SECRET seguro
# Usa: openssl rand -base64 64
JWT_SECRET=tu-secreto-generado-aqui

# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecovista
DB_USER=postgres
DB_PASSWORD=tu_contraseña_postgres

# CORS - Agrega los orígenes permitidos
ALLOWED_ORIGINS=http://localhost:3000
```

**⚠️ IMPORTANTE**: 
- **NO** uses el valor por defecto de `JWT_SECRET` en producción
- Genera un secreto seguro con: `openssl rand -base64 64`

## 🗄️ Paso 3: Ejecutar Migraciones

Las migraciones se ejecutarán automáticamente al iniciar el servidor, pero puedes ejecutarlas manualmente:

```bash
npm run migrate
```

Esto creará:
- ✅ Tabla de roles
- ✅ Tabla de user_roles
- ✅ Tabla de login_attempts
- ✅ Tabla de locked_accounts
- ✅ Índices optimizados
- ✅ Constraints de integridad

## 🚀 Paso 4: Iniciar el Servidor

```bash
npm start
```

O en modo desarrollo:
```bash
npm run dev
```

El servidor:
1. ✅ Validará las variables de entorno
2. ✅ Inicializará la base de datos
3. ✅ Ejecutará las migraciones automáticamente
4. ✅ Iniciará con todos los middlewares de seguridad

## 🧪 Paso 5: Probar los Nuevos Endpoints

### Login (con rate limiting)
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

**Respuesta incluye**:
- `accessToken`: Token de acceso (15 minutos)
- `refreshToken`: Token de renovación (7 días)
- `user`: Información del usuario con rol

### Refresh Token
```bash
curl -X POST http://localhost:5000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"TU_REFRESH_TOKEN"}'
```

### Recuperación de Contraseña
```bash
# Solicitar reset
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ecovista.com"}'

# En desarrollo, el token se retorna en la respuesta
# En producción, se enviaría por email

# Resetear contraseña
curl -X POST http://localhost:5000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{"token":"TOKEN_RECIBIDO","newPassword":"NuevaPassword123!"}'
```

## 🔐 Nuevas Funcionalidades de Seguridad

### 1. Rate Limiting
- **Login**: Máximo 5 intentos cada 15 minutos
- **API general**: 100 requests cada 15 minutos
- **Bloqueo automático**: Después de 5 intentos fallidos, la cuenta se bloquea por 15 minutos

### 2. Validación de Contraseñas
Las contraseñas ahora deben cumplir:
- ✅ Mínimo 8 caracteres
- ✅ Al menos una mayúscula
- ✅ Al menos una minúscula
- ✅ Al menos un número
- ✅ Al menos un carácter especial

### 3. Sistema de Roles
- **admin**: Acceso completo
- **resident**: Usuario regular (por defecto)
- **viewer**: Solo lectura

Los endpoints de administración ahora usan:
```javascript
authorize('admin')  // Solo administradores
```

### 4. Headers de Seguridad
- ✅ Helmet.js configurado
- ✅ CORS restringido a orígenes permitidos
- ✅ HSTS habilitado
- ✅ XSS Protection
- ✅ No Sniff

### 5. Logging Estructurado
Los logs se guardan en:
- `logs/combined.log`: Todos los logs
- `logs/error.log`: Solo errores

Formato JSON estructurado para fácil análisis.

## 📊 Endpoints Disponibles

### Públicos
- `GET /api/health` - Health check

### Autenticación
- `POST /api/auth/login` - Login (con rate limiting)
- `POST /api/auth/refresh` - Renovar token
- `POST /api/auth/forgot-password` - Solicitar reset
- `POST /api/auth/reset-password` - Resetear contraseña

### Protegidos (requieren token)
- `GET /api/data` - Datos de sensores
- `GET /api/dashboard` - Dashboard
- `GET /api/reports` - Reportes
- `GET /api/user/profile` - Perfil de usuario
- `PUT /api/user/profile` - Actualizar perfil
- `PUT /api/user/password` - Cambiar contraseña

### Administración (requieren rol admin)
- `GET /api/users` - Listar usuarios
- `POST /api/users` - Crear usuario
- `PUT /api/users/:id` - Actualizar usuario
- `DELETE /api/users/:id` - Eliminar usuario

## 🐛 Troubleshooting

### Error: "Variables de entorno faltantes"
- Verifica que el archivo `.env` existe
- Compara con `env.example` para ver qué falta
- Asegúrate de que `JWT_SECRET` no sea el valor por defecto

### Error: "JWT_SECRET está usando el valor por defecto"
```bash
# Genera un nuevo secreto
openssl rand -base64 64

# Actualiza .env
JWT_SECRET=el-secreto-generado
```

### Error en migraciones
- Verifica la conexión a PostgreSQL
- Revisa los logs en `logs/error.log`
- Asegúrate de que PostgreSQL esté corriendo

### Rate limiting muy restrictivo
Puedes ajustar en `.env`:
```env
RATE_LIMIT_LOGIN_MAX=10
RATE_LIMIT_MAX_REQUESTS=200
```

## 📝 Notas Importantes

1. **El servidor original ha sido completamente refactorizado** - Todas las funcionalidades se mantienen pero ahora con mejor seguridad
2. **Las migraciones se ejecutan automáticamente** al iniciar el servidor
3. **Los logs se guardan en `logs/`** - Asegúrate de que el directorio exista
4. **En desarrollo**, el token de reset de contraseña se muestra en la respuesta
5. **En producción**, configura SMTP para enviar emails de recuperación

## ✅ Verificación

Después de iniciar, verifica:

1. ✅ El servidor inicia sin errores
2. ✅ Las migraciones se ejecutaron correctamente
3. ✅ Puedes hacer login
4. ✅ Los logs se están guardando
5. ✅ El health check responde correctamente

## 🎉 ¡Listo!

Tu servidor ahora tiene:
- ✅ Seguridad mejorada
- ✅ Sistema de roles
- ✅ Rate limiting
- ✅ Validación robusta
- ✅ Logging estructurado
- ✅ Manejo de errores centralizado
- ✅ Recuperación de contraseña
- ✅ Refresh tokens

**Todo integrado y funcionando!** 🚀
