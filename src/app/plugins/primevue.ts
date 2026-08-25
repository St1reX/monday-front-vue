import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import ToastService from 'primevue/toastservice'
import Aura from '@primeuix/themes/aura'

import { setAppToastService } from '@/composables/useAppToast'

export function installPrimeVue(app: App): void {
  app.use(PrimeVue, {
    ripple: true,
    theme: {
      preset: Aura,
      options: {
        darkModeSelector: '.app-dark',
      },
    },
  })

  app.use(ToastService)
  setAppToastService(app.config.globalProperties.$toast)
}
