import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

export default defineConfig({
  optimizeDeps: { exclude: ['@toast-ui/calendar'] },
  plugins: [
    vue(),
    vueDevTools(),
    {
      name: 'calendar-dompurify',
      enforce: 'pre',
      transform(code, id) {
        if (!id.split('?')[0]?.endsWith('/@toast-ui/calendar/dist/toastui-calendar.mjs')) return

        // Calendar 2.1.3 embeds DOMPurify 2.3.8. Keep its hooks isolated from announcements.
        const start = code.indexOf('var purify = { exports: {} };')
        const end = code.indexOf('const TEMP_TARGET_ATTRIBUTE', start)
        if (start < 0 || end < 0 || !code.slice(start, end).includes('DOMPurify 2.3.8')) {
          this.error('Review the DOMPurify integration after updating @toast-ui/calendar')
        }
        return [
          code.slice(0, start),
          "import createCalendarPurifier from 'dompurify'",
          'const browser = createCalendarPurifier(window)',
          code.slice(end),
        ].join('\n')
      },
    },
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
