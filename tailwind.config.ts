import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        moss: '#2D6A4F',
        leaf: '#40916C',
        sage: '#95D5B2',
        mist: '#E9F5EC',
        earth: '#7F5539'
      },
      boxShadow: {
        soft: '0 8px 30px rgba(45, 106, 79, 0.08)'
      }
    }
  },
  plugins: []
};

export default config;
