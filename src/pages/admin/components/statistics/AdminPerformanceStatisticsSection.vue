<script setup lang="ts">
import { computed } from 'vue'
import { CalendarDays, Factory, PackageCheck, RefreshCw, Scissors, UsersRound } from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'

import { useAnimatedNumber } from '@/composables/useAnimatedNumber'
import {
  statisticsDepartments,
  useAdminDailyPerformanceStatistics,
} from './composables/useAdminDailyPerformanceStatistics'
import { useAdminDailyPerformanceCharts } from './composables/useAdminDailyPerformanceCharts'

const {
  department,
  formatNumber,
  formattedDate,
  isLoading,
  loadFailed,
  loadStatistics,
  selectedDate,
  statistics,
} = useAdminDailyPerformanceStatistics()

const { completedComparisonChart, cutComparisonChart, workerCompletionChart } =
  useAdminDailyPerformanceCharts(statistics, formatNumber)

const animatedWholesaleCompleted = useAnimatedNumber(
  computed(() => statistics.value.wholesale.completedItems),
)
const animatedWholesaleCut = useAnimatedNumber(computed(() => statistics.value.wholesale.cutItems))
const animatedShortagesCompleted = useAnimatedNumber(
  computed(() => statistics.value.shortages.completedItems),
)
const animatedShortagesCut = useAnimatedNumber(computed(() => statistics.value.shortages.cutItems))
const productionRateProgress = computed(() => {
  const rate = statistics.value.productionRate?.qtyPerMinute
  if (!rate) return 0

  return Math.round((rate / Math.max(1, Math.ceil(rate * 1.25))) * 100)
})
</script>

<template>
  <main class="performance-page">
    <header class="performance-page__header">
      <div>
        <p>Statystyki</p>
        <h1>Wydajność produkcji</h1>
        <span>Dzienny obraz wykonania i cięcia dla wybranego działu.</span>
      </div>

      <div class="performance-page__filters">
        <Select
          v-model="department"
          :options="statisticsDepartments"
          option-label="label"
          option-value="value"
          aria-label="Dział"
        />
        <DatePicker
          v-model="selectedDate"
          date-format="dd.mm.yy"
          show-icon
          icon-display="input"
          fluid
          aria-label="Dzień statystyk"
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
      </div>
    </header>

    <div v-if="loadFailed" class="performance-page__error">
      Nie udało się pobrać statystyk. Sprawdź połączenie z serwerem i spróbuj ponownie.
    </div>

    <p class="performance-page__date"><CalendarDays :size="15" /> {{ formattedDate }}</p>

    <section class="performance-metrics" :aria-busy="isLoading">
      <article>
        <span class="performance-metrics__icon performance-metrics__icon--primary"><PackageCheck :size="19" /></span>
        <div><small>Hurt — ukończone pozycje</small><strong>{{ formatNumber(animatedWholesaleCompleted) }}</strong></div>
      </article>
      <article>
        <span class="performance-metrics__icon performance-metrics__icon--amber"><Scissors :size="19" /></span>
        <div><small>Hurt — wycięte pozycje</small><strong>{{ formatNumber(animatedWholesaleCut) }}</strong></div>
      </article>
      <article>
        <span class="performance-metrics__icon performance-metrics__icon--blue"><PackageCheck :size="19" /></span>
        <div><small>Braki — ukończone pozycje</small><strong>{{ formatNumber(animatedShortagesCompleted) }}</strong></div>
      </article>
      <article>
        <span class="performance-metrics__icon performance-metrics__icon--green"><Scissors :size="19" /></span>
        <div><small>Braki — wycięte pozycje</small><strong>{{ formatNumber(animatedShortagesCut) }}</strong></div>
      </article>
    </section>

    <section class="performance-grid">
      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><UsersRound :size="15" /> Zamówienia hurtowe</span>
            <h2>Ukończone pozycje według użytkownika</h2>
          </div>
          <span>pozycje</span>
        </div>
        <div
          v-if="statistics.wholesale.workerCompletion.length"
          ref="workerCompletionChart"
          class="performance-chart"
        />
        <p v-else class="performance-card__empty">Brak ukończonych pozycji tego dnia.</p>
      </article>

      <article class="performance-card">
        <div class="performance-card__heading">
          <div>
            <span class="performance-card__eyebrow"><Factory :size="15" /> Tempo wykonania</span>
            <h2>Średnia z dnia</h2>
          </div>
        </div>
        <div
          class="performance-rate-chart"
          :style="{ '--production-rate-progress': `${productionRateProgress}%` }"
        >
          <div class="performance-rate-chart__content">
            <strong>{{ statistics.productionRate?.qtyPerMinute.toFixed(2) ?? '—' }}</strong>
            <span>szt. / min</span>
          </div>
        </div>
        <p v-if="statistics.productionRate" class="performance-rate-summary">
          {{ formatNumber(statistics.productionRate.completedQty) }} szt. w {{ formatNumber(statistics.productionRate.elapsedMinutes) }} min
        </p>
        <p v-else class="performance-rate-summary">
          Potrzebne są co najmniej dwa oznaczenia ukończenia tego dnia.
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
        <div ref="cutComparisonChart" class="performance-chart" />
      </article>

    </section>
  </main>
