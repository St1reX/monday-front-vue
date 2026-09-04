import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'

import { setAppToastService } from '@/composables/useAppToast'
import { MondayPrimeVuePreset } from '@/theme/primevue.preset'

export function installPrimeVue(app: App): void {
  app.use(PrimeVue, {
    ripple: true,
    theme: {
      preset: MondayPrimeVuePreset,
      options: {
        darkModeSelector: '.app-dark',
      },
    },
    locale: {
      pending: 'Do zapisu',
      completed: 'Zapisano',
    },
    license:
      'eyJpZCI6ImYyYzA2NDQ0LWE3YWEtNGVlOS04NmMwLTNmODUzNGRkY2IyMSIsInByb2R1Y3QiOiJwcmltZXVpIiwidGllciI6ImNvbW11bml0eSIsInR5cGUiOiJkZXYiLCJpYXQiOjE3ODc2NDk2MDUsImV4cCI6MTgxOTE4NTYwNX0.hkBxyzzs0RbRENNiU_e1N8CPrZROliPzwYM5KZbdSg95qvXc6WAGn3ltgaJTuCBZwkCG69U89n6efrSbPcYaCg',
  })

  app.use(ConfirmationService)
  app.use(ToastService)
  setAppToastService(app.config.globalProperties.$toast)
}
