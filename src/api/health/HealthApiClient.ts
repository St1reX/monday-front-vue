import { ApiClient } from '@/api/ApiClient'
import { appConfig } from '@/config/app.config'
import type {
  HealthLiveResponse,
  HealthReadyResponse,
} from '@/types/health/responses/health.response.types'

function getBackendBaseUrl(): string {
  return appConfig.apiBaseUrl.replace(/\/api\/?$/, '')
}

export class HealthApiClient extends ApiClient {
  constructor() {
    super(getBackendBaseUrl())
  }

  live(): Promise<HealthLiveResponse> {
    return this.get<HealthLiveResponse>('/health/live', {
      redirectOnUnauthorized: false,
      showErrorToast: false,
      validateStatus: (status) => status >= 200 && status < 600,
    })
  }

  ready(): Promise<HealthReadyResponse> {
    return this.get<HealthReadyResponse>('/health/ready', {
      redirectOnUnauthorized: false,
      showErrorToast: false,
      validateStatus: (status) => status >= 200 && status < 600,
    })
  }
}

export const healthApiClient = new HealthApiClient()
