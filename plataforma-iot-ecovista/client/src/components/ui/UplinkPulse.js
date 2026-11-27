import React, { useEffect, useMemo, useRef, useState } from 'react';

function formatMetaLine(meta) {
  if (!meta) return null;
  const parts = [];
  if (meta.gateway) parts.push(meta.gateway);
  if (meta.fcnt != null) parts.push(`fcnt ${meta.fcnt}`);
  if (meta.rssi != null) parts.push(`RSSI ${meta.rssi} dBm`);
  if (meta.snr != null) parts.push(`SNR ${meta.snr} dB`);
  if (meta.ageSeconds != null) parts.push(`age ${meta.ageSeconds} s`);
  return parts.length ? parts.join(' · ') : null;
}

/**
 * Signature EcoVista: capilar ámbar en borde inferior al recibir uplink.
 * @param {number} pulseKey — incrementar en cada uplink para disparar animación
 * @param {'normal'|'critical'} severity
 */
export default function UplinkPulse({
  children,
  pulseKey = 0,
  severity = 'normal',
  meta,
  className = '',
  showTooltipOnHover = true,
  reducedMotion: reducedMotionProp,
  ...props
}) {
  const [animating, setAnimating] = useState(false);
  const [hover, setHover] = useState(false);
  const prevKey = useRef(pulseKey);
  const reducedMotion = reducedMotionProp ?? (
    typeof window !== 'undefined'
    && window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    if (pulseKey === prevKey.current) return undefined;
    prevKey.current = pulseKey;
    setAnimating(true);
    const t = setTimeout(() => setAnimating(false), 800);
    return () => clearTimeout(t);
  }, [pulseKey]);

  const metaLine = useMemo(() => formatMetaLine(meta), [meta]);
  const trailClass = [
    'eco-uplink-pulse-trail',
    animating ? 'is-active' : '',
    severity === 'critical' ? 'eco-uplink-pulse-trail--critical' : '',
  ].filter(Boolean).join(' ');

  const rootClass = [
    'eco-uplink-pulse',
    reducedMotion ? 'eco-uplink-pulse--reduced-motion' : '',
    animating && reducedMotion ? 'is-pulsing' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      className={rootClass}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      {...props}
    >
      {children}
      <span className={trailClass} aria-hidden="true" key={pulseKey} />
      {showTooltipOnHover && hover && metaLine ? (
        <span className="eco-uplink-pulse-tooltip">{metaLine}</span>
      ) : null}
    </div>
  );
}
