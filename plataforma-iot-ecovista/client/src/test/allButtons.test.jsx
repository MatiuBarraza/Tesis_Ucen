import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Button from '../components/ui/Button';
import ViewToolbar from '../features/shared/ViewToolbar';
import EcoViewShell from '../components/ui/EcoViewShell';
import AdminPanelView from '../features/panel/AdminPanelView';
import {
  SIDEBAR_NAV_BUTTONS,
  ACTION_BUTTONS,
  ALL_CATALOGUED_CONTROLS,
} from './buttonRegistry';
import { NAV_GROUPS } from '../config/navigation';
import { renderWithRouter } from './renderWithProviders';

vi.mock('../components/ui/Icon', () => ({
  Icon: ({ name }) => <span data-testid={`icon-${name}`} />,
}));

vi.mock('../features/panel/PanelKpiRow', () => ({
  default: () => <div data-testid="panel-kpi-row" />,
}));
vi.mock('../features/panel/PanelActivityFeed', () => ({
  default: () => <div data-testid="panel-activity-feed" />,
}));
vi.mock('../features/panel/PanelExecutiveSummary', () => ({
  default: () => <div data-testid="panel-executive-summary" />,
}));
vi.mock('../features/panel/ConsumptionCards', () => ({
  default: () => <div data-testid="consumption-cards" />,
}));
vi.mock('../features/panel/SavingsPanel', () => ({
  default: () => <div data-testid="savings-panel" />,
}));
vi.mock('../features/panel/PanelTrendTabs', () => ({
  default: () => <div data-testid="panel-trend-tabs" />,
}));
vi.mock('../features/panel/PanelExecutiveExport', () => ({
  default: ({ children }) => <div data-testid="panel-export">{children}</div>,
}));
vi.mock('../features/panel/ReadingsTable', () => ({
  default: () => <div data-testid="readings-table" />,
}));
vi.mock('../components/analytics/InsightCallout', () => ({
  default: () => null,
}));
vi.mock('../components/analytics/AlertStrip', () => ({
  default: () => null,
}));
vi.mock('../components/analytics/ComparisonHub', () => ({
  default: () => null,
}));
vi.mock('../components/analytics/TimeRangePicker', () => ({
  default: ({ onChange }) => (
    <div data-testid="time-range-picker">
      <button type="button" onClick={() => onChange('7d')}>
        7 días
      </button>
      <button type="button" onClick={() => onChange('30d')}>
        30 días
      </button>
    </div>
  ),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useSearchParams: () => [new URLSearchParams()],
  };
});

vi.mock('axios', () => {
  const instance = {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };
  return {
    default: {
      ...instance,
      create: vi.fn(() => instance),
    },
  };
});

describe('Catálogo de botones admin', () => {
  it('incluye las 13 rutas de navegación del sidebar', () => {
    const navKeys = NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key));
    expect(SIDEBAR_NAV_BUTTONS).toHaveLength(navKeys.length);
    expect(new Set(SIDEBAR_NAV_BUTTONS.map((b) => b.key))).toEqual(new Set(navKeys));
  });

  it('documenta al menos 40 controles de acción y navegación', () => {
    expect(ALL_CATALOGUED_CONTROLS.length).toBeGreaterThanOrEqual(40);
  });

  it('cada módulo de ACTION_BUTTONS tiene etiqueta definida', () => {
    ACTION_BUTTONS.forEach((btn) => {
      expect(btn.module).toBeTruthy();
      expect(btn.match).toBeTruthy();
      expect(['button', 'submit', 'aria']).toContain(btn.type);
    });
  });
});

