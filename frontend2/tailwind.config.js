/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#10b981', // green-500 (Nouveau vert pour l'accent)
          600: '#059669',     // green-600
        }
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(0, 0, 0, 0.08)' // Ombre plus légère et moderne
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'Noto Sans',
          'Apple Color Emoji',
          'Segoe UI Emoji',
          'Segoe UI Symbol'
        ]
      }
    }
  },
  plugins: [
      require('@tailwindcss/typography')
  ]
};