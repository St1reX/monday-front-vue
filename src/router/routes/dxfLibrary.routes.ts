import type { RouteRecordRaw } from 'vue-router'

import { dxfLibraryAccess } from '@/constants/access'

export const dxfLibraryRoutes: RouteRecordRaw[] = [
  {
    path: '/biblioteka-dxf',
    name: 'dxf-library',
    component: () => import('@/pages/dxf-library/DxfLibraryPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Biblioteka DXF',
      pageSubtitle: 'Nieprzypisane rysunki produkcyjne',
      navigationKey: 'dxf-library',
      requiresAuth: true,
      access: dxfLibraryAccess.page,
    },
  },
]
