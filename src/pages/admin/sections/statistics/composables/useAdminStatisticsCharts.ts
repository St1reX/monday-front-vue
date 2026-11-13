import { nextTick, onBeforeUnmount, onMounted, ref, watch, type ComputedRef, type Ref } from 'vue'
import { color as chartColor, graphic, init, type ECharts, type EChartsOption } from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import { useAppColorScheme } from '@/composables/ui/useAppColorScheme'
import { readCssColor } from '@/utils/styles/readCssColor'
import { escapeHtml } from '@/utils/formatting/stringUtils'

import type {
  AdminStatistics,
  MonthlyStatistics,
  StatisticsCompany,
  StatisticsProduct,
} from '@/types/admin/responses/adminStatistics.response.types'

type StatisticsChartsInput = {
  formatNumber: (value: number) => string
  latestMonths: ComputedRef<MonthlyStatistics[]>
  statistics: Ref<AdminStatistics>
  topCompanies: ComputedRef<StatisticsCompany[]>
  topProducts: ComputedRef<StatisticsProduct[]>
}

export function useAdminStatisticsCharts(input: StatisticsChartsInput) {
  const colorScheme = useAppColorScheme()
  const productionChart = ref<HTMLElement>()
  const ordersChart = ref<HTMLElement>()
  const companiesChart = ref<HTMLElement>()
  const productsChart = ref<HTMLElement>()
  const weeklyCompletionChart = ref<HTMLElement>()
  const charts: ECharts[] = []
  let resizeObserver: ResizeObserver | undefined

  function destroyCharts(): void {
    charts.splice(0).forEach((chart) => chart.dispose())
  }

  function resizeCharts(): void {
    charts.forEach((chart) => chart.resize())
  }

  function renderCharts(): void {
    destroyCharts()
    const months = input.latestMonths.value
    if (!months.length || !productionChart.value || !ordersChart.value) return

    const production = init(productionChart.value)
    const orders = init(ordersChart.value)
    charts.push(production, orders)
    production.setOption(createLineChartOption(months, 'productQty'))
    orders.setOption(createLineChartOption(months, 'orderCount'))

    if (companiesChart.value && input.topCompanies.value.length) {
      const chart = init(companiesChart.value)
      charts.push(chart)
      chart.setOption(
        createRankingChartOption({
          labels: input.topCompanies.value.map((item) => ({ label: item.name })),
          values: input.topCompanies.value.map((item) => item.totalQty),
        }),
      )
    }

    if (productsChart.value && input.topProducts.value.length) {
      const chart = init(productsChart.value)
      charts.push(chart)
      chart.setOption(
        createRankingChartOption({
          labels: input.topProducts.value.map((item) => ({
            label: item.model,
            secondaryLabel: item.sku,
          })),
          values: input.topProducts.value.map((item) => item.totalQty),
          hideAxisLabels: true,
        }),
      )
    }

    if (weeklyCompletionChart.value && input.statistics.value.weeklyCompletedProducts.length) {
      const chart = init(weeklyCompletionChart.value)
      charts.push(chart)
      chart.setOption(createWeeklyChartOption())
    }
  }

  function createLineChartOption(
    months: MonthlyStatistics[],
    metric: 'productQty' | 'orderCount',
  ): EChartsOption {
    const color = readCssColor('--app-chart-primary')

    return {
      animationDuration: uiAnimationDurations.chart,
      animationEasing: 'cubicOut',
      animationDurationUpdate: uiAnimationDurations.chartUpdate,
      grid: { top: 18, right: 10, bottom: 26, left: 40 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColor.modifyAlpha(readCssColor('--color-neutral-950'), 0.92),
        borderWidth: 0,
        textStyle: { color: readCssColor('--color-white'), fontSize: 12 },
        valueFormatter: (value) =>
          `${input.formatNumber(Number(value))} ${metric === 'productQty' ? 'szt.' : 'zam.'}`,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: months.map((item) => formatMonth(item.month)),
        axisLine: { lineStyle: { color: readCssColor('--app-chart-grid') } },
        axisTick: { show: false },
        axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitNumber: 4,
        axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
        splitLine: { lineStyle: { color: readCssColor('--app-chart-grid'), type: 'dashed' } },
      },
      series: [
        {
          type: 'line',
          data: months.map((item) => item[metric]),
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
          lineStyle: { color, width: 3 },
          itemStyle: { color, borderColor: readCssColor('--app-surface'), borderWidth: 2 },
          areaStyle: {
            color: new graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: chartColor.modifyAlpha(color, 0x55 / 255) },
              { offset: 1, color: chartColor.modifyAlpha(color, 0x03 / 255) },
            ]),
          },
        },
      ],
    }
  }

  function createRankingChartOption(inputOption: {
    labels: Array<{ label: string; secondaryLabel?: string }>
    values: number[]
    hideAxisLabels?: boolean
  }): EChartsOption {
    return {
      animationDuration: uiAnimationDurations.chart,
      animationEasing: 'cubicOut',
      grid: {
        top: 4,
        right: 36,
        bottom: 4,
        left: inputOption.hideAxisLabels ? 0 : 8,
        containLabel: !inputOption.hideAxisLabels,
      },
      tooltip: {
        trigger: 'axis',
        backgroundColor: readCssColor('--app-surface'),
        borderWidth: 0,
        padding: [10, 12],
        textStyle: { color: readCssColor('--app-text') },
        extraCssText: 'box-shadow: 0 14px 34px color-mix(in srgb, var(--app-chart-primary) 18%, transparent); border-radius: 9px;',
        axisPointer: { type: 'shadow' },
        formatter: (params) => {
          const dataIndex = Array.isArray(params) ? params[0]?.dataIndex : params.dataIndex
          const value = Array.isArray(params) ? params[0]?.value : params.value
          const item = inputOption.labels[Number(dataIndex)]
          if (!item) return ''
          return `<strong style="display:block;font-size:12px">${escapeHtml(item.label)}</strong>${item.secondaryLabel ? `<span style="display:block;margin-top:2px;color:var(--app-chart-label);font-size:11px">SKU: ${escapeHtml(item.secondaryLabel)}</span>` : ''}<span style="display:block;margin-top:7px;color:var(--app-chart-primary);font-size:12px;font-weight:700">${input.formatNumber(Number(value))} szt.</span>`
        },
      },
      xAxis: { type: 'value', show: false },
      yAxis: {
        type: 'category',
        inverse: true,
        data: inputOption.labels.map((item) => item.label),
        show: !inputOption.hideAxisLabels,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: readCssColor('--app-text'),
          fontSize: 11,
          width: 235,
          overflow: 'truncate',
          formatter: (value) => String(value),
        },
      },
      series: [
        {
          type: 'bar',
          data: inputOption.values,
          barWidth: 12,
          showBackground: true,
          backgroundStyle: { color: readCssColor('--app-chart-grid'), borderRadius: 99 },
          itemStyle: {
            borderRadius: 99,
            color: new graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: readCssColor('--app-chart-primary') },
              { offset: 1, color: readCssColor('--app-chart-secondary') },
            ]),
          },
          label: { show: true, position: 'right', color: readCssColor('--app-text'), fontSize: 11 },
        },
      ],
    }
  }

  function createWeeklyChartOption(): EChartsOption {
    const weeks = input.statistics.value.weeklyCompletedProducts.slice(-12)
    return {
      animationDuration: uiAnimationDurations.chart,
      animationEasing: 'cubicOut',
      grid: { top: 8, right: 6, bottom: 24, left: 34 },
      tooltip: {
        trigger: 'axis',
        backgroundColor: chartColor.modifyAlpha(readCssColor('--color-neutral-950'), 0.92),
        borderWidth: 0,
        textStyle: { color: readCssColor('--color-white') },
      },
      xAxis: {
        type: 'category',
        data: weeks.map((item) => item.week.slice(5)),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: readCssColor('--app-chart-grid') } },
        axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 10 },
        splitLine: { lineStyle: { color: readCssColor('--app-chart-grid'), type: 'dashed' } },
      },
      series: [
        {
          name: 'Hurt',
          type: 'bar',
          stack: 'wykonanie',
          data: weeks.map((item) => item.wholesaleQty),
          barWidth: 13,
          itemStyle: { color: readCssColor('--app-chart-primary'), borderRadius: [3, 3, 0, 0] },
        },
        {
          name: 'Braki',
          type: 'bar',
          stack: 'wykonanie',
          data: weeks.map((item) => item.shortagesQty),
          barWidth: 13,
          itemStyle: { color: readCssColor('--app-chart-secondary'), borderRadius: [3, 3, 0, 0] },
        },
      ],
    }
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(resizeCharts)
    ;[productionChart, ordersChart, companiesChart, productsChart, weeklyCompletionChart].forEach(
      (target) => {
        if (target.value) resizeObserver?.observe(target.value)
      },
    )
  })

  watch(
    input.statistics,
    async () => {
      await nextTick()
      renderCharts()
    },
    { flush: 'post' },
  )
  watch(colorScheme, renderCharts, { flush: 'post' })

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    destroyCharts()
  })

  return { companiesChart, ordersChart, productsChart, productionChart, weeklyCompletionChart }
}

function formatMonth(month: string): string {
  const [year, numericMonth] = month.split('-').map(Number)
  if (year === undefined || numericMonth === undefined) return month

  return new Intl.DateTimeFormat('pl-PL', { month: 'short', year: '2-digit' })
    .format(new Date(year, numericMonth - 1, 1))
    .replace('.', '')
}
