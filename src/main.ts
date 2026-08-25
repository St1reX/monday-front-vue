import { createApp } from 'vue'

import App from './App.vue'
import { installAppPlugins } from './app/plugins'
import './assets/styles/main.css'

const app = createApp(App)

installAppPlugins(app)

app.mount('#app')
