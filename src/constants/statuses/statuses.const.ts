export const statusScopes = {
  department_item: 'department_item',
  department_order: 'department_order',
  driver_transport: 'driver_transport',
  laser: 'laser',
  pallet: 'pallet',
  print_job: 'print_job',
  shortage: 'shortage',
  ticket: 'ticket',
  warehouse_item: 'warehouse_item',
  warehouse_order: 'warehouse_order',
  warehouse_package: 'warehouse_package',
} as const

export const editableStatusScopes = [statusScopes.shortage, statusScopes.department_item] as const
export type EditableStatusScope = (typeof editableStatusScopes)[number]

export const statusScopeLabels: Readonly<Partial<Record<string, string>>> = {
  department_item: 'Pozycje działowe',
  department_order: 'Zamówienia działowe',
  driver_transport: 'Transporty kierowców',
  laser: 'Lasery',
  pallet: 'Palety',
  print_job: 'Zadania druku',
  shortage: 'Braki',
  ticket: 'Zgłoszenia',
  warehouse_item: 'Pozycje magazynowe',
  warehouse_order: 'Zamówienia magazynowe',
  warehouse_package: 'Paczki magazynowe',
}
