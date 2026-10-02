import { ApiClient } from '@/api/ApiClient'
import type {
  AdminStatisticsQuery,
  DailyPerformanceStatisticsQuery,
} from '@/types/admin/requests/adminStatistics.request.types'
import type {
  AdminStatistics,
  CurrentProductionStatistics,
  DailyPerformanceStatistics,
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

  getDailyPerformanceStatistics(
    query: DailyPerformanceStatisticsQuery,
  ): Promise<DailyPerformanceStatistics> {
    return this.get<DailyPerformanceStatistics>('/statistics/daily-performance', { params: query })
  }
}

export const adminStatisticsApiClient = new AdminStatisticsApiClient()
