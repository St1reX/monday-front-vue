import { ApiClient } from '@/api/ApiClient'
import type {
  Laser,
  LaserQueueItem,
} from '@/types/lasers/responses/lasers.response.types'

export class LasersApiClient extends ApiClient {
  getLasers(): Promise<Laser[]> {
    return this.get<Laser[]>('/lasers')
  }

  getOrders(laserId: number): Promise<LaserQueueItem[]> {
    return this.get<LaserQueueItem[]>(`/lasers/${laserId}/orders`)
  }

  getHistory(laserId: number, days = 1): Promise<LaserQueueItem[]> {
    return this.get<LaserQueueItem[]>(`/lasers/${laserId}/history`, {
      params: { days },
    })
  }
}

export const lasersApiClient = new LasersApiClient()
