import { computed, onMounted, ref, watch } from 'vue'

import { adminStatisticsApiClient } from '@/api/admin/AdminStatisticsApiClient'
import { departmentsApiClient } from '@/api/departments/DepartmentsApiClient'
import type {
  AdminStatistics,
  CurrentProductionStatistics,
} from '@/types/admin/responses/adminStatistics.response.types'

const emptyStatistics: AdminStatistics = {
  totalOrders: 0,
  totalProducts: 0,
  avgCompletionDays: 0,
  topCompaniesByOrders: [],
  topCompaniesByQty: [],
  topProducts: [],
  monthlyData: [],
  weeklyCompletedProducts: [],
  trendData: [],
}

export function useAdminStatistics() {
  const statistics = ref<AdminStatistics>(emptyStatistics)
  const currentProduction = ref<CurrentProductionStatistics | null>(null)
  const isLoading = ref(true)
  const loadFailed = ref(false)
  const department = ref('all')
  const statisticsDepartments = ref([{ label: 'Wszystkie działy', value: 'all' }])
  const dateRange = ref<[Date | null, Date | null] | null>(null)

  const latestMonths = computed(() => statistics.value.monthlyData.slice(-12))
  const topProducts = computed(() => statistics.value.topProducts.slice(0, 8))
  const topCompanies = computed(() => statistics.value.topCompaniesByQty.slice(0, 5))

  function getMonthlyChange(metric: 'productQty' | 'orderCount'): number | null {
    const current = latestMonths.value.at(-1)?.[metric]
    const previous = latestMonths.value.at(-2)?.[metric]

    if (current === undefined || previous === undefined || previous === 0) return null

    return Math.round(((current - previous) / previous) * 100)
  }

  const productionMonthlyChange = computed(() => getMonthlyChange('productQty'))
  const ordersMonthlyChange = computed(() => getMonthlyChange('orderCount'))

  function formatNumber(value: number): string {
    return new Intl.NumberFormat('pl-PL').format(value)
  }

  async function loadStatistics(): Promise<void> {
    isLoading.value = true
    loadFailed.value = false

    try {
      const [historicalStatistics, currentProductionStatistics] = await Promise.all([
        adminStatisticsApiClient.getStatistics({
          department: department.value,
          dateFrom: toDateParam(dateRange.value?.[0]),
          dateTo: toDateParam(dateRange.value?.[1]),
        }),
        adminStatisticsApiClient.getCurrentProductionStatistics(department.value),
      ])

      statistics.value = historicalStatistics
      currentProduction.value = currentProductionStatistics
    } catch {
      loadFailed.value = true
    } finally {
      isLoading.value = false
    }
  }

  async function loadStatisticsDepartments(): Promise<void> {
    const departments = await departmentsApiClient.getDepartments(true)
    statisticsDepartments.value = [
      { label: 'Wszystkie działy', value: 'all' },
      ...departments.map((department) => ({ label: department.name, value: department.slug })),
    ]
  }

  onMounted(() => {
    void loadStatisticsDepartments()
    void loadStatistics()
  })

  watch([department, dateRange], () => {
    void loadStatistics()
  })

  return {
    currentProduction,
    dateRange,
    department,
    formatNumber,
    isLoading,
    latestMonths,
    loadFailed,
    loadStatistics,
    ordersMonthlyChange,
    productionMonthlyChange,
    statistics,
    statisticsDepartments,
    topCompanies,
    topProducts,
  }
}

function toDateParam(date?: Date | null): string | undefined {
  if (!date) return undefined

  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return offsetDate.toISOString().slice(0, 10)
}
