import axios from 'axios'

import type {
  ApiErrorDetails,
  BackendAppErrorResponse,
  BackendMessageErrorResponse,
  BackendValidationErrorResponse,
} from '@/types/api'

export class ApiError extends Error {
  readonly status?: number
  readonly backendName?: string
  readonly details?: ApiErrorDetails

  constructor(message: string, status?: number, details?: ApiErrorDetails) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.backendName = details?.name
    this.details = details
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return new ApiError('Unexpected application error')
  }

  if (!error.response) {
    return new ApiError('Brak połączenia z serwerem.', undefined, {
      message: error.message,
      raw: error,
    })
  }

  const status = error.response.status
  const details = parseBackendError(error.response.data, error.message)

  return new ApiError(details.message, status, details)
}

function parseBackendError(data: unknown, fallbackMessage: string): ApiErrorDetails {
  if (isValidationErrorResponse(data)) {
    return {
      message: data.error.map((issue) => issue.message).join('\n'),
      name: 'ValidationError',
      validationIssues: data.error,
      raw: data,
    }
  }

  if (isAppErrorResponse(data)) {
    return {
      message: data.error.message,
      name: data.error.name,
      raw: data,
    }
  }

  if (isMessageErrorResponse(data)) {
    return {
      message: data.message,
      name: data.name,
      code: data.code,
      raw: data,
    }
  }

  return {
    message: fallbackMessage || 'Request failed',
    raw: data,
  }
}

function isAppErrorResponse(data: unknown): data is BackendAppErrorResponse {
  return (
    isRecord(data) &&
    isRecord(data.error) &&
    typeof data.error.message === 'string'
  )
}

function isValidationErrorResponse(data: unknown): data is BackendValidationErrorResponse {
  return (
    isRecord(data) &&
    Array.isArray(data.error) &&
    data.error.every(
      (issue) =>
        isRecord(issue) &&
        typeof issue.path === 'string' &&
        typeof issue.message === 'string' &&
        typeof issue.code === 'string',
    )
  )
}

function isMessageErrorResponse(data: unknown): data is BackendMessageErrorResponse {
  return isRecord(data) && typeof data.message === 'string'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
