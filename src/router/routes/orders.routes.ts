import type { RouteRecordRaw } from 'vue-router'

import { accessRequirements } from '@/constants/accessRequirements'

export const ordersRoutes: RouteRecordRaw[] = [
  {
    path: '/podglad-zamowienia/:token',
    name: 'warehouse-order-public',
    component: () => import('@/pages/orders/warehouse/public/WarehouseOrderPublicPage.vue'),
    meta: {
      layout: 'blank',
      pageTitle: 'Podgląd realizacji zamówienia',
    },
  },
  {
    path: '/magazyn/zamowienia',
    name: 'warehouse-orders',
    component: () => import('@/pages/orders/warehouse/menu/WarehouseOrdersPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Magazyn',
      pageSubtitle: 'Bieżące zamówienia, kompletacja i postęp działów',
      navigationKey: 'warehouse',
      requiresAuth: true,
      access: accessRequirements.warehouse,
    },
  },
  {
    path: '/magazyn/zamowienia/:id',
    name: 'warehouse-order-details',
    component: () => import('@/pages/orders/warehouse/details/WarehouseOrderDetailsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Szczegóły zamówienia magazynowego',
      pageSubtitle: 'Pozycje, kompletacja i status realizacji',
      navigationKey: 'warehouse',
      requiresAuth: true,
      access: accessRequirements.warehouse,
    },
  },
  {
    path: '/magazyn/zamowienia/:id/pakowanie',
    name: 'warehouse-order-containers',
    component: () => import('@/pages/orders/warehouse/containers/WarehouseOrderContainersPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Palety i paczki',
      pageSubtitle: 'Pakowanie oraz przypisanie pozycji',
      navigationKey: 'warehouse',
      requiresAuth: true,
      access: accessRequirements.warehouse,
    },
  },
  {
    path: '/dzialy/:department/zamowienia',
    name: 'orders-menu',
    component: () => import('@/pages/orders/department/menu/OrdersMenuPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Zamówienia',
      pageSubtitle: 'Menu zamówień działu produkcyjnego',
      navigationKey: 'orders',
      tourId: 'ordersMenu',
      requiresAuth: true,
      access: accessRequirements.ordersMenu,
    },
  },
  {
    path: '/dzialy/:department/zamowienia/:id',
    name: 'orders-details',
    component: () => import('@/pages/orders/department/details/OrderDetailsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Szczegóły zamówienia',
      pageSubtitle: 'Pozycje, statusy, lasery i przypisania',
      navigationKey: 'orders',
      tourId: 'orderDetails',
      requiresAuth: true,
      access: accessRequirements.departmentOrderDetails,
    },
  },
  {
    path: '/dzialy/:department/zamowienia/:id/palety',
    name: 'orders-pallets',
    component: () => import('@/pages/orders/department/pallets/OrderPalletsPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Palety zamówienia',
      pageSubtitle: 'Osobny widok palet dla zamówienia',
      navigationKey: 'orders',
      tourId: 'orderPallets',
      requiresAuth: true,
      access: accessRequirements.departmentOrderPallets,
    },
  },
  {
    path: '/dzialy/:department/braki',
    name: 'shortages',
    component: () => import('@/pages/shortages/ShortagesPage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Braki',
      pageSubtitle: 'Aktywne braki działu produkcyjnego',
      navigationKey: 'shortages',
      tourId: 'shortages',
      requiresAuth: true,
      access: accessRequirements.shortages,
    },
  },
  {
    path: '/archiwum',
    name: 'orders-archive',
    component: () => import('@/pages/orders/warehouse/archive/WarehouseOrdersArchivePage.vue'),
    meta: {
      layout: 'app',
      pageTitle: 'Archiwum',
      pageSubtitle: 'Archiwum zamówień magazynowych',
      navigationKey: 'archive',
      requiresAuth: true,
      access: accessRequirements.warehouseArchive,
    },
  },
  {
    path: '/dzialy/:department/archiwum',
    redirect: { name: 'orders-archive' },
  },
]
