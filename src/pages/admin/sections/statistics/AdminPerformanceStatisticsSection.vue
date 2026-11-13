<script setup lang="ts">
import { computed } from 'vue'
import { CalendarDays, Factory, PackageCheck, RefreshCw, Scissors, UsersRound } from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAdminDailyPerformanceStatistics } from './composables/useAdminDailyPerformanceStatistics'
import { useAdminDailyPerformanceCharts } from './composables/useAdminDailyPerformanceCharts'

const {
  department,
  dateRange,
  formatNumber,
  formattedDateRange,
  isLoading,
  loadFailed,
  loadStatistics,
  statistics,
  statisticsDepartments,
} = useAdminDailyPerformanceStatistics()

const { completedComparisonChart, cutComparisonChart, productionRateChart, workerCompletionChart } =
  useAdminDailyPerformanceCharts(statistics, formatNumber)

const animatedWholesaleCompleted = useAnimatedNumber(
  computed(() => statistics.value.wholesale.completedItems),
)
const animatedWholesaleCut = useAnimatedNumber(computed(() => statistics.value.wholesale.cutItems))
const animatedShortagesCompleted = useAnimatedNumber(
  computed(() => statistics.value.shortages.completedItems),
)
const animatedShortagesCut = useAnimatedNumber(computed(() => statistics.value.shortages.cutItems))
</script>

<template>
  <main class="performance-page">
    <AdminSectionHeader eyebrow="System" title="Wydajność" description="Wykonanie i cięcie w wybranym okresie dla danego działu.">
      <template #actions><div class="performance-page__filters">
        <Select
          v-model="department"
          :options="statisticsDepartments"
          option-label="label"
          option-value="value"
          aria-label="Dział"
        />
        <DatePicker
          v-model="dateRange"
          selection-mode="range"
          date-format="dd.mm.yy"
          placeholder="Wybierz zakres dat"
          show-icon
          icon-display="input"
          show-clear
          fluid
          aria-label="Zakres dat statystyk"
        />
        <Button
          type="button"
          severity="secondary"
          outlined
          aria-label="Odśwież statystyki wydajności"
          :loading="isLoading"
          @click="loadStatistics"
        >
          <RefreshCw :size="16" />
        </Button>
      </div></template>
      <template #metrics>
        <section class="performance-metrics" :aria-busy="isLoading">
          <AdminMetricCard :index="0">
            <span class="performance-metrics__icon performance-metrics__icon--primary"><PackageCheck :size="19" /></span>
            <div><small>Hurt — ukończone pozycje</small><strong>{{ formatNumber(animatedWholesaleCompleted) }}</strong></div>
          </AdminMetricCard>
          <AdminMetricCard :index="1">
            <span class="performance-metrics__icon performance-metrics__icon--amber"><Scissors :size="19" /></span>
            <div><small>Hurt — wycięte pozycje</small><strong>{{ formatNumber(animatedWholesaleCut) }}</strong></div>
          </AdminMetricCard>
          <AdminMetricCard :index="2">
            <span class="performance-metrics__icon performance-metrics__icon--blue"><PackageCheck :size="19" /></span>
            <div><small>Braki — ukończone pozycje</small><strong>{{ formatNumber(animatedShortagesCompleted) }}</strong></div>
          </AdminMetricCard>
          <AdminMetricCard class="performance-metrics__accent" :index="3">
            <span class="performance-metrics__icon performance-metrics__icon--green"><Scissors :size="19" /></span>
            <div><small>Braki — wycięte pozycje</small><strong>{{ formatNumber(animatedShortagesCut) }}</strong></div>
          </AdminMetricCard>
        </section>
      </template>
    </AdminSectionHeader>

    <div v-if="loadFailed" class="performance-page__error">
      Nie udało się pobrać statystyk. Sprawdź połączenie z serwerem i spróbuj ponownie.
    </div>

    <p class="performance-page__date"><CalendarDays :size="15" /> {{ formattedDateRange }}</p>

    <section class="performance-grid">
      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><UsersRound :size="15" /> Wykonawcy</span>
            <h2>Najaktywniejsi wykonawcy</h2>
          </div>
          <span>sztuki</span>
        </div>
        <div
          v-if="statistics.workerCompletion.length"
          ref="workerCompletionChart"
          class="performance-chart"
        />
        <p v-else class="performance-card__empty">Brak ukończonych sztuk w wybranym okresie.</p>
      </article>

      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><Factory :size="15" /> Tempo wykonania</span>
            <h2>Średnia z okresu</h2>
          </div>
        </div>
        <div ref="productionRateChart" class="performance-rate-chart" />
        <p v-if="statistics.productionRate" class="performance-rate-summary">
          {{ formatNumber(statistics.productionRate.completedQty) }} szt. w {{ formatNumber(statistics.productionRate.elapsedMinutes) }} min
        </p>
        <p v-else class="performance-rate-summary">
          Potrzebne są co najmniej dwa oznaczenia ukończenia w jednym dniu.
        </p>
      </article>

      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><Factory :size="15" /> Wykonanie</span>
            <h2>Ukończone sztuki</h2>
          </div>
          <span>sztuki</span>
        </div>
        <div ref="completedComparisonChart" class="performance-chart" />
      </article>

      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><Scissors :size="15" /> Cięcie</span>
            <h2>Wycięte sztuki</h2>
          </div>
          <span>sztuki</span>
        </div>
        <span class="performance-card__notice">Dane testowe — nie traktuj ich jako wiarygodne.</span>
        <div ref="cutComparisonChart" class="performance-chart" />
      </article>

    </section>
  </main>
