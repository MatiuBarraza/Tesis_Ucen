# Backup y restauración — EcoVista

## Backup manual

```bash
cd server
npm run backup
```

Genera un dump SQL en `server/backups/` (según configuración de `scripts/backup-db.js`).

## Backup programado (cron ejemplo)

```cron
0 2 * * * cd /ruta/plataforma-iot-ecovista/server && npm run backup
```

## Restaurar

1. Detener el servidor API.
2. Restaurar el dump:

```bash
psql -h localhost -U postgres -d ecovista -f backups/ecovista-YYYYMMDD.sql
```

3. Ejecutar migraciones pendientes:

```bash
npm run migrate
```

4. Reiniciar servicios:

```bash
docker compose up -d
```

## Verificación post-restore

- `GET /api/health` → 200
- Login admin
- Verificar lecturas en panel y ChirpStack uplink

## Prueba periódica

Restaurar en entorno de staging al menos una vez por semestre y documentar el resultado en el informe de tesis.
