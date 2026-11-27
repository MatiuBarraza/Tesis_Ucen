import { useEffect } from 'react';
import { getEnvNumber } from '../config/env';
import { useRealtime } from '../context/RealtimeContext';

/**
 * Refresco automático de vistas LoRa: socket lora:uplink + polling + pestaña visible.
 */
export function useLoraLiveRefresh(fetchFn, deps = []) {
  const { subscribe } = useRealtime();

  useEffect(() => {
    fetchFn(false);
    const pollMs = getEnvNumber('IOT_POLL_MS', 15000);
    const timer = setInterval(() => fetchFn(true), pollMs);

    const unsubUplink = subscribe('lora:uplink', () => fetchFn(true));
    const unsubReading = subscribe('reading:new', () => fetchFn(true));

    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchFn(true);
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(timer);
      unsubUplink();
      unsubReading();
      document.removeEventListener('visibilitychange', onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscribe, fetchFn, ...deps]);
}
