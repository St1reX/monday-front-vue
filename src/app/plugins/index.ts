import type { App } from 'vue'
import { createPinia } from 'pinia'

import router from '@/router'
import { installPrimeVue } from './primevue'
import { installSockets } from './sockets'

export function installAppPlugins(app: App): void {
  app.use(createPinia())
  app.use(router)

  installPrimeVue(app)
  installSockets(app)
}
