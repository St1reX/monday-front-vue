import type { AxiosRequestConfig } from 'axios'
import type {
  ReadyForWarehouseErrorDetails,
  PalletReadyErrorDetails,
} from '@/types/orders/responses/orders.response.types'

export type ApiRequestConfig = AxiosRequestConfig & {
  redirectOnUnauthorized?: boolean
  showErrorToast?: boolean
}

export type BackendErrorResponse =
  BackendAppErrorResponse | BackendValidationErrorResponse | BackendMessageErrorResponse

export type BackendAppErrorDetails =
  | ReadyForWarehouseErrorDetails
  | PalletReadyErrorDetails
  | Record<string, unknown>

export interface BackendAppErrorResponse {
  error: {
    message: string
    name?: string
    details?: BackendAppErrorDetails
  }
}

export interface BackendValidationErrorResponse {
  error: BackendValidationIssue[]
}

export interface BackendValidationIssue {
  path: string
  message: string
  code: string
}

export interface BackendMessageErrorResponse {
  message: string
  name?: string
  code?: string
  stack?: string
}

export interface ApiErrorDetails {
  message: string
  name?: string
  code?: string
  details?: BackendAppErrorDetails
  validationIssues?: BackendValidationIssue[]
  raw?: unknown
}

export interface ApiListResponse<TItem> {
  items: TItem[]
  total: number
}

export interface ApiPaginationParams {
  page?: number
  limit?: number
}
