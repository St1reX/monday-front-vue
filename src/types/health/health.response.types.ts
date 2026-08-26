export type HealthComponentStatus = 'ok' | 'error'

export interface HealthLiveResponse {
  status: HealthComponentStatus
}

export interface HealthReadyResponse extends HealthLiveResponse {
  components: {
    database: HealthComponentStatus
    redis: HealthComponentStatus
  }
}