</template>

<style scoped>
.performance-page { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: #f6f8fb; }
.performance-page__header { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.performance-page__header p, .performance-card__eyebrow { margin: 0 0 4px; color: var(--app-primary); font-size: .75rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }
.performance-page__header h1 { margin: 0; color: #13213a; font-size: 1.7rem; letter-spacing: -.035em; }
.performance-page__header > div:first-child > span { display: block; margin-top: 7px; color: var(--app-text-muted); font-size: .9rem; }
.performance-page__filters { display: flex; gap: 8px; align-items: center; }
.performance-page__filters :deep(.p-select), .performance-page__filters :deep(.p-datepicker) { width: 180px; }
.performance-page__filters :deep(.p-datepicker-input) { width: 100%; }
.performance-page__error { padding: 12px 14px; border: 1px solid var(--color-danger-200); border-radius: var(--app-radius); background: var(--color-danger-50); color: var(--app-danger-strong); font-size: .86rem; }
.performance-page__date { display: flex; align-items: center; gap: 6px; margin: -8px 0 -2px; color: var(--app-text-muted); font-size: .82rem; font-weight: 650; text-transform: capitalize; }
.performance-metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.performance-metrics article, .performance-card { border: 1px solid var(--app-border); border-radius: 12px; background: var(--app-surface); box-shadow: 0 8px 24px rgba(30, 41, 59, .035); }
.performance-metrics article { display: flex; align-items: center; gap: 12px; padding: 18px; }
.performance-metrics small { display: block; color: var(--app-text-muted); font-size: .78rem; }
.performance-metrics strong { display: block; margin-top: 4px; color: #17233d; font-size: 1.28rem; letter-spacing: -.025em; }
.performance-metrics__icon { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; }
.performance-metrics__icon--primary { background: var(--color-primary-50); color: var(--app-primary); }
.performance-metrics__icon--amber { background: #fff7ea; color: #c9821a; }
.performance-metrics__icon--blue { background: #eef7ff; color: #3285d4; }
.performance-metrics__icon--green { background: #effaf5; color: #2d9a71; }
.performance-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.performance-card { min-width: 0; padding: 20px; }
.performance-card__heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.performance-card__heading h2 { margin: 0; color: #18243c; font-size: .96rem; letter-spacing: -.015em; }
.performance-card__heading > span { color: var(--app-text-muted); font-size: .72rem; }
.performance-card__eyebrow { display: flex; align-items: center; gap: 5px; }
.performance-chart { height: 238px; margin-top: 14px; }
.performance-rate-chart { --production-rate-progress: 0%; position: relative; width: 236px; height: 236px; display: grid; place-items: center; margin: 18px auto; border-radius: 50%; background: conic-gradient(from 225deg, #2d9a71 var(--production-rate-progress), #e9edf2 0); }
.performance-rate-chart::before { width: calc(100% - 24px); height: calc(100% - 24px); border-radius: inherit; background: var(--app-surface); content: ''; }
.performance-rate-chart__content { position: absolute; display: grid; justify-items: center; gap: 5px; }
.performance-rate-chart__content strong { color: #17233d; font-size: 2.25rem; letter-spacing: -.05em; }
.performance-rate-chart__content span { color: var(--app-text-muted); font-size: .82rem; font-weight: 700; }
.performance-rate-summary { margin: -8px 0 0; color: var(--app-text-muted); font-size: .82rem; text-align: center; }
.performance-card__empty { margin: 103px 0; color: var(--app-text-muted); font-size: .86rem; text-align: center; }
@media (max-width: 1100px) { .performance-metrics { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 760px) { .performance-page { padding: 20px 16px; } .performance-page__header { align-items: flex-start; flex-direction: column; } .performance-page__filters { width: 100%; } .performance-page__filters :deep(.p-select), .performance-page__filters :deep(.p-datepicker) { flex: 1; min-width: 0; } .performance-metrics, .performance-grid { grid-template-columns: 1fr; } .performance-metrics article { padding: 14px; } }
</style>
