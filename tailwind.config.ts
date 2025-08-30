import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Storybook-inspired warm palette
        honey: {
          50: '#fffbf2',
          100: '#fef3d9',
          200: '#fce4a8',
          300: '#f9ce6d',
          400: '#f5b141',
          500: '#f39c12',
          600: '#e67e22',
          700: '#d35400',
          800: '#b8651b',
          900: '#935316',
        },
        forest: {
          50: '#f0f9f0',
          100: '#dcf2dc',
          200: '#bce5bc',
          300: '#8dd18d',
          400: '#5cb85c',
          500: '#449d44',
          600: '#357a35',
          700: '#2d5f2d',
          800: '#274e27',
          900: '#1f3f1f',
        },
        cream: {
          50: '#fffef7',
          100: '#fefbef',
          200: '#fcf5d6',
          300: '#f9ecb3',
          400: '#f5de85',
          500: '#f0ca4c',
          600: '#e5b429',
          700: '#c09724',
          800: '#9a7724',
          900: '#7d6023',
        },
        brick: {
          50: '#fdf4f1',
          100: '#fbe7e1',
          200: '#f7d4c8',
          300: '#f1b8a3',
          400: '#e89473',
          500: '#df7649',
          600: '#cc5a2e',
          700: '#aa4724',
          800: '#8d3c21',
          900: '#743520',
        }
      },
      fontFamily: {
        'storybook': ['Georgia', 'Times New Roman', 'serif'],
        'handwritten': ['Comic Sans MS', 'cursive'],
      },
      backgroundImage: {
        'paper-texture': "url('data:image/svg+xml,%3Csvg width=\"60\" height=\"60\" viewBox=\"0 0 60 60\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"none\" fill-rule=\"evenodd\"%3E%3Cg fill=\"%23f5f5dc\" fill-opacity=\"0.1\"%3E%3Ccircle cx=\"30\" cy=\"30\" r=\"4\"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')",
      },
      animation: {
        'gentle-bounce': 'gentleBounce 3s ease-in-out infinite',
        'soft-pulse': 'softPulse 2s ease-in-out infinite',
        'wiggle': 'wiggle 1s ease-in-out infinite',
      },
      keyframes: {
        gentleBounce: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        softPulse: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.9)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      borderRadius: {
        'organic': '42% 58% 70% 30% / 45% 45% 55% 55%',
      },
      boxShadow: {
        'storybook': '0 4px 14px 0 rgba(0, 0, 0, 0.1), 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
        'inner-soft': 'inset 0 2px 4px rgba(0, 0, 0, 0.1)',
      }
    },
  },
  plugins: [],
}
export default config