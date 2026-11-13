/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#F8FAFC',
          subtle: '#F1F5F9',
          muted: '#E2E8F0',
        },
        surface: {
          DEFAULT: '#FFFFFF',
          glass: 'rgba(255, 255, 255, 0.82)',
          raised: '#FFFFFF',
        },
        slate: {
          950: '#0F172A',
          900: '#0F172A',
          800: '#1E293B',
          700: '#334155',
          600: '#475569',
          500: '#64748B',
          400: '#94A3B8',
          200: '#E2E8F0',
          100: '#F1F5F9',
        },
        near: {
          DEFAULT: '#00EC97',
          deep: '#00B371',
          light: '#E6FAF2',
          glow: 'rgba(0, 236, 151, 0.25)',
        },
        primary: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          subtle: '#EFF6FF',
          border: '#BFDBFE',
        },
        accent: {
          indigo: '#4F46E5',
          cyan: '#06B6D4',
          amber: '#D97706',
          rose: '#E11D48',
        },
        paper: {
          DEFAULT: '#F8FAFC',
          surface: '#FFFFFF',
          card: '#FFFFFF',
        },
        ink: {
          DEFAULT: '#0F172A',
          muted: '#475569',
        },
        parchment: {
          border: '#E2E8F0',
          subtle: '#F1F5F9',
        },
        marigold: {
          DEFAULT: '#00EC97',
          light: '#E6FAF2',
        },
        forest: {
          DEFAULT: '#059669',
          light: '#ECFDF5',
        },
        vermilion: {
          DEFAULT: '#E11D48',
          light: '#FFF1F2',
        },
      },
      fontFamily: {
        display: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-dm-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
        serif: ['var(--font-serif)', 'Instrument Serif', 'Georgia', 'serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(15, 23, 42, 0.06), 0 1px 3px 0 rgba(15, 23, 42, 0.04)',
        'glass-hover': '0 16px 40px -8px rgba(15, 23, 42, 0.1), 0 0 0 1px rgba(0, 236, 151, 0.3)',
        'subtle': '0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.03)',
        'elevation': '0 10px 30px -5px rgba(15, 23, 42, 0.07), 0 4px 10px -2px rgba(15, 23, 42, 0.03)',
        'glow-near': '0 0 24px -2px rgba(0, 236, 151, 0.45)',
        'glow-primary': '0 0 24px -2px rgba(37, 99, 235, 0.3)',
      },
      borderRadius: {
        'card': '12px',
        'xl': '12px',
        '2xl': '14px',
      }
    },
  },
  plugins: [],
}
