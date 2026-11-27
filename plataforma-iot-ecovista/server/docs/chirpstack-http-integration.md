# Integración ChirpStack → EcoVista (automática)

EcoVista ingiere uplinks de dos formas **sin intervención manual** tras el arranque del servidor:

1. **MQTT** (recomendado): el servidor se suscribe a `application/+/device/+/event/up` en Mosquitto (`CHIRPSTACK_MQTT_URL`).
2. **HTTP** (opcional/redundante): integración HTTP en ChirpStack hacia `/api/integrations/chirpstack/uplink`.

Variables en `server/.env`: `AUTOMATION_INTERVAL_MS=600000` (tareas cada 10 min), `CHIRPSTACK_MQTT_ENABLED=true`.

En ChirpStack v4, habilita en la aplicación la integración **MQTT** (publicación de eventos) además o en lugar de HTTP.

---

## Integración HTTP (opcional)

Los uplinks que ves en la UI de ChirpStack **no llegan solos** por HTTP hasta configurar la integración.

## Requisitos

1. API EcoVista en marcha (`npm run dev` en `server/`, puerto **5000** por defecto).
2. `CHIRPSTACK_INTEGRATION_API_KEY` definida en `server/.env` (misma clave en ChirpStack).
3. Sensor en EcoVista con `dev_eui`, `chirpstack_application_id` y codec que exponga `water_liters` (AIS01-LB) u otra clave en `chirpstack_object_value_key`.

## Configuración en ChirpStack (v4)

En **Applications → tu app → Integrations → Add HTTP integration**:

| Campo | Valor (desarrollo local, ChirpStack en Docker) |
|--------|--------------------------------------------------|
| **Event endpoint URL(s)** | `http://host.docker.internal:5000/api/integrations/chirpstack/uplink?event=up` |
| **Headers** | `X-API-Key: <valor de CHIRPSTACK_INTEGRATION_API_KEY>` |
| **Encoding** | **JSON** (no Protobuf) |

> **Importante:** desde un contenedor Docker, `http://localhost:5000` apunta al propio contenedor, no a tu PC. En Windows/Mac usa `host.docker.internal`. En Linux puede requerir `extra_hosts` en `docker-compose.yml`.

Eventos a habilitar: al menos **Uplink**.

## Verificación

```bash
cd server
node scripts/test-chirpstack-uplink-local.js
```

Con sensor de agua configurado, el cuerpo de prueba debe incluir `object.water_liters` (ver `scripts/test-chirpstack-uplink-local.js`).

En logs del servidor debe aparecer: `ChirpStack uplink → lectura guardada`.

En la app: **Sustentabilidad → LoRa** o `GET /api/lora/health` (con token): `lora_last_seen_at` y `recentUplinks` deben actualizarse tras cada uplink real.

## Codec AIS01-LB (agua)

El codec se configura **solo en ChirpStack** (Device profile → Codec → Custom JavaScript), de forma manual. EcoVista no incluye ni ejecuta el codec: solo consume el `object` ya decodificado.

| Campo en `object` | Uso en EcoVista |
|-------------------|-----------------|
| `water_liters` | Valor principal (m³ × 1000); coincide con `chirpstack_object_value_key` |
| `water_m3` | Lectura del dial (ej. 479,88 m³); también aceptada por el API |
| `timestamp_utc` | Timestamp ISO-8601 UTC de la lectura (batch history) |
| `battery_v` | Batería en voltios (auditoría en `lora_uplink_events`) |
| `history[]` | **Obligatorio en fPort 4/6** — EcoVista guarda cada registro como delta cronológico |
| `camera_detected` | `true` si el byte 15 (detection mark) = `01` |

> No uses campos TTN (`Reading`, `BatV`, `Data_Time`): el API no los lee y la lectura no se guarda.

Si ChirpStack muestra un `water_m3` distinto al medidor físico, el payload ya viene mal desde el **reconocimiento AI del AIS01**; recalibrar cámara según [manual Dragino](https://wiki.dragino.com/xwiki/bin/view/Main/AI%20Image%20Sensor%20Calibration/).

## Problemas frecuentes

| Síntoma | Causa |
|---------|--------|
| Uplinks en ChirpStack, nada en EcoVista | Integración HTTP ausente o URL incorrecta (`localhost` desde Docker). |
| Eventos en `lora_uplink_events` pero sin lecturas | Codec sin campo numérico (`water_liters`, etc.) o `chirpstack_object_value_key` mal configurado. |
| `filtered_by_application_or_fport` | `chirpstack_application_id` o `lora_f_port` del sensor no coinciden con el uplink. |
| UI no se mueve al instante | El panel refresca cada 10 min (`REACT_APP_DASHBOARD_POLL_MS=600000`). Tras un uplink, espera el próximo ciclo o recarga la página. |
| MQTT desconectado | Verifica `CHIRPSTACK_MQTT_URL` (desde Docker: `mqtt://host.docker.internal:1883` no aplica al API en host; usa `mqtt://127.0.0.1:1883` si Mosquitto expone 1883). |
