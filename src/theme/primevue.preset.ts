import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

export const MondayPrimeVuePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#eef1ff',
      100: '#dfe5ff',
      200: '#c6d0ff',
      300: '#a4b1fb',
      400: '#7f88ef',
      500: '#5860d7',
      600: '#3b43b1',
      700: '#283188',
      800: '#1d276f',
      900: '#121f68',
      950: '#09103a',
    },
    colorScheme: {
      light: {
        primary: {
          color: '#121f68',
          contrastColor: '#ffffff',
          hoverColor: '#1d276f',
          activeColor: '#09103a',
        },
        highlight: {
          background: '#eef1ff',
          focusBackground: '#dfe5ff',
          color: '#121f68',
          focusColor: '#09103a',
        },
      },
    },
  },
})
