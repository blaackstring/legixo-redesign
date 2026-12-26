/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['Source Serif 4', 'Georgia', 'Cambria', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        sidebar: 'var(--bg-sidebar)',
        surface: {
          DEFAULT: 'var(--bg-surface)',
          subtle: 'var(--bg-surface-subtle)',
          hover: 'var(--bg-surface-hover)',
          elevated: 'var(--bg-surface-elevated)',
        },
        border: {
          subtle: 'var(--border-subtle)',
          strong: 'var(--border-strong)',
        },
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          hover: 'var(--accent-hover)',
          soft: 'var(--accent-soft)',
          foreground: 'var(--accent-foreground)',
        },
        emerald: {
          status: 'var(--status-emerald)',
          soft: 'var(--status-emerald-soft)',
        },
        amber: {
          status: 'var(--status-amber)',
          soft: 'var(--status-amber-soft)',
        },
        rose: {
          status: 'var(--status-rose)',
          soft: 'var(--status-rose-soft)',
        },
        indigo: {
          status: 'var(--status-indigo)',
          soft: 'var(--status-indigo-soft)',
        },
      },
      borderColor: {
        DEFAULT: 'var(--border-subtle)',
        subtle: 'var(--border-subtle)',
        strong: 'var(--border-strong)',
      },
      borderRadius: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '10px',
        xl: '14px',
      },
      boxShadow: {
        subtle: 'var(--shadow-subtle)',
        popover: 'var(--shadow-popover)',
        drawer: 'var(--shadow-drawer)',
      },
      spacing: {
        sidebar: '248px',
        'sidebar-collapsed': '68px',
        topbar: '56px',
      },
      zIndex: {
        topbar: '30',
        sidebar: '40',
        popover: '50',
        drawer: '60',
        modal: '70',
        palette: '80',
        toast: '90',
      },
    },
  },
  plugins: [],
};
