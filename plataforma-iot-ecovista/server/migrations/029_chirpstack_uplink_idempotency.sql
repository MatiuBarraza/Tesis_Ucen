-- Idempotencia fuerte por deduplicationId (evita carreras entre lecturas duplicadas)

CREATE TABLE IF NOT EXISTS chirpstack_uplink_idempotency (
  deduplication_id VARCHAR(128) PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chirpstack_uplink_idem_created ON chirpstack_uplink_idempotency (created_at DESC);
