import { createRouter, createWebHistory } from 'vue-router'

import { appConfig } from '@/config/app.config'

import { authRoutes } from './routes/auth.routes'
import { generalRoutes } from './routes/general.routes'
import { scheduleRoutes } from './routes/schedule.routes'
import { userSettingsRoutes } from './routes/user-settings.routes'
import { announcementsRoutes } from './routes/announcements.routes'
import { todoListRoutes } from './routes/todoList.routes'
import { ordersRoutes } from './routes/orders.routes'
import { adminRoutes } from './routes/admin.routes'
import { materialsRoutes } from './routes/materials.routes'
import { dxfLibraryRoutes } from './routes/dxfLibrary.routes'
import { transportsRoutes } from './routes/transports.routes'
import { errorRoutes } from './routes/errors.routes'

import { registerRouterGuards } from './guards'

import './routeMeta.types'

const router = createRouter({
  history: createWebHistory(appConfig.routerBaseUrl),

  routes: [
    ...generalRoutes,
    ...authRoutes,
    ...scheduleRoutes,
    ...userSettingsRoutes,
    ...announcementsRoutes,
    ...todoListRoutes,
    ...ordersRoutes,
    ...adminRoutes,
    ...materialsRoutes,
    ...dxfLibraryRoutes,
    ...transportsRoutes,
    ...errorRoutes,
  ],
})

registerRouterGuards(router)

router.onError((error) => {
  console.error('Router navigation error:', error)
})

router.afterEach((to) => {
  document.title = to.meta.pageTitle ? `${to.meta.pageTitle} | Monday` : 'Monday'
})

export default router
