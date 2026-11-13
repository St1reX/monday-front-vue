import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

export const MondayPrimeVuePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: 'var(--color-primary-50)',
      100: 'var(--color-primary-100)',
      200: 'var(--color-primary-200)',
      300: 'var(--color-primary-300)',
      400: 'var(--color-primary-400)',
      500: 'var(--color-primary-500)',
      600: 'var(--color-primary-600)',
      700: 'var(--color-primary-700)',
      800: 'var(--color-primary-800)',
      900: 'var(--color-primary-900)',
      950: 'var(--color-primary-950)',
    },
    colorScheme: {
      light: {
        primary: {
          color: '{primary.900}',
          contrastColor: 'var(--color-white)',
          hoverColor: '{primary.800}',
          activeColor: '{primary.950}',
        },
        highlight: {
          background: '{primary.50}',
          focusBackground: '{primary.100}',
          color: '{primary.900}',
          focusColor: '{primary.950}',
        },
      },
      dark: {
        primary: {
          color: 'var(--app-primary)',
          contrastColor: 'var(--app-on-primary)',
          hoverColor: 'var(--app-primary-hover)',
          activeColor: '{primary.100}',
        },
        highlight: {
          background: 'var(--app-primary-bg)',
          focusBackground: 'var(--app-surface-tinted)',
          color: 'var(--app-primary)',
          focusColor: 'var(--app-primary-hover)',
        },
      },
    },
  },
})
