import { createApp } from 'vue'

import App from './App.vue'
import { installAppPlugins } from './app/plugins'
import { initAppColorScheme } from './composables/ui/useAppColorScheme'
import './assets/styles/main.css'

initAppColorScheme()

const app = createApp(App)

installAppPlugins(app)

app.mount('#app')
