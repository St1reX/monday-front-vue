import { ApiClient } from '@/api/ApiClient'
import type { AdminStatisticsQuery } from '@/types/admin/requests/adminStatistics.request.types'
import type {
  AdminStatistics,
  CurrentProductionStatistics,
} from '@/types/admin/responses/adminStatistics.response.types'

class AdminStatisticsApiClient extends ApiClient {
  getStatistics(query: AdminStatisticsQuery): Promise<AdminStatistics> {
    return this.get<AdminStatistics>('/statistics/history', { params: query })
  }

  getCurrentProductionStatistics(department: string): Promise<CurrentProductionStatistics> {
    return this.get<CurrentProductionStatistics>('/statistics/current-production', {
      params: { department },
    })
  }
}

export const adminStatisticsApiClient = new AdminStatisticsApiClient()
