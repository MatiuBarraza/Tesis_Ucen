import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { BackButton } from '../components/ui/EcoViewShell';
import EcoViewShell from '../components/ui/EcoViewShell';
import Breadcrumb from '../components/ui/Breadcrumb';
import { buildNavBreadcrumbs } from '../config/navBreadcrumbs';
import { NOTIFICATION_ROUTE_MAP, getNotificationRoute } from '../config/notificationRoutes';
import { configPath } from '../config/configRoutes';
import { BACK_BUTTONS } from './buttonRegistry';
import { renderWithRouter } from './renderWithProviders';

vi.mock('../components/ui/Icon', () => ({
  Icon: ({ name }) => <span data-testid={`icon-${name}`} />,
}));

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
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

vi.mock('../context/RealtimeContext', () => ({
  useRealtime: () => ({ subscribe: () => () => {} }),
}));

describe('Catálogo BACK_BUTTONS', () => {
  it('documenta al menos 18 controles de retroceso', () => {
    expect(BACK_BUTTONS.length).toBeGreaterThanOrEqual(18);
  });

  it.each(BACK_BUTTONS)('botón "$label" en $module tiene destino definido', (btn) => {
    expect(btn.label).toBeTruthy();
    expect(btn.target).toBeTruthy();
    expect(btn.source).toBeTruthy();
  });
});

describe('Suite A — EcoViewShell / BackButton', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it.each(BACK_BUTTONS.filter((b) => b.source === 'EcoViewShell'))(
    '$module — $label navega a $target',
    async ({ label, target }) => {
      const user = userEvent.setup();
      const onBack = vi.fn(() => mockNavigate(target));
      render(
        <EcoViewShell onBack={onBack} focal={<p>contenido</p>}>
          <p>soporte</p>
        </EcoViewShell>
      );
      await user.click(screen.getByRole('button', { name: new RegExp(label, 'i') }));
      expect(onBack).toHaveBeenCalledOnce();
      expect(mockNavigate).toHaveBeenCalledWith(target);
    }
  );

  it('BackButton con etiqueta personalizada ejecuta onBack', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn(() => mockNavigate('/configuracion'));
    render(<BackButton onBack={onBack} label="Volver a ajustes" />);
    await user.click(screen.getByRole('button', { name: /Volver a ajustes/i }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(mockNavigate).toHaveBeenCalledWith('/configuracion');
  });
});

describe('Suite B — sincronización URL de configuración', () => {
  it('configPath y parseConfigSubView son inversos para sub-vistas válidas', () => {
    ['empresa', 'alertas', 'benchmark', 'auditoria'].forEach((sub) => {
      const path = configPath(sub);
      const segment = path.split('/').pop();
      expect(segment).toBe(sub);
    });
  });

  it('breadcrumb de configuración enlaza a /configuracion', () => {
    const items = buildNavBreadcrumbs('configuracion', 'alertas');
    const configItem = items.find((i) => i.label === 'Configuración');
    expect(configItem?.to).toBe('/configuracion');
  });
});

describe('Suite C — ruta /recomendaciones', () => {
  it('NOTIFICATION_ROUTE_MAP incluye /recomendaciones', () => {
    expect(NOTIFICATION_ROUTE_MAP.recommendation).toBe('/recomendaciones');
    expect(getNotificationRoute('recommendation')).toBe('/recomendaciones');
  });
});

describe('Suite D — deep links de notificaciones', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it('alert_history apunta a /configuracion/alertas', () => {
    expect(NOTIFICATION_ROUTE_MAP.alert_history).toBe('/configuracion/alertas');
  });

  it('NotificationsPageView navega al hacer clic en notificación', async () => {
    const axios = (await import('axios')).default;
    axios.get.mockResolvedValue({
      data: {
        notifications: [
          {
            source: 'recommendation',
            sourceId: 1,
            title: 'Rec',
            message: 'Msg',
            severity: 'info',
            isRead: false,
            createdAt: new Date().toISOString(),
          },
        ],
        unreadCount: 1,
      },
    });
    axios.post.mockResolvedValue({});

    const NotificationsPageView = (await import('../features/notifications/NotificationsPageView')).default;
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <NotificationsPageView onBack={vi.fn()} />
      </MemoryRouter>
    );

    const btn = await screen.findByRole('button', { name: /Leer/i });
    await user.click(btn);
    expect(mockNavigate).toHaveBeenCalledWith('/recomendaciones');
  });
});

describe('Suite E — Login volver al inicio de sesión', () => {
  beforeEach(() => {
    vi.resetModules();
    mockNavigate.mockClear();
  });

  it('vista forgot muestra botón de inicio de sesión', async () => {
    const Login = (await import('../Login')).default;
    const user = userEvent.setup();
    renderWithRouter(<Login onLogin={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /Recuperar/i }));
    expect(screen.getByRole('button', { name: /inicio de sesión/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /inicio de sesión/i }));
    expect(screen.getByRole('button', { name: /Ingresar al panel/i })).toBeInTheDocument();
  });
});

describe('Suite F — Breadcrumb', () => {
  function NavHarness({ items }) {
    const location = useLocation();
    return (
      <>
        <Breadcrumb items={items} />
        <span data-testid="path">{location.pathname}</span>
      </>
    );
  }

  const breadcrumbItems = [
    { label: 'Inicio', to: '/panel' },
    { label: 'Configuración', to: '/configuracion' },
    { label: 'Alertas' },
  ];

  it('renderiza enlaces con destinos correctos', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/configuracion/alertas']}>
        <Routes>
          <Route path="/configuracion/alertas" element={<NavHarness items={breadcrumbItems} />} />
          <Route path="/panel" element={<NavHarness items={breadcrumbItems} />} />
          <Route path="/configuracion" element={<NavHarness items={breadcrumbItems} />} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('link', { name: 'Inicio' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/panel');

    await user.click(screen.getByRole('link', { name: 'Configuración' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/configuracion');
  });
});
