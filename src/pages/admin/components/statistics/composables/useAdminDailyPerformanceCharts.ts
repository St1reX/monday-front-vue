import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import {
  init,
  type BarSeriesOption,
  type ECharts,
  type EChartsOption,
} from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import type { DailyPerformanceStatistics } from '@/types/admin/responses/adminStatistics.response.types'

export function useAdminDailyPerformanceCharts(
  statistics: Ref<DailyPerformanceStatistics>,
  formatNumber: (value: number) => string,
) {
  const workerCompletionChart = ref<HTMLElement>()
  const completedComparisonChart = ref<HTMLElement>()
  const cutComparisonChart = ref<HTMLElement>()
  const charts: ECharts[] = []
  let resizeObserver: ResizeObserver | undefined

  function destroyCharts(): void {
    charts.splice(0).forEach((chart) => chart.dispose())
  }

  function renderCharts(): void {
    destroyCharts()

    if (workerCompletionChart.value && statistics.value.wholesale.workerCompletion.length) {
      const chart = init(workerCompletionChart.value)
      charts.push(chart)
      chart.setOption(createWorkerCompletionChartOption(statistics.value, formatNumber))
    }

    renderComparisonChart(
      completedComparisonChart.value,
      statistics.value.wholesale.completedQty,
      statistics.value.shortages.completedQty,
      formatNumber,
    )
    renderComparisonChart(
      cutComparisonChart.value,
      statistics.value.wholesale.cutQty,
      statistics.value.shortages.cutQty,
      formatNumber,
    )
  }

  function renderComparisonChart(
    element: HTMLElement | undefined,
    wholesaleValue: number,
    shortagesValue: number,
    numberFormatter: (value: number) => string,
  ): void {
    if (!element) return

    const chart = init(element)
    charts.push(chart)
    chart.setOption(createComparisonChartOption(wholesaleValue, shortagesValue, numberFormatter))
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(() => charts.forEach((chart) => chart.resize()))
    ;[workerCompletionChart, completedComparisonChart, cutComparisonChart].forEach((target) => {
      if (target.value) resizeObserver?.observe(target.value)
    })
  })

  watch(
    statistics,
    async () => {
      await nextTick()
      renderCharts()
    },
    { flush: 'post' },
  )

  onBeforeUnmount(() => {
    resizeObserver?.disconnect()
    destroyCharts()
  })

  return { completedComparisonChart, cutComparisonChart, workerCompletionChart }
}

function createWorkerCompletionChartOption(
  statistics: DailyPerformanceStatistics,
  formatNumber: (value: number) => string,
): EChartsOption {
  const workers = statistics.wholesale.workerCompletion

  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    grid: { top: 8, right: 42, bottom: 8, left: 12, containLabel: true },
    tooltip: createTooltipOption(formatNumber),
    xAxis: { type: 'value', show: false },
    yAxis: {
      type: 'category',
      inverse: true,
      data: workers.map((worker) => worker.username),
      axisTick: { show: false },
      axisLine: { show: false },
      axisLabel: { color: '#27354d', fontSize: 11, width: 150, overflow: 'truncate' },
    },
    series: [createBarSeries(workers.map((worker) => worker.completedItems), '#121f68', 14)],
  }
}

function createComparisonChartOption(
  wholesaleValue: number,
  shortagesValue: number,
  formatNumber: (value: number) => string,
): EChartsOption {
  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    grid: { top: 18, right: 12, bottom: 26, left: 38 },
    tooltip: createTooltipOption(formatNumber),
    xAxis: {
      type: 'category',
      data: ['Zamówienia hurtowe', 'Braki'],
      axisTick: { show: false },
      axisLine: { lineStyle: { color: '#eef0f5' } },
      axisLabel: { color: '#7e8399', fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      splitNumber: 4,
      axisLabel: { color: '#7e8399', fontSize: 11 },
      splitLine: { lineStyle: { color: '#f0f2f6', type: 'dashed' } },
    },
    series: [createBarSeries([wholesaleValue, shortagesValue], '#121f68', 42, '#d08a25')],
  }
}

function createTooltipOption(formatNumber: (value: number) => string): EChartsOption['tooltip'] {
  return {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    backgroundColor: 'rgba(21, 23, 33, .92)',
    borderWidth: 0,
    textStyle: { color: '#fff', fontSize: 12 },
    valueFormatter: (value) => `${formatNumber(Number(value))} szt.`,
  }
}

function createBarSeries(
  values: number[],
  color: string,
  barWidth: number,
  secondColor?: string,
): BarSeriesOption {
  return {
    type: 'bar',
    data: values,
    barWidth,
    showBackground: true,
    backgroundStyle: { color: '#eef0f5', borderRadius: 99 },
    itemStyle: {
      borderRadius: [7, 7, 0, 0],
      color: (params) => (params.dataIndex === 1 && secondColor ? secondColor : color),
    },
    label: { show: true, position: 'top', color: '#46536a', fontSize: 11 },
  }
}
