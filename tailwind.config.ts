import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#faf3e7',
        'bg-card': '#fdf8f0',
        primary: {
          DEFAULT: '#1e4d2b',
          light: '#2d6a3f',
          muted: '#e8f0ea',
        },
        accent: '#b07d3a',
        ink: {
          DEFAULT: '#1a1a1a',
          secondary: '#3d3730',
        },
        border: '#e8dfcc',
        success: '#3a7d4a',
        warning: '#c08a2e',
        danger: '#b03a3a',
      },
      fontFamily: {
        sans: [
          'DM Sans',
          '-apple-system',
          'BlinkMacSystemFont',
          'PingFang SC',
          'Microsoft YaHei',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};

export default config;
