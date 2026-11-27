import React, { useCallback, useEffect, useState } from 'react';
import GridLayout from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { getDefaultLayout, saveDefaultLayout } from '@/services/personalization.api';

const LAYOUT_KEY = 'ecovista_dashboard_layout';

const defaultLayout = [
  { i: 'consumption', x: 0, y: 0, w: 2, h: 2 },
  { i: 'trends', x: 2, y: 0, w: 4, h: 3 },
  { i: 'savings', x: 0, y: 2, w: 2, h: 2 },
];

function loadLocalLayout() {
  try {
    const saved = localStorage.getItem(LAYOUT_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    // ignore
  }
  return defaultLayout;
}

export default function WidgetGrid({ children }) {
  const [layout, setLayout] = useState(loadLocalLayout);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    getDefaultLayout()
      .then((data) => {
        if (data?.layout) {
          setLayout(data.layout);
          localStorage.setItem(LAYOUT_KEY, JSON.stringify(data.layout));
        }
      })
      .catch(() => {});
  }, []);

  const onLayoutChange = useCallback((newLayout) => {
    setLayout(newLayout);
    try {
      localStorage.setItem(LAYOUT_KEY, JSON.stringify(newLayout));
    } catch (e) {
      // ignore
    }
    const token = localStorage.getItem('token');
    if (!token) return;
    saveDefaultLayout({ layout: newLayout }).catch(() => {});
  }, []);

  return (
    <GridLayout
      className="widget-grid bento-grid"
      layout={layout}
      cols={6}
      rowHeight={120}
      width={1200}
      onLayoutChange={onLayoutChange}
      draggableHandle=".widget-drag-handle"
      isDraggable
      isResizable
    >
      {children}
    </GridLayout>
  );
}
