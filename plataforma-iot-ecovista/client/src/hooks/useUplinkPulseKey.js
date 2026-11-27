import { useEffect, useRef, useState } from 'react';
import { useRealtime } from '../context/RealtimeContext';

/** Incrementa pulseKey en cada uplink LoRa — para `<UplinkPulse />`. */
export function useUplinkPulseKey() {
  const { lastLoraUplinkAt } = useRealtime();
  const [pulseKey, setPulseKey] = useState(0);
  const prev = useRef(lastLoraUplinkAt);

  useEffect(() => {
    if (lastLoraUplinkAt && lastLoraUplinkAt !== prev.current) {
      prev.current = lastLoraUplinkAt;
      setPulseKey((k) => k + 1);
    }
  }, [lastLoraUplinkAt]);

  return { pulseKey, lastLoraUplinkAt };
}
