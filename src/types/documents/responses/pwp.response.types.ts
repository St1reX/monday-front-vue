export type PwpState =
  'Queued' | 'Validating' | 'CreatingPwp' | 'Completed' | 'Failed' | 'NeedsReconciliation'

export type PwpDocument = {
  id: number
  operationId: string
  kind: 'add' | 'set'
  state: PwpState
  createdAt: string
  updatedAt: string
  finishedAt: string | null
}

export type PwpPageResponse = {
  items: (PwpDocument & { departmentSlugs: string[] })[]
  total: number
  page: number
  pageSize: number
}
