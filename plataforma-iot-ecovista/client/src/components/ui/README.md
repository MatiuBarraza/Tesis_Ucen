# EcoVista · Primitivos UI v2.0

Sistema visual: [.interface-design/system.md](../../../.interface-design/system.md)

Tokens: [styles/ecovista-theme.css](../../styles/ecovista-theme.css)

Iconos por módulo: [config/iconRegistry.js](../../config/iconRegistry.js)

Estilos compartidos: [ui-v2.css](./ui-v2.css) (prefijo `ev-`)

Iconos: [lucide-react](https://lucide.dev/icons/) vía [`Icon.js`](./Icon.js).

## Importar

```jsx
import { Button, Card, KPI, KPIGrid, EmptyState, Table, StatusIcon } from '../components/ui';
import { getNavItemIcon } from '../config/iconRegistry';
import { Zap, LayoutDashboard } from 'lucide-react';
```

## Catálogo

### Action
- **Button** — `variant`: `primary | secondary | outline | ghost | danger | link` · `size`: `sm | md | lg` · `loading`, `iconOnly`, `leftIcon`, `rightIcon`, `fullWidth`

### Container
- **Card** — `variant`: `default | interactive | flat` · `padding`: `none | compact | default | spacious`
- **CardHeader / CardTitle / CardSubtitle / CardFooter** — slots de Card
- **KPIGrid** — grid responsivo 1→2→4 cols · `focalFirst`, `gap`, `columns`

### Forms
- **Input** — `label`, `helperText`, `error`, `prefix`, `suffix`, `required`
- **Textarea** — misma API que Input
- **Select** — `options: [{value, label, disabled?}]` o children `<option>`

### Identity
- **Badge** — `variant`: `neutral | brand | success | warning | danger | info` · `dot`, `mono`
- **Pill / PillGroup** — toggle/filtro segmentado
- **Avatar** — `src`, `name` · `size`: `xs…2xl` · `status`: `online | away | offline | dnd`
- **StatusIcon** — icono semántico por estado (`success`, `warning`, `offline`, `syncing`, …)

### States
- **EmptyState** / **ErrorState** / **Skeleton** / **Loader**
- **Progress** — `linear | circular` · variantes semánticas · `showValue`

### Overlay
- **Tooltip** / **Dropdown** / **Modal** / **Drawer**

### Navigation
- **Tabs** / **Breadcrumb** / **DateRangePicker**

### Data
- **KPI** — `icon`, `trend`, `sparkline`, `resource`, `variant`: `default | focal | empty`
- **Table** — sortable, paginated, toolbar
- **Timeline** — feed vertical de actividad con iconos por severidad

### IoT signature
- **PageShell** / **MetricValue** / **UplinkAgeChip** / **UplinkPulse** / **InstrumentRegleta**

## Tokens core

| Categoría | Variables clave |
|-----------|-----------------|
| Brand | `--brand-500` … `--brand-950` |
| Superficie | `--surface-page`, `--surface-card`, `--surface-raised` |
| Texto | `--text-primary`, `--text-secondary`, `--text-tertiary` |
| Señales | `--signal-ok`, `--signal-warn`, `--signal-critical`, `--signal-info` |
| Recursos | `--resource-electric`, `--resource-water`, `--resource-co2`, `--resource-iot` |
| Charts | `--chart-electricity`, `--chart-water`, … (ver `getChartColors()`) |
| Tipografía | `--text-xs` … `--text-display`, `--font-sans`, `--font-mono` |
| Grid | `--grid-gap-md`, `--page-max-width` |
| Motion | `--duration-fast/base/slow`, `--ease-out` |

## Reglas de uso

1. **Números** — `formatNumber()` / `formatValueUnit()` de `utils/format.js`.
2. **Iconos** — Lucide vía `Icon` o import directo; nav keys en `iconRegistry.js`.
3. **Charts** — `getChartColors()` desde `chartTheme.js`; no hex sueltos.
4. **Empty states** — `<EmptyState>` con acción.
5. **Focus** — ring global `--shadow-focus-brand`; no sobrescribir.
6. **Motion** — respetar `prefers-reduced-motion`.

## Fase 2 completada

- `system.md` restaurado
- Tokens charts, tipografía y grid en theme
- `Progress`, `Timeline`, `KPIGrid`, `StatusIcon`
- `iconRegistry.js` + ampliación `Icon.js`

## Pendiente (Fase 3–4)

- Migrar Sidebar/Topbar a Lucide + nuevo shell visual
- Panel ejecutivo con `KPIGrid` + `<KPI>` premium
- Refactor visual Toast / ConfirmDialog
- Migrar vistas legacy en `Dashboard.js`
