import type { App } from 'vue'
import PrimeVue from 'primevue/config'
import ConfirmationService from 'primevue/confirmationservice'
import ToastService from 'primevue/toastservice'

import { setAppToastService } from '@/composables/ui/feedback/useAppToast'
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
      emptyMessage: 'Brak dostępnych opcji',
      emptyFilterMessage: 'Brak wyników wyszukiwania',
      emptySearchMessage: 'Brak wyników wyszukiwania',
      searchMessage: 'Liczba dostępnych wyników: {0}',
      selectionMessage: 'Liczba wybranych elementów: {0}',
      emptySelectionMessage: 'Nie wybrano żadnego elementu',
    },
    license: import.meta.env.VITE_PRIMEVUE_LICENSE_KEY ?? '',
  })

  app.use(ConfirmationService)
  app.use(ToastService)
  setAppToastService(app.config.globalProperties.$toast)
}
