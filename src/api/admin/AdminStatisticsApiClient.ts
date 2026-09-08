import { ApiClient } from '@/api/ApiClient'

export type AdminStatisticsQuery = {
  department: string
  dateFrom?: string
  dateTo?: string
}

export type StatisticsCompany = {
  name: string
  orderCount: number
  totalQty: number
}

export type StatisticsProduct = {
  sku: string
  model: string
  totalQty: number
  orderCount: number
}

export type MonthlyStatistics = {
  month: string
  orderCount: number
  productQty: number
}

export type WeeklyCompletedProducts = {
  week: string
  label: string
  wholesaleQty: number
  shortagesQty: number
  totalQty: number
}

export type ProductionTrend = {
  month: string
  newOrders: number
  completedOrders: number
}

export type AdminStatistics = {
  totalOrders: number
  totalProducts: number
  avgCompletionDays: number
  topCompaniesByOrders: StatisticsCompany[]
  topCompaniesByQty: StatisticsCompany[]
  topProducts: StatisticsProduct[]
  monthlyData: MonthlyStatistics[]
  weeklyCompletedProducts: WeeklyCompletedProducts[]
  trendData: ProductionTrend[]
}

export type CurrentProductionStatistics = {
  activeOrders: number
  activeShortages: number
  totalQty: number
  completedQty: number
  completedTodayQty: number
  remainingQty: number
  nearestDeadline: { date: string; orderName: string | null } | null
  workerRanking: Array<{
    userId: number
    username: string
    completedQty: number
    completedItems: number
    share: number
  }>
}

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