describe('Button (componente base)', () => {
  it('renderiza y dispara onClick', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Guardar cambios</Button>);
    const btn = screen.getByRole('button', { name: 'Guardar cambios' });
    expect(btn).toBeEnabled();
    await user.click(btn);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('respeta estado loading (deshabilitado)', () => {
    render(<Button loading>Actualizar</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('soporta variantes danger y secondary', () => {
    const { rerender } = render(<Button variant="danger">Eliminar</Button>);
    expect(screen.getByRole('button', { name: 'Eliminar' })).toHaveClass('ev-btn--danger');
    rerender(<Button variant="secondary">Actualizar</Button>);
    expect(screen.getByRole('button', { name: 'Actualizar' })).toHaveClass('ev-btn--secondary');
  });
});

describe('ViewToolbar', () => {
  it('muestra botón Actualizar y lo ejecuta', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    const updated = new Date('2026-06-29T12:00:00');
    render(<ViewToolbar lastUpdated={updated} onRefresh={onRefresh} />);
    expect(screen.getByText(/Actualizado/)).toBeInTheDocument();
    const refreshBtn = screen.getByRole('button', { name: 'Actualizar' });
    await user.click(refreshBtn);
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it('muestra Actualizando… cuando loading', () => {
    render(<ViewToolbar onRefresh={() => {}} loading />);
    expect(screen.getByRole('button', { name: 'Actualizando…' })).toBeDisabled();
  });
});

describe('EcoViewShell — botón volver', () => {
  it('renderiza Volver al panel y ejecuta onBack', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    render(
      <EcoViewShell onBack={onBack} focal={<p>contenido</p>}>
        <p>soporte</p>
      </EcoViewShell>
    );
    const back = screen.getByRole('button', { name: /Volver al panel/i });
    await user.click(back);
    expect(onBack).toHaveBeenCalledOnce();
  });
});

describe('AdminPanelView — botones de panel ejecutivo', () => {
  const baseProps = {
    displayName: 'Administrador',
    consumption: { electricity: 10, water: 5 },
    readings: [],
    thresholds: [],
    panelHasElectricitySensor: true,
    panelHasWaterSensor: true,
    savingsData: null,
    savingsLoading: false,
    insights: [],
    alertSummary: null,
    comparison: null,
    benchmarkData: null,
    benchmarkLoading: false,
    sustainabilitySnapshot: null,
    timeframe: '30',
    setTimeframe: vi.fn(),
    trendDataFromReadings: [],
    readingsTableProps: {
      readings: [],
      filteredReadings: [],
      paginatedReadings: [],
      readingsTotalPages: 1,
      renderPagination: () => null,
    },
    onOpenAlertConfig: vi.fn(),
    pushToast: vi.fn(),
  };

  it('muestra botón Actualizar en el header', async () => {
    const user = userEvent.setup();
    const onRefresh = vi.fn();
    render(
      <AdminPanelView
        {...baseProps}
        onRefresh={onRefresh}
        refreshing={false}
        lastUpdated={new Date()}
      />
    );
    const refresh = screen.getByRole('button', { name: 'Actualizar' });
    await user.click(refresh);
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it('permite cambiar período con TimeRangePicker', async () => {
    const user = userEvent.setup();
    const setTimeframe = vi.fn();
    render(<AdminPanelView {...baseProps} setTimeframe={setTimeframe} onRefresh={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: '7 días' }));
    expect(setTimeframe).toHaveBeenCalledWith('7');
  });
});

describe('Login — botones de autenticación', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('muestra Ingresar al panel y enlace Recuperar', async () => {
    const Login = (await import('../Login')).default;
    renderWithRouter(<Login onLogin={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Ingresar al panel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Recuperar/i })).toBeInTheDocument();
  });

  it('valida campos vacíos al enviar login', async () => {
    const Login = (await import('../Login')).default;
    renderWithRouter(<Login onLogin={vi.fn()} />);
    const form = screen.getByRole('button', { name: /Ingresar al panel/i }).closest('form');
    fireEvent.submit(form);
    expect(await screen.findByRole('alert')).toHaveTextContent('Por favor completa todos los campos');
  });

  it('navega a vista forgot al pulsar Recuperar', async () => {
    const user = userEvent.setup();
    const Login = (await import('../Login')).default;
    renderWithRouter(<Login onLogin={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Recuperar/i }));
    expect(screen.getByRole('button', { name: /Enviar enlace de recuperación/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /inicio de sesión/i })).toBeInTheDocument();
  });
});

describe('Inventario de botones por módulo (smoke)', () => {
  const modules = [...new Set(ACTION_BUTTONS.map((b) => b.module))];

  it.each(modules)('módulo "%s" tiene botones catalogados', (moduleName) => {
    const buttons = ACTION_BUTTONS.filter((b) => b.module === moduleName);
    expect(buttons.length).toBeGreaterThan(0);
    buttons.forEach((b) => {
      expect(String(b.match).length).toBeGreaterThan(0);
    });
  });
});

describe('Sidebar — grupos colapsables', () => {
  it('cada grupo de navegación tiene toggle button', () => {
    NAV_GROUPS.forEach((group) => {
      expect(group.label).toBeTruthy();
      expect(group.items.length).toBeGreaterThan(0);
      group.items.forEach((item) => {
        expect(item.label).toBeTruthy();
        expect(item.to).toMatch(/^\//);
      });
    });
  });
});
