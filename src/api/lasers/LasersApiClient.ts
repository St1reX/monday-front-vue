import { ApiClient } from '@/api/ApiClient'
import type { LaserInput } from '@/types/lasers/requests/lasers.request.types'
import type { Laser, LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'

export class LasersApiClient extends ApiClient {
  getLasers(): Promise<Laser[]> {
    return this.get<Laser[]>('/lasers')
  }

  createLaser(input: LaserInput): Promise<Laser> {
    return this.post<Laser, LaserInput>('/lasers', input)
  }

  updateLaser(id: number, input: LaserInput): Promise<Laser> {
    return this.patch<Laser, LaserInput>(`/lasers/${id}`, input)
  }

  deactivateLaser(id: number): Promise<{ message: string }> {
    return this.delete<{ message: string }>(`/lasers/${id}`)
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
