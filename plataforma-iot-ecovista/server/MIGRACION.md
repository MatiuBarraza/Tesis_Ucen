# Guía de Migración - Nueva Estructura

## 📋 Resumen

Se ha implementado una nueva estructura modular para el servidor con mejoras de seguridad, logging, validación y autenticación.

## 🚀 Instalación de Dependencias

Primero, instala las nuevas dependencias:

```bash
cd server
npm install
```

## 📁 Nueva Estructura

```
server/
├── config/
│   └── environment.js          # Configuración y validación de variables de entorno
├── middleware/
│   ├── auth.middleware.js      # Autenticación y autorización
│   ├── errorHandler.middleware.js  # Manejo centralizado de errores
│   ├── rateLimiter.middleware.js   # Rate limiting
│   ├── security.middleware.js      # Headers de seguridad (Helmet, CORS)
│   └── validation.middleware.js    # Validación y sanitización
├── services/
│   └── auth.service.js         # Lógica de negocio de autenticación
├── routes/
│   └── auth.routes.js          # Rutas de autenticación
├── utils/
│   ├── logger.js               # Sistema de logging estructurado
│   └── passwordValidator.js    # Validador de contraseñas
├── migrations/
│   ├── 001_create_roles.sql    # Migración: Sistema de roles
│   ├── 002_add_indexes.sql     # Migración: Índices optimizados
│   └── run-migrations.js      # Script para ejecutar migraciones
└── scripts/
    └── backup-db.js            # Script de backup automatizado
```

## 🔧 Configuración

### 1. Actualizar archivo .env

Asegúrate de que tu archivo `.env` tenga todas las variables necesarias. Puedes usar `env.example` como referencia.

**IMPORTANTE**: Cambia el `JWT_SECRET` por un valor seguro:
```bash
# Generar un secreto seguro
openssl rand -base64 64
```

### 2. Ejecutar Migraciones

```bash
npm run migrate
```

Esto creará:
- Tabla de roles
- Tabla de user_roles
- Tabla de login_attempts
- Tabla de locked_accounts
- Índices optimizados
- Constraints adicionales

### 3. Verificar que todo funciona

El servidor original (`server.js`) sigue funcionando. Los nuevos módulos están listos para ser integrados gradualmente.

## 🔄 Migración Gradual

### Opción 1: Usar nuevos módulos en server.js existente

Puedes empezar a usar los nuevos módulos en `server.js`:

```javascript
// Reemplazar el login endpoint
const authService = require('./services/auth.service');
const { loginLimiter } = require('./middleware/rateLimiter.middleware');
const { validate, schemas } = require('./middleware/validation.middleware');

app.post('/api/auth/login', 
  loginLimiter,
  validate(schemas.login),
  async (req, res, next) => {
    try {
      const result = await authService.login(
        req.body.username, 
        req.body.password, 
        req.ip
      );
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  }
);
```

### Opción 2: Usar las nuevas rutas de autenticación

```javascript
// En server.js, agregar:
const authRoutes = require('./routes/auth.routes');
app.use('/api/auth', authRoutes);
```

Esto reemplazará los endpoints de autenticación con las nuevas versiones que incluyen:
- ✅ Rate limiting
- ✅ Validación con Joi
- ✅ Sanitización
- ✅ Refresh tokens
- ✅ Recuperación de contraseña
- ✅ Bloqueo de cuenta por intentos fallidos

## ✨ Nuevas Funcionalidades

### 1. Sistema de Roles (RBAC)

Los usuarios ahora tienen roles:
- `admin`: Acceso completo
- `resident`: Usuario regular
- `viewer`: Solo lectura

Para usar autorización por roles:

```javascript
const { authenticateToken, authorize } = require('./middleware/auth.middleware');

// Solo administradores
app.get('/api/users', 
  authenticateToken, 
  authorize('admin'),
  async (req, res, next) => {
    // ...
  }
);
```

### 2. Refresh Tokens

```javascript
// Login retorna accessToken y refreshToken
POST /api/auth/login
Response: {
  accessToken: "...",
  refreshToken: "...",
  user: {...}
}

// Renovar access token
POST /api/auth/refresh
Body: { refreshToken: "..." }
Response: {
  accessToken: "...",
  refreshToken: "..."
}
```

### 3. Recuperación de Contraseña

```javascript
// Solicitar reset
POST /api/auth/forgot-password
Body: { email: "user@example.com" }

// Resetear contraseña
POST /api/auth/reset-password
Body: {
  token: "...",
  newPassword: "..."
}
```

### 4. Validación de Contraseñas

Las contraseñas ahora deben cumplir:
- Mínimo 8 caracteres
- Al menos una mayúscula
- Al menos una minúscula
- Al menos un número
- Al menos un carácter especial

### 5. Rate Limiting

- **Login**: 5 intentos cada 15 minutos
- **API general**: 100 requests cada 15 minutos
- **Creación de recursos**: 10 por hora

### 6. Logging Estructurado

Los logs ahora se guardan en:
- `logs/combined.log`: Todos los logs
- `logs/error.log`: Solo errores

Formato JSON estructurado para fácil análisis.

## 🧪 Testing

Para probar los nuevos endpoints:

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Refresh token
curl -X POST http://localhost:5000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"..."}'

# Solicitar reset de contraseña
curl -X POST http://localhost:5000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ecovista.com"}'
```

## 📝 Próximos Pasos

1. ✅ Migrar todas las rutas a la nueva estructura
2. ✅ Implementar servicios para dashboard, sensores, etc.
3. ✅ Agregar tests
4. ✅ Documentar API con Swagger

## ⚠️ Notas Importantes

- El servidor original (`server.js`) sigue funcionando
- Los nuevos módulos son compatibles con el código existente
- La migración puede hacerse gradualmente
- Las migraciones son idempotentes (se pueden ejecutar múltiples veces)

## 🐛 Troubleshooting

### Error: "Variables de entorno faltantes"
- Verifica que el archivo `.env` existe
- Compara con `env.example` para ver qué falta

### Error: "JWT_SECRET está usando el valor por defecto"
- Genera un nuevo secreto seguro
- Actualiza el archivo `.env`

### Error en migraciones
- Verifica la conexión a la base de datos
- Revisa los logs en `logs/error.log`

## 📞 Soporte

Si encuentras problemas, revisa:
1. Los logs en `logs/error.log`
2. La consola del servidor
3. El archivo `env.example` para verificar configuración
