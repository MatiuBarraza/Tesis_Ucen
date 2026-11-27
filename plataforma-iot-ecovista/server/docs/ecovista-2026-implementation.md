# EcoVista 2026 — Notas de implementación

## Migración frontend (Vite)

- `npm run dev` / `npm start` en `client/` (puerto 3000)
- Variables: prefijo `VITE_*` (ver `.env.example`)
- Build output: `client/dist/` (Docker/nginx)

## Nuevos endpoints

| Endpoint | Descripción |
|----------|-------------|
| `GET /api/docs` | Swagger UI |
| `GET /api/analytics/forecast?sensorId=` | Predicción Holt-Winters |
| `GET /api/analytics/anomalies?sensorId=` | Detección anomalías |
| `GET /api/analytics/insights` | Insights + scoring |
| `GET /api/reports/pdf` | Export PDF |
| `GET /api/reports/excel` | Export Excel |
| `POST /api/security/totp/setup` | Configurar 2FA |
| `GET/PUT /api/personalization/layout/default` | Layout dashboard |
| `GET/POST /api/collaboration/webhooks` | Webhooks salientes |

## Realtime

Socket.io en el mismo puerto del API. Eventos: `reading:new`, `alert:new`.

## Migración DB

```bash
npm run migrate
```

Aplica `032_ecovista_2026.sql` (y opcionalmente `033_timescaledb_optional.sql`).
