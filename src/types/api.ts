export type EntityId = string | number

export interface ApiErrorDetails {
  message?: string
  code?: string
  details?: unknown
}

export interface ApiListResponse<TItem> {
  items: TItem[]
  total: number
}

export interface ApiPaginationParams {
  page?: number
  limit?: number
}
