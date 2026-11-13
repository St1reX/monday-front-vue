import { nextTick, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'
import { color as chartColor, init, type BarSeriesOption, type ECharts, type EChartsOption } from 'echarts'

import { uiAnimationDurations } from '@/constants/ui.constants'
import { useAppColorScheme } from '@/composables/ui/useAppColorScheme'
import { readCssColor } from '@/utils/styles/readCssColor'
import type { DailyPerformanceStatistics } from '@/types/admin/responses/adminStatistics.response.types'

const maxWorkerChartEntries = 8

export function useAdminDailyPerformanceCharts(
  statistics: Ref<DailyPerformanceStatistics>,
  formatNumber: (value: number) => string,
) {
  const colorScheme = useAppColorScheme()
  const workerCompletionChart = ref<HTMLElement>()
  const completedComparisonChart = ref<HTMLElement>()
  const cutComparisonChart = ref<HTMLElement>()
  const productionRateChart = ref<HTMLElement>()
  const charts: ECharts[] = []
  let resizeObserver: ResizeObserver | undefined

  function destroyCharts(): void {
    charts.splice(0).forEach((chart) => chart.dispose())
  }

  function renderCharts(): void {
    destroyCharts()

    if (workerCompletionChart.value && statistics.value.workerCompletion.length) {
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
    renderProductionRateChart(productionRateChart.value, statistics.value.productionRate)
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

  function renderProductionRateChart(
    element: HTMLElement | undefined,
    productionRate: DailyPerformanceStatistics['productionRate'],
  ): void {
    if (!element) return

    const chart = init(element)
    charts.push(chart)
    chart.setOption(createProductionRateChartOption(productionRate))
  }

  onMounted(() => {
    resizeObserver = new ResizeObserver(() => charts.forEach((chart) => chart.resize()))
    ;[workerCompletionChart, completedComparisonChart, cutComparisonChart, productionRateChart].forEach(
      (target) => {
        if (target.value) resizeObserver?.observe(target.value)
      },
    )
  })

  watch(
    statistics,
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

  return { completedComparisonChart, cutComparisonChart, productionRateChart, workerCompletionChart }
}

function createWorkerCompletionChartOption(
  statistics: DailyPerformanceStatistics,
  formatNumber: (value: number) => string,
): EChartsOption {
  const workers = statistics.workerCompletion.slice(0, maxWorkerChartEntries)

  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    animationDurationUpdate: uiAnimationDurations.chartUpdate,
    legend: { top: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: readCssColor('--app-chart-label'), fontSize: 11 } },
    grid: { top: 36, right: 12, bottom: 34, left: 38 },
    tooltip: createTooltipOption(formatNumber),
    xAxis: {
      type: 'category',
      data: workers.map((worker) => worker.username),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: readCssColor('--app-chart-grid') } },
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 10, interval: 0, width: 80, overflow: 'truncate' },
    },
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 10 },
      splitLine: { lineStyle: { color: readCssColor('--app-chart-grid'), type: 'dashed' } },
    },
    series: [
      createWorkerBarSeries('Zamówienia hurtowe', workers.map((worker) => worker.wholesaleQty), readCssColor('--app-chart-primary')),
      createWorkerBarSeries('Braki', workers.map((worker) => worker.shortagesQty), readCssColor('--app-chart-secondary')),
    ],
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
    grid: { top: 24, right: 12, bottom: 28, left: 38 },
    tooltip: createTooltipOption(formatNumber),
    xAxis: {
      type: 'category',
      data: ['Zamówienia hurtowe', 'Braki'],
      axisTick: { show: false },
      axisLine: { lineStyle: { color: readCssColor('--app-chart-grid') } },
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      splitNumber: 4,
      axisLabel: { color: readCssColor('--app-chart-label'), fontSize: 11 },
      splitLine: { lineStyle: { color: readCssColor('--app-chart-grid'), type: 'dashed' } },
    },
    series: [createComparisonBarSeries([wholesaleValue, shortagesValue])],
  }
}

function createProductionRateChartOption(
  productionRate: DailyPerformanceStatistics['productionRate'],
): EChartsOption {
  const rate = productionRate?.qtyPerMinute ?? 0
  const progress = rate ? 80 : 0

  return {
    animationDuration: uiAnimationDurations.chart,
    animationEasing: 'cubicOut',
    title: {
      text: productionRate ? rate.toFixed(2) : '—',
      subtext: 'szt. / min',
      left: 'center',
      top: '38%',
      textStyle: { color: readCssColor('--app-text'), fontSize: 32, fontWeight: 750 },
      subtextStyle: { color: readCssColor('--app-chart-label'), fontSize: 12, fontWeight: 700 },
      itemGap: 7,
    },
    series: [
      {
        type: 'pie',
        radius: ['70%', '84%'],
        center: ['50%', '50%'],
        startAngle: 120,
        clockwise: true,
        silent: true,
        label: { show: false },
        labelLine: { show: false },
        data: [
          { value: progress, itemStyle: { color: readCssColor('--app-chart-primary'), borderRadius: 12 } },
          { value: 100 - progress, itemStyle: { color: readCssColor('--app-chart-grid') } },
        ],
      },
    ],
  }
}

function createTooltipOption(formatNumber: (value: number) => string): EChartsOption['tooltip'] {
  return {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    backgroundColor: chartColor.modifyAlpha(readCssColor('--color-neutral-950'), 0.92),
    borderWidth: 0,
    textStyle: { color: readCssColor('--color-white'), fontSize: 12 },
    valueFormatter: (value) => `${formatNumber(Number(value))} szt.`,
  }
}

function createWorkerBarSeries(name: string, values: number[], color: string): BarSeriesOption {
  return {
    name,
    type: 'bar',
    data: values,
    barWidth: 16,
    barGap: '35%',
    showBackground: true,
    backgroundStyle: { color: readCssColor('--app-chart-grid'), borderRadius: [6, 6, 0, 0] },
    itemStyle: { color, borderRadius: [6, 6, 0, 0] },
    label: { show: true, position: 'top', color: readCssColor('--app-text'), fontSize: 10 },
  }
}

function createComparisonBarSeries(values: number[]): BarSeriesOption {
  const wholesaleColor = readCssColor('--app-chart-primary')
  const shortagesColor = readCssColor('--app-chart-secondary')

  return {
    type: 'bar',
    data: values,
    barWidth: 42,
    showBackground: true,
    backgroundStyle: { color: readCssColor('--app-chart-grid'), borderRadius: [6, 6, 0, 0] },
    itemStyle: {
      borderRadius: [6, 6, 0, 0],
      color: (params) => (params.dataIndex === 0 ? wholesaleColor : shortagesColor),
    },
    label: { show: true, position: 'top', color: readCssColor('--app-text'), fontSize: 11 },
  }
}
