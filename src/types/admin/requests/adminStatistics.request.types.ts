export type AdminStatisticsQuery = {
  department: string
  dateFrom?: string
  dateTo?: string
}

export type DailyPerformanceStatisticsQuery = {
  department: string
  dateFrom: string
  dateTo: string
}
