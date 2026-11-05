import { ApiClient } from '@/api/ApiClient'
import { backendHttp } from '@/api/http'
import type {
  HealthLiveResponse,
  HealthReadyResponse,
  HealthStatusResponse,
} from '@/types/health/responses/health.response.types'

export class HealthApiClient extends ApiClient {
  constructor() {
    super(backendHttp)
  }

  getStatus(): Promise<HealthStatusResponse> {
    return this.get<HealthStatusResponse>('/health/status', { showErrorToast: false })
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
