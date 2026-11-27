/**
 * Ingesta de uplinks ChirpStack (HTTP y MQTT) → sensor_readings
 */
const { query } = require('../database');
const logger = require('../utils/logger');
const { bus, EVENTS } = require('../events/bus');
const { emitReadingNew, emitLoraUplink } = require('./realtime.service');
const features = require('../config/features');
const { computeConsumptionDelta } = require('../utils/meter-reading-delta.util');

const normalizeDevEui = (eui) => (eui || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();

const pickRssiSnr = (body) => {
  const rx = Array.isArray(body.rxInfo) ? body.rxInfo[0] : body.rxInfo;
  if (rx) {
    return {
      rssi: rx.rssi != null ? parseInt(rx.rssi, 10) : null,
      snr: rx.snr != null ? parseFloat(rx.snr) : null,
    };
  }
  return { rssi: null, snr: null };
};

const extractDecoded = (body) => {
  if (body.object && typeof body.object === 'object') return body.object;
  return {};
};

const getNested = (obj, pathStr) => {
  if (!pathStr || typeof pathStr !== 'string' || !obj || typeof obj !== 'object') return undefined;
  const parts = pathStr.split('.').filter(Boolean);
  let cur = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
};

const parseNumeric = (v) => {
  if (v == null) return null;
  const n = parseFloat(String(v));
  return Number.isNaN(n) ? null : n;
};

const isActiveWhField = (keyPath) => {
  if (!keyPath) return false;
  const k = keyPath.toLowerCase();
  return k === 'active_wh' || k.endsWith('.active_wh');
};

const valueForSensorTypeLegacy = (object, type) => {
  const o = object || {};
  if (type === 'electricity') {
    if (o.active_wh != null) {
      const wh = parseFloat(String(o.active_wh));
      if (!Number.isNaN(wh)) return wh / 1000;
    }
    const keys = [o.electricity_kwh, o.kwh, o.energy_kwh, o.electricity];
    for (const k of keys) {
      if (k != null) {
        const v = parseFloat(String(k));
        if (!Number.isNaN(v)) return v;
      }
    }
  }
  if (type === 'water_gray') {
    if (o.water_m3 != null) {
      const m3 = parseFloat(String(o.water_m3));
      if (!Number.isNaN(m3)) return m3 * 1000;
    }
    const w = o.water_liters ?? o.liters ?? o.water ?? o.water_l;
    if (w != null) {
      const n = parseFloat(String(w));
      if (!Number.isNaN(n)) return n;
    }
  }
  return null;
};

const valueForSensorRow = (sensor, object) => {
  const custom = (sensor.chirpstack_object_value_key || '').trim();
  if (custom && object && typeof object === 'object') {
    const raw = custom.includes('.') ? getNested(object, custom) : object[custom];
    let n = parseNumeric(raw);
    if (n != null) {
      if (sensor.type === 'electricity' && isActiveWhField(custom)) {
        n /= 1000;
      }
      return n;
    }
  }
  return valueForSensorTypeLegacy(object, sensor.type);
};

/** Uplink de agua no debe escribir consumo kWh en sensor electricity sin campo eléctrico en el payload. */
const payloadHasReadingForType = (object, type) =>
  valueForSensorTypeLegacy(object || {}, type) != null;

const historyHasReadingForType = (decoded, type) => {
  if (!Array.isArray(decoded?.history)) return false;
  return decoded.history.some((entry) => payloadHasReadingForType(entry, type));
};

const normId = (s) => (s == null ? '' : String(s).trim().toLowerCase());

const filterSensorsByChirpMeta = (rows, body) => {
  const appId = body.deviceInfo?.applicationId ?? null;
  const fPort = body.fPort != null && body.fPort !== '' ? Number(body.fPort) : null;
  return rows.filter((s) => {
    // Solo filtrar por applicationId si el uplink lo trae (MQTT a veces no incluye deviceInfo)
    if (s.chirpstack_application_id && appId) {
      if (normId(s.chirpstack_application_id) !== normId(appId)) return false;
    }
    // Solo filtrar por fPort si el uplink lo trae
    if (s.lora_f_port != null && fPort != null) {
      if (Number(s.lora_f_port) !== fPort) return false;
    }
    return true;
  });
};

const insertUplinkEvent = (sensorId, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId) =>
  query(
    `INSERT INTO lora_uplink_events (sensor_id, dev_eui, f_cnt, rssi, snr, raw_payload_base64, decoded, deduplication_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [sensorId, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId]
  );

const notifyLoraUplink = (devEui, sensorId, rssi, snr, eventTime) => {
  if (!features.realtime) return;
  emitLoraUplink({
    devEui,
    sensorId: sensorId ?? null,
    rssi,
    snr,
    receivedAt: (eventTime || new Date()).toISOString(),
  });
};

const touchSensorLoraTelemetry = (sensorId, rssi, snr, eventTime) =>
  query(
    `UPDATE sensors SET
      lora_last_rssi = COALESCE($2, lora_last_rssi),
      lora_last_snr = COALESCE($3, lora_last_snr),
      lora_last_seen_at = $4,
      updated_at = CURRENT_TIMESTAMP
     WHERE id = $1`,
    [sensorId, rssi, snr, eventTime]
  );

const parseEntryTimestamp = (entry, fallback) => {
  if (entry?.timestamp_utc) {
    const parsed = new Date(entry.timestamp_utc);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return fallback;
};

const isHistoryBatch = (decoded) =>
  Array.isArray(decoded?.history) && decoded.history.length > 0;

/**
 * Ingesta batch CLOCKLOG (fPort 4): calcula delta acumulado por registro cronológico.
 * @returns {Promise<{ rawReading: number|null, readingId: number|null, delta: number|null, batchInserted: number, skippedDuplicateMeter: boolean }>}
 */
const processHistoryReadings = async (row, decoded, eventTime) => {
  let prev = row.last_meter_reading != null ? parseFloat(row.last_meter_reading) : null;
  let lastRaw = prev;
  let lastReadingId = null;
  let lastDelta = null;
  let batchInserted = 0;
  let skippedDuplicateMeter = false;

  for (const entry of decoded.history) {
    const raw = valueForSensorRow(row, entry);
    if (raw == null) continue;

    const delta = computeConsumptionDelta(raw, prev);
    if (delta == null) continue;

    const skipZeroDelta = delta === 0 && prev != null;
    const ts = parseEntryTimestamp(entry, eventTime);

    if (!skipZeroDelta) {
      const readingRes = await query(
        `INSERT INTO sensor_readings (sensor_id, value, meter_reading, timestamp)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (sensor_id, timestamp) DO NOTHING
         RETURNING id`,
        [row.id, Math.round(delta * 10000) / 10000, raw, ts]
      );
      if (readingRes.rowCount > 0) {
        lastReadingId = readingRes.rows[0].id;
        lastDelta = delta;
        batchInserted += 1;
      } else {
        skippedDuplicateMeter = true;
      }
    } else {
      skippedDuplicateMeter = true;
    }

    prev = raw;
    lastRaw = raw;
  }

  return {
    rawReading: lastRaw,
    readingId: lastReadingId,
    delta: lastDelta,
    batchInserted,
    skippedDuplicateMeter,
  };
};

/** Vincula uplinks huérfanos (sensor_id NULL) al sensor por dev_eui (prefiere water_gray si hay varios). */
const repairOrphanUplinkEvents = async () => {
  const result = await query(
    `UPDATE lora_uplink_events e
     SET sensor_id = pick.sensor_id
     FROM (
       SELECT e2.id AS event_id,
         (
           SELECT s.id FROM sensors s
           WHERE UPPER(TRIM(s.dev_eui)) = UPPER(TRIM(e2.dev_eui))
             AND s.is_active = true
           ORDER BY CASE WHEN s.type = 'water_gray' THEN 0 ELSE 1 END, s.id
           LIMIT 1
         ) AS sensor_id
       FROM lora_uplink_events e2
       WHERE e2.sensor_id IS NULL
     ) pick
     WHERE e.id = pick.event_id AND pick.sensor_id IS NOT NULL`
  );
  if (result.rowCount > 0) {
    logger.info('Uplinks LoRa huérfanos re-vinculados', { count: result.rowCount });
  }
  await backfillLoraTelemetryFromUplinks();
  return result.rowCount;
};

/** Restaura lora_last_seen_at / señal desde el último uplink por DevEUI (p. ej. tras registrar agua). */
const backfillLoraTelemetryFromUplinks = async () => {
  const result = await query(
    `UPDATE sensors s SET
      lora_last_seen_at = latest.received_at,
      lora_last_rssi = COALESCE(latest.rssi, s.lora_last_rssi),
      lora_last_snr = COALESCE(latest.snr, s.lora_last_snr),
      updated_at = CURRENT_TIMESTAMP
     FROM (
       SELECT s2.id AS sensor_id, e.received_at, e.rssi, e.snr
       FROM sensors s2
       CROSS JOIN LATERAL (
         SELECT received_at, rssi, snr
         FROM lora_uplink_events ev
         WHERE UPPER(TRIM(ev.dev_eui)) = UPPER(TRIM(s2.dev_eui))
         ORDER BY received_at DESC
         LIMIT 1
       ) e
       WHERE s2.dev_eui IS NOT NULL
         AND s2.is_active = true
         AND s2.type = 'water_gray'
         AND (s2.lora_last_seen_at IS NULL OR s2.lora_last_seen_at < e.received_at)
     ) latest
     WHERE s.id = latest.sensor_id`
  );
  if (result.rowCount > 0) {
    logger.info('Telemetría LoRa de agua restaurada desde uplinks', { count: result.rowCount });
  }
  return result.rowCount;
};

/**
 * Procesa un evento uplink (mismo formato que integración HTTP ChirpStack).
 * @returns {Promise<{ statusCode: number, body: object }>}
 */
const processChirpStackUplink = async (body) => {
  let claimedDedup = false;
  let deduplicationIdForCleanup = null;

  try {
    const deduplicationId =
      typeof body.deduplicationId === 'string' && body.deduplicationId.trim()
        ? body.deduplicationId.trim()
        : null;

    const devEui = normalizeDevEui(
      body.deviceInfo?.devEui || body.devEUI || body.devEui || ''
    );
    if (!devEui || devEui.length < 8) {
      return { statusCode: 400, body: { ok: false, error: 'devEui ausente o inválido' } };
    }

    if (deduplicationId) {
      deduplicationIdForCleanup = deduplicationId;
      const claim = await query(
        `INSERT INTO chirpstack_uplink_idempotency (deduplication_id) VALUES ($1)
         ON CONFLICT (deduplication_id) DO NOTHING RETURNING deduplication_id`,
        [deduplicationId]
      );
      if (claim.rowCount === 0) {
        return {
          statusCode: 200,
          body: { ok: true, duplicate: true, deduplicationId, reason: 'skipped_duplicate' },
        };
      }
      claimedDedup = true;
    }

    const fCnt =
      body.fCnt != null
        ? Number(body.fCnt)
        : body.f_cnt != null
          ? Number(body.f_cnt)
          : null;
    const { rssi, snr } = pickRssiSnr(body);
    const rawB64 = typeof body.data === 'string' ? body.data : null;
    const decoded = extractDecoded(body);

    const sensorsResult = await query(
      `SELECT id, type, unit, chirpstack_application_id, lora_f_port, chirpstack_object_value_key,
              last_meter_reading
       FROM sensors WHERE UPPER(TRIM(dev_eui)) = $1 AND is_active = true`,
      [devEui]
    );

    const matchedByEui = sensorsResult.rows;
    const filteredRows = filterSensorsByChirpMeta(matchedByEui, body);

    if (matchedByEui.length > 0 && filteredRows.length === 0) {
      const eventTime = body.time ? new Date(body.time) : new Date();
      await insertUplinkEvent(null, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
      notifyLoraUplink(devEui, null, rssi, snr, eventTime);
      return {
        statusCode: 200,
        body: {
          ok: true,
          devEui,
          reason: 'filtered_by_application_or_fport',
          applicationId: body.deviceInfo?.applicationId ?? null,
          fPort: body.fPort != null ? Number(body.fPort) : null,
        },
      };
    }

    if (filteredRows.length === 0) {
      const eventTime = body.time ? new Date(body.time) : new Date();
      await insertUplinkEvent(null, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
      notifyLoraUplink(devEui, null, rssi, snr, eventTime);
      logger.warn('ChirpStack uplink sin sensor vinculado', { devEui });
      return { statusCode: 202, body: { ok: true, warning: 'unknown_dev_eui', devEui } };
    }

    const eventTime = body.time ? new Date(body.time) : new Date();
    const inserted = [];
    let telemetryRecorded = false;

    for (const row of filteredRows) {
      await touchSensorLoraTelemetry(row.id, rssi, snr, eventTime);

      if (row.type === 'electricity' && isHistoryBatch(decoded) && !historyHasReadingForType(decoded, 'electricity')) {
        await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
        notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
        telemetryRecorded = true;
        inserted.push({ sensorId: row.id, type: row.type, reason: 'telemetry_only_no_electricity_payload' });
        continue;
      }

      if (isHistoryBatch(decoded)) {
        const batchResult = await processHistoryReadings(row, decoded, eventTime);

        if (batchResult.rawReading == null) {
          await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
          notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
          telemetryRecorded = true;
          inserted.push({ sensorId: row.id, type: row.type, reason: 'telemetry_only_batch_empty' });
          continue;
        }

        await query(
          `UPDATE sensors SET
            last_meter_reading = $2,
            lora_last_rssi = COALESCE($3, lora_last_rssi),
            lora_last_snr = COALESCE($4, lora_last_snr),
            lora_last_seen_at = $5,
            updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [row.id, batchResult.rawReading, rssi, snr, eventTime]
        );
        await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
        notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
        telemetryRecorded = true;
        inserted.push({
          sensorId: row.id,
          type: row.type,
          readingId: batchResult.readingId,
          rawReading: batchResult.rawReading,
          delta: batchResult.delta,
          batchInserted: batchResult.batchInserted,
          skippedDuplicateMeter: batchResult.skippedDuplicateMeter,
          reason: 'batch_history',
        });

        if (batchResult.readingId && batchResult.delta != null && features.realtime) {
          const lastEntry = decoded.history[decoded.history.length - 1];
          const payload = {
            sensorId: row.id,
            type: row.type,
            value: batchResult.delta,
            readingId: batchResult.readingId,
            timestamp: parseEntryTimestamp(lastEntry, eventTime).toISOString(),
          };
          bus.emit(EVENTS.READING_INSERTED, payload);
          emitReadingNew(payload);
        }
        continue;
      }

      const rawReading = valueForSensorRow(row, decoded);
      if (rawReading == null) {
        await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
        notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
        telemetryRecorded = true;
        inserted.push({ sensorId: row.id, type: row.type, reason: 'telemetry_only' });
        continue;
      }

      const lastRaw =
        row.last_meter_reading != null ? parseFloat(row.last_meter_reading) : null;
      const delta = computeConsumptionDelta(rawReading, lastRaw);
      if (delta == null) {
        await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
        notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
        telemetryRecorded = true;
        inserted.push({ sensorId: row.id, type: row.type, reason: 'telemetry_only_invalid_delta' });
        continue;
      }

      const skipZeroDelta = delta === 0 && lastRaw != null;
      let readingId = null;
      if (!skipZeroDelta) {
        const readingRes = await query(
          `INSERT INTO sensor_readings (sensor_id, value, meter_reading, timestamp) VALUES ($1, $2, $3, $4) RETURNING id`,
          [row.id, Math.round(delta * 10000) / 10000, rawReading, eventTime]
        );
        readingId = readingRes.rows[0].id;
      }

      await query(
        `UPDATE sensors SET
          last_meter_reading = $2,
          lora_last_rssi = COALESCE($3, lora_last_rssi),
          lora_last_snr = COALESCE($4, lora_last_snr),
          lora_last_seen_at = $5,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [row.id, rawReading, rssi, snr, eventTime]
      );
      await insertUplinkEvent(row.id, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
      notifyLoraUplink(devEui, row.id, rssi, snr, eventTime);
      telemetryRecorded = true;
      inserted.push({
        sensorId: row.id,
        type: row.type,
        readingId,
        rawReading,
        delta: skipZeroDelta ? 0 : delta,
        skippedDuplicateMeter: skipZeroDelta,
      });

      if (!skipZeroDelta && readingId && features.realtime) {
        const payload = {
          sensorId: row.id,
          type: row.type,
          value: delta,
          readingId,
          timestamp: eventTime.toISOString(),
        };
        bus.emit(EVENTS.READING_INSERTED, payload);
        emitReadingNew(payload);
      }
    }

    if (inserted.length > 0) {
      const withReading = inserted.filter((x) => x.readingId || x.rawReading != null);
      if (withReading.length > 0) {
        logger.info('ChirpStack uplink → lectura guardada', {
          devEui,
          fPort: body.fPort != null ? Number(body.fPort) : null,
          inserted: withReading,
        });
      } else if (telemetryRecorded) {
        logger.debug('ChirpStack uplink → telemetría LoRa (sin lectura decodificada)', { devEui });
      }
    }

    if (!telemetryRecorded) {
      const eventTime = body.time ? new Date(body.time) : new Date();
      await insertUplinkEvent(null, devEui, fCnt, rssi, snr, rawB64, decoded, deduplicationId);
      notifyLoraUplink(devEui, null, rssi, snr, eventTime);
      return {
        statusCode: 200,
        body: { ok: true, devEui, reason: 'no_decoded_value' },
      };
    }

    const hasReading = inserted.some((x) => x.readingId);
    return {
      statusCode: hasReading ? 201 : 200,
      body: {
        ok: true,
        devEui,
        inserted,
        reason: hasReading ? 'inserted' : 'telemetry_only',
      },
    };
  } catch (error) {
    if (claimedDedup && deduplicationIdForCleanup) {
      await query('DELETE FROM chirpstack_uplink_idempotency WHERE deduplication_id = $1', [
        deduplicationIdForCleanup,
      ]).catch(() => {});
    }
    throw error;
  }
};

module.exports = {
  processChirpStackUplink,
  repairOrphanUplinkEvents,
  backfillLoraTelemetryFromUplinks,
  normalizeDevEui,
};
