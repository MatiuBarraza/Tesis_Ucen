import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '@/config/api';

const RealtimeContext = createContext({
  connected: false,
  lastReading: null,
  lastAlert: null,
  lastLoraUplinkAt: null,
  subscribe: () => () => {},
});

export function RealtimeProvider({ children }) {
  const [connected, setConnected] = useState(false);
  const [lastReading, setLastReading] = useState(null);
  const [lastAlert, setLastAlert] = useState(null);
  const [lastLoraUplinkAt, setLastLoraUplinkAt] = useState(null);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return undefined;

    const s = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('reading:new', (payload) => setLastReading(payload));
    s.on('alert:new', (payload) => setLastAlert(payload));
    s.on('lora:uplink', (payload) => {
      const ts = payload?.receivedAt ?? payload?.received_at ?? new Date().toISOString();
      setLastLoraUplinkAt(ts);
    });

    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, []);

  const subscribe = useCallback(
    (event, handler) => {
      if (!socket) return () => {};
      socket.on(event, handler);
      return () => socket.off(event, handler);
    },
    [socket]
  );

  const value = useMemo(
    () => ({ connected, lastReading, lastAlert, lastLoraUplinkAt, subscribe, socket }),
    [connected, lastReading, lastAlert, lastLoraUplinkAt, subscribe, socket]
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  return useContext(RealtimeContext);
}
