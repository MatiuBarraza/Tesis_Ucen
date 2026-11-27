# EcoVista — Plataforma IoT

Monorepo de la plataforma EcoVista (tesis UCEN): monitoreo de consumo eléctrico y aguas grises vía sensores LoRa/ChirpStack.

## Estructura

- `client/` — React (CRA), dashboard e informes
- `server/` — Express + PostgreSQL, API REST
- `scripts/` — utilidades de despliegue y parches

## Requisitos

- Node.js 18+
- PostgreSQL 14+

## Desarrollo local

```bash
# Backend
cd server
cp .env.example .env
npm install
npm run migrate
npm run dev

# Frontend (otra terminal)
cd client
cp .env.example .env
npm install
npm start
```

- API: http://localhost:5000/api/health
- UI: http://localhost:3000

## Panel profesional (administradores)

- `GET /api/dashboard/professional?timeframe=30` — dashboard agregado con insights, alertas, benchmark y sustentabilidad
- Widgets didácticos: estanque (agua) y ampolleta (electricidad)
- Comparativas VS en el panel principal
- Exportación PNG ejecutiva (sin depender de CSV)

## Roles

| Rol | Acceso |
|-----|--------|
| admin | Panel profesional, informes, configuración |
| resident | Panel simplificado, metas, huella de carbono |
| viewer | Lectura (sin configuración ni escritura) |

## Docker (opcional)

```bash
docker compose up --build
```

## Tests

```bash
cd server && npm test
cd client && npm test -- --watchAll=false
```

## ChirpStack

Ver `server/docs/chirpstack-http-integration.md` para integración de uplinks HTTP/MQTT.
