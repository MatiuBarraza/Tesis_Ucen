/**
 * Medidor electricity (mismo DevEUI que agua): mantener en línea en UI y BD.
 */
const { query } = require('../database');
const automation = require('../config/automation');

const isRecentSeen = (ts, thresholdMs = automation.loraOnlineThresholdMs) => {
  if (!ts) return false;
  const t = new Date(ts).getTime();
  return !Number.isNaN(t) && Date.now() - t < thresholdMs;
};

/** Medidor eléctrico activo se considera siempre en línea (datos manuales / mismo DevEUI que LoRa). */
const resolveSensorOnline = (row, thresholdMs = automation.loraOnlineThresholdMs) => {
  if (row.type === 'electricity' && row.is_active !== false) {
    return true;
  }
  return isRecentSeen(row.lora_last_seen_at, thresholdMs);
};

/**
 * Actualiza lora_last_seen_at (y señal LoRa del par agua) para sensores electricity activos.
 */
async function syncElectricityOnlineHeartbeat() {
  const paired = await query(`
    UPDATE sensors e SET
      lora_last_seen_at = NOW(),
      lora_last_rssi = COALESCE(w.lora_last_rssi, e.lora_last_rssi),
      lora_last_snr = COALESCE(w.lora_last_snr, e.lora_last_snr),
      updated_at = CURRENT_TIMESTAMP
    FROM sensors w
    WHERE e.type = 'electricity'
      AND e.is_active = true
      AND e.dev_eui IS NOT NULL
      AND w.type = 'water_gray'
      AND w.is_active = true
      AND UPPER(TRIM(e.dev_eui)) = UPPER(TRIM(w.dev_eui))
    RETURNING e.id, e.name, e.lora_last_seen_at
  `);

  const solo = await query(`
    UPDATE sensors e SET
      lora_last_seen_at = NOW(),
      updated_at = CURRENT_TIMESTAMP
    WHERE e.type = 'electricity'
      AND e.is_active = true
      AND e.dev_eui IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM sensors w
        WHERE w.type = 'water_gray'
          AND w.is_active = true
          AND UPPER(TRIM(w.dev_eui)) = UPPER(TRIM(e.dev_eui))
      )
    RETURNING e.id, e.name, e.lora_last_seen_at
  `);

  return {
    paired: paired.rowCount,
    solo: solo.rowCount,
    updated: paired.rowCount + solo.rowCount,
  };
}

module.exports = {
  isRecentSeen,
  resolveSensorOnline,
  syncElectricityOnlineHeartbeat,
};
