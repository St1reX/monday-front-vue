export const modules = {
  orders: 'orders',
  shortages: 'shortages',
  products: 'products',
  warehouse: 'warehouse',
  laser: 'laser',
  adminUsers: 'admin-users',
  announcements: 'announcements',
  projects: 'projects',
  tickets: 'tickets',
  chat: 'chat',
  printJobs: 'print-jobs',
  materialInventory: 'material-inventory',
  statuses: 'statuses',
  departments: 'departments',
  locations: 'locations',
} as const

export type ModuleSlug = (typeof modules)[keyof typeof modules]
