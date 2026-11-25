export const modules = {
  orders: 'orders',
  shortages: 'shortages',
  products: 'products',
  warehouse: 'warehouse',
  lasers: 'lasers',
  administration: 'administration',
  announcements: 'announcements',
  todoList: 'todo-list',
  tickets: 'tickets',
  orderChat: 'order-chat',
  printJobs: 'print-jobs',
  materialInventory: 'material-inventory',
  workflowStatuses: 'workflow-statuses',
  departments: 'departments',
  locations: 'locations',
  drivers: 'drivers',
} as const

export type ModuleSlug = (typeof modules)[keyof typeof modules]
