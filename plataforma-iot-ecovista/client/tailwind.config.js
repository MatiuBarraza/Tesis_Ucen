/**
 * EcoVista · Tailwind config v2.0
 * Tokens espejados desde `client/src/styles/ecovista-theme.css`
 * Single source of truth: `.interface-design/system.md` v2.0
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: ['selector', '.dark-mode'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#F1F8E5',
          100: '#DDF0BD',
          200: '#C6E68F',
          300: '#ADDB5E',
          400: '#99D047',
          500: '#7BC043',
          600: '#61A032',
          700: '#4E8128',
          800: '#3F6722',
          900: '#34521F',
          950: '#1B2D0F',
          DEFAULT: '#7BC043',
        },
        slate: {
          50:  '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
          950: '#020617',
        },
        danger:  { 500: '#EF4444', 600: '#DC2626' },
        warning: { 500: '#F59E0B', 600: '#D97706' },
        success: { 500: '#22C55E', 600: '#16A34A' },
        info:    { 500: '#3B82F6', 600: '#2563EB' },

        // Aliases semánticos (CSS variables)
        surface: {
          page:    'var(--surface-page)',
          card:    'var(--surface-card)',
          raised:  'var(--surface-raised)',
          sunken:  'var(--surface-sunken)',
        },
        ink: {
          primary:   'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary:  'var(--text-tertiary)',
        },

        // Backward-compat aliases (NO usar en código nuevo)
        primary: '#7BC043',
        primaryDark: '#61A032',
        accent: '#3B82F6',
        accentDark: '#2563EB',
        accentBlue: '#3B82F6',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['IBM Plex Mono', 'JetBrains Mono', 'Courier New', 'monospace'],
      },
      fontSize: {
        eyebrow: ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.08em', fontWeight: '500' }],
        caption: ['0.75rem',   { lineHeight: '1.45' }],
        metric:  ['2rem',      { lineHeight: '1.1', letterSpacing: '-0.01em', fontWeight: '600' }],
        'metric-sm': ['1.5rem', { lineHeight: '1.15', fontWeight: '600' }],
      },
      spacing: {
        4.5: '1.125rem',
        18: '4.5rem',
        sidebar:  '260px',
        'sidebar-collapsed': '64px',
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        xs:    '0 1px 2px 0 rgba(15, 23, 42, 0.05)',
        sm:    '0 1px 3px 0 rgba(15, 23, 42, 0.08), 0 1px 2px -1px rgba(15, 23, 42, 0.04)',
        md:    '0 4px 6px -1px rgba(15, 23, 42, 0.08), 0 2px 4px -2px rgba(15, 23, 42, 0.04)',
        lg:    '0 10px 15px -3px rgba(15, 23, 42, 0.10), 0 4px 6px -4px rgba(15, 23, 42, 0.05)',
        xl:    '0 20px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.06)',
        'focus-brand': '0 0 0 3px rgba(123, 192, 67, 0.30)',
      },
      backdropBlur: {
        glass: '12px',
      },
      transitionTimingFunction: {
        'eco-out':    'cubic-bezier(0.16, 1, 0.3, 1)',
        'eco-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
        'eco-spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      transitionDuration: {
        fast: '120ms',
        base: '160ms',
        slow: '200ms',
      },
    },
  },
  plugins: [],
};
