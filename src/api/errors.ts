import axios from 'axios'

import type { ApiErrorDetails } from '@/types/api'

export class ApiError extends Error {
  readonly status?: number
  readonly details?: ApiErrorDetails

  constructor(message: string, status?: number, details?: ApiErrorDetails) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError('Unexpected application error')
  }

  const status = error.response?.status
  const data = error.response?.data as Partial<ApiErrorDetails> | undefined
  const message = data?.message ?? error.message ?? 'Request failed'

  return new ApiError(message, status, data)
}
