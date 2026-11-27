import React, { createContext, useContext, useId, useState } from 'react';

const TabsCtx = createContext(null);

/**
 * Tabs — navegación entre paneles.
 *
 * Uso:
 *   <Tabs defaultValue="general">
 *     <Tabs.List>
 *       <Tabs.Trigger value="general">General</Tabs.Trigger>
 *       <Tabs.Trigger value="alertas">Alertas</Tabs.Trigger>
 *     </Tabs.List>
 *     <Tabs.Content value="general">...</Tabs.Content>
 *     <Tabs.Content value="alertas">...</Tabs.Content>
 *   </Tabs>
 */
export default function Tabs({
  defaultValue,
  value: controlled,
  onValueChange,
  orientation = 'horizontal',
  className = '',
  children,
}) {
  const [internal, setInternal] = useState(defaultValue);
  const value = controlled !== undefined ? controlled : internal;
  const setValue = (v) => {
    if (controlled === undefined) setInternal(v);
    onValueChange?.(v);
  };
  const baseId = useId();

  return (
    <TabsCtx.Provider value={{ value, setValue, baseId, orientation }}>
      <div className={`ev-tabs ${orientation === 'vertical' ? 'ev-tabs--vertical' : ''} ${className}`}>
        {children}
      </div>
    </TabsCtx.Provider>
  );
}

function List({ children, className = '' }) {
  const { orientation } = useContext(TabsCtx);
  return (
    <div className={`ev-tab-list ${className}`} role="tablist" aria-orientation={orientation}>
      {children}
    </div>
  );
}

function Trigger({ value, children, disabled = false, ...rest }) {
  const ctx = useContext(TabsCtx);
  const selected = ctx.value === value;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls={`${ctx.baseId}-panel-${value}`}
      id={`${ctx.baseId}-tab-${value}`}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      onClick={() => ctx.setValue(value)}
      className="ev-tab"
      {...rest}
    >
      {children}
    </button>
  );
}

function Content({ value, children, className = '' }) {
  const ctx = useContext(TabsCtx);
  if (ctx.value !== value) return null;
  return (
    <div
      role="tabpanel"
      id={`${ctx.baseId}-panel-${value}`}
      aria-labelledby={`${ctx.baseId}-tab-${value}`}
      className={`ev-tab-panel ${className}`}
      tabIndex={0}
    >
      {children}
    </div>
  );
}

Tabs.List = List;
Tabs.Trigger = Trigger;
Tabs.Content = Content;