</template>

<style scoped>
.performance-page { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: var(--app-bg); }
.performance-page__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.performance-page__header p, .performance-card__eyebrow { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }
.performance-page__header h1 { margin: 0; color: var(--app-text-heading); font-size: 1.7rem; letter-spacing: -.035em; }
.performance-page__header > div:first-child > span { display: block; margin-top: 7px; color: var(--app-text-muted); font-size: .9rem; }
.performance-page__filters { display: flex; gap: 8px; align-items: center; }
.performance-page__filters :deep(.p-select) { width: 180px; }
.performance-page__filters :deep(.p-datepicker) { width: 320px; }
.performance-page__filters :deep(.p-datepicker-input) { width: 100%; }
.performance-page__error { padding: 12px 14px; border: 1px solid var(--color-danger-200); border-radius: var(--app-radius); background: var(--app-danger-bg); color: var(--app-danger-strong); font-size: .86rem; }
.performance-page__date { display: flex; align-items: center; gap: 6px; margin: -8px 0 -2px; color: var(--app-text-muted); font-size: .82rem; font-weight: 650; text-transform: capitalize; }
.performance-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.performance-metrics article, .performance-card { border: 1px solid var(--app-border); border-radius: var(--app-radius-lg); background: var(--app-surface); box-shadow: 0 8px 24px rgba(30, 41, 59, .035); }
.performance-metrics article { display: flex; align-items: center; gap: 12px; padding: 18px; }
.performance-metrics small { display: block; color: var(--app-text-muted); font-size: .78rem; }
.performance-metrics strong { display: block; margin-top: 4px; color: var(--app-text-heading); font-size: 1.28rem; letter-spacing: -.025em; }
.performance-metrics__icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: var(--app-radius-md); }
.performance-metrics__icon--primary { background: var(--app-primary-bg); color: var(--app-primary); }
.performance-metrics__icon--amber { background: var(--app-warning-bg); color: var(--app-warning); }
.performance-metrics__icon--blue { background: var(--app-info-bg); color: var(--app-info); }
.performance-metrics__icon--green { background: var(--app-success-bg); color: var(--app-success); }
.performance-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.performance-card { min-width: 0; padding: 20px; }
.performance-card__heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.performance-card__heading h2 { margin: 0; color: var(--app-text-heading); font-size: .96rem; letter-spacing: -.015em; }
.performance-card__heading > span { color: var(--app-text-muted); font-size: .72rem; }
.performance-card__eyebrow { display: flex; align-items: center; gap: 5px; }
.performance-chart { height: 238px; margin-top: 14px; }
.performance-rate-chart { height: 236px; margin: 12px auto 18px; }
.performance-card__notice { display: block; margin-top: 8px; color: #a86f1f; font-size: .72rem; font-weight: 650; }
.performance-rate-summary { margin: -8px 0 0; color: var(--app-text-muted); font-size: .82rem; text-align: center; }
.performance-card__empty { margin: 103px 0; color: var(--app-text-muted); font-size: .86rem; text-align: center; }
@media (max-width: 1100px) { .performance-metrics { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 760px) { .performance-page { padding: 20px 16px; } .performance-page__header { align-items: flex-start; flex-direction: column; } .performance-page__filters { width: 100%; } .performance-page__filters :deep(.p-select), .performance-page__filters :deep(.p-datepicker) { flex: 1; min-width: 0; } .performance-metrics, .performance-grid { grid-template-columns: 1fr; } .performance-metrics article { padding: 14px; } }
.performance-metrics__accent { border-color: var(--color-primary-100) !important; background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important; }
.performance-metrics__accent .performance-metrics__icon { background: color-mix(in srgb, var(--color-white) 16%, transparent); color: var(--color-white); }
.performance-metrics__accent small, .performance-metrics__accent strong { color: var(--color-white); }
.performance-metrics__accent small { color: color-mix(in srgb, var(--color-white) 74%, transparent); }
</style>
