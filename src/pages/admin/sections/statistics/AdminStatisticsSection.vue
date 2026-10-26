<script setup lang="ts">
import { computed } from 'vue'
import {
  BarChart3,
  Boxes,
  CalendarDays,
  Clock3,
  Factory,
  PackageCheck,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Select from 'primevue/select'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAdminStatistics } from './composables/useAdminStatistics'
import { useAdminStatisticsCharts } from './composables/useAdminStatisticsCharts'

const {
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
} = useAdminStatistics()

const { companiesChart, ordersChart, productsChart, productionChart, weeklyCompletionChart } =
  useAdminStatisticsCharts({
    formatNumber,
    latestMonths,
    statistics,
    topCompanies,
    topProducts,
  })

const animatedTotalOrders = useAnimatedNumber(computed(() => statistics.value.totalOrders))
const animatedTotalProducts = useAnimatedNumber(computed(() => statistics.value.totalProducts))
const animatedRemainingQuantity = useAnimatedNumber(
  computed(() => currentProduction.value?.remainingQty ?? 0),
)
const animatedCompletedTodayQuantity = useAnimatedNumber(
  computed(() => currentProduction.value?.completedTodayQty ?? 0),
)
</script>

<template>
  <main class="statistics-page">
    <AdminSectionHeader eyebrow="System" title="Przegląd" description="Przejrzysty obraz zamówień, wykonania i kluczowych partnerów.">
      <template #actions><div class="statistics-page__filters">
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
          fluid
          show-clear
          aria-label="Zakres dat"
        />
        <Button
          type="button"
          severity="secondary"
          outlined
          aria-label="Odśwież statystyki"
          :loading="isLoading"
          @click="loadStatistics"
        >
          <RefreshCw :size="16" />
        </Button>
      </div></template>
    </AdminSectionHeader>

    <div v-if="loadFailed" class="statistics-page__error">
      Nie udało się pobrać statystyk. Sprawdź połączenie z serwerem i spróbuj ponownie.
    </div>

    <section class="statistics-metrics" :aria-busy="isLoading">
      <article>
        <span class="statistics-metrics__icon statistics-metrics__icon--primary"
          ><Boxes :size="19"
        /></span>
        <div>
          <small>Wszystkie zamówienia</small
          ><strong>{{ formatNumber(animatedTotalOrders) }}</strong>
        </div>
      </article>
      <article>
        <span class="statistics-metrics__icon statistics-metrics__icon--blue"
          ><PackageCheck :size="19"
        /></span>
        <div>
          <small>Zamówione produkty</small
          ><strong>{{ formatNumber(animatedTotalProducts) }} <em>szt.</em></strong>
        </div>
      </article>
      <article>
        <span class="statistics-metrics__icon statistics-metrics__icon--green"
          ><Clock3 :size="19"
        /></span>
        <div>
          <small>Obecnie do wykonania</small
          ><strong>{{ formatNumber(animatedRemainingQuantity) }} <em>szt.</em></strong>
        </div>
      </article>
      <article class="statistics-metrics__accent">
        <span class="statistics-metrics__icon statistics-metrics__icon--amber"
          ><Factory :size="19"
        /></span>
        <div>
          <small>Ukończone dzisiaj</small
          ><strong>{{ formatNumber(animatedCompletedTodayQuantity) }} <em>szt.</em></strong>
        </div>
      </article>
    </section>

    <section class="statistics-grid statistics-grid--charts">
      <article class="statistics-card statistics-card--wide">
        <div class="statistics-card__heading">
          <div>
            <span class="statistics-card__eyebrow"><TrendingUp :size="15" /> Produkcja</span>
            <h2>Wolumen zamówionych produktów</h2>
          </div>
          <span
            v-if="productionMonthlyChange !== null"
            class="statistics-card__trend"
            :class="{ 'is-negative': productionMonthlyChange < 0 }"
            ><TrendingDown v-if="productionMonthlyChange < 0" :size="14" /><TrendingUp
              v-else
              :size="14"
            />{{ productionMonthlyChange > 0 ? '+' : '' }}{{ productionMonthlyChange }}% m/m</span
          >
        </div>
        <div ref="productionChart" class="statistics-chart" />
      </article>
      <article class="statistics-card">
        <div class="statistics-card__heading">
          <div>
            <span class="statistics-card__eyebrow"><BarChart3 :size="15" /> Zamówienia</span>
            <h2>Liczba zamówień w czasie</h2>
          </div>
          <span
            v-if="ordersMonthlyChange !== null"
            class="statistics-card__trend"
            :class="{ 'is-negative': ordersMonthlyChange < 0 }"
            ><TrendingDown v-if="ordersMonthlyChange < 0" :size="14" /><TrendingUp
              v-else
              :size="14"
            />{{ ordersMonthlyChange > 0 ? '+' : '' }}{{ ordersMonthlyChange }}% m/m</span
          >
        </div>
        <div ref="ordersChart" class="statistics-chart" />
      </article>
    </section>

    <section class="statistics-grid statistics-grid--insights">
      <article class="statistics-card">
        <div class="statistics-card__heading">
          <div>
            <span class="statistics-card__eyebrow"><UsersRound :size="15" /> Kontrahenci</span>
            <h2>Największy wolumen</h2>
          </div>
          <span class="statistics-card__caption">sztuki</span>
        </div>
        <div
          v-if="topCompanies.length"
          ref="companiesChart"
          class="statistics-chart statistics-chart--ranking"
        />
        <p v-else class="statistics-card__empty">Brak danych dla wybranego okresu.</p>
      </article>

      <article class="statistics-card statistics-card--products">
        <div class="statistics-card__heading">
          <div>
            <span class="statistics-card__eyebrow"><Boxes :size="15" /> Produkty</span>
            <h2>Najczęściej zamawiane</h2>
          </div>
          <span class="statistics-card__caption">sztuki</span>
        </div>
        <div v-if="topProducts.length" class="statistics-product-chart">
          <div class="statistics-product-chart__labels">
            <span v-for="product in topProducts" :key="product.sku" :title="product.model">
              {{ product.model }}
            </span>
          </div>
          <div ref="productsChart" class="statistics-chart statistics-chart--ranking" />
        </div>
        <p v-else class="statistics-card__empty">Brak danych dla wybranego okresu.</p>
      </article>

      <article class="statistics-card">
        <div class="statistics-card__heading">
          <div>
            <span class="statistics-card__eyebrow"><CalendarDays :size="15" /> Wykonanie</span>
            <h2>Ostatnie tygodnie</h2>
          </div>
          <span class="statistics-card__caption">sztuki</span>
        </div>
        <div
          v-if="statistics.weeklyCompletedProducts.length"
          ref="weeklyCompletionChart"
          class="statistics-chart statistics-chart--ranking"
        />
        <p v-else class="statistics-card__empty">Brak danych o wykonaniu w tym okresie.</p>
      </article>
    </section>
  </main>
</template>

<style scoped>
.statistics-page {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: #f6f8fb;
}
.statistics-page__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.statistics-page__header > div:first-child > p,
.statistics-card__eyebrow {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.statistics-page__header h1 {
  margin: 0;
  color: #13213a;
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}
.statistics-page__header > div:first-child > span {
  display: block;
  margin-top: 7px;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}
.statistics-page__filters {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
}
.statistics-page__filters :deep(.p-select) {
  width: 180px;
}
.statistics-page__filters :deep(.p-datepicker) {
  display: flex;
  width: 320px;
}
.statistics-page__filters :deep(.p-datepicker-input) {
  width: 100%;
}
.statistics-page__error {
  margin: -12px 0 20px;
  padding: 12px 14px;
  border: 1px solid var(--color-danger-200);
  border-radius: var(--app-radius);
  background: var(--color-danger-50);
  color: var(--app-danger-strong);
  font-size: 0.86rem;
}
.statistics-metrics {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 14px;
}
.statistics-metrics article,
.statistics-card {
  border: 1px solid var(--app-border);
  border-radius: 12px;
  background: var(--app-surface);
  box-shadow: 0 8px 24px rgba(30, 41, 59, 0.035);
}
.statistics-metrics article {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
}
.statistics-metrics small {
  display: block;
  color: var(--app-text-muted);
  font-size: 0.78rem;
}
.statistics-metrics strong {
  display: block;
  margin-top: 4px;
  color: #17233d;
  font-size: 1.28rem;
  letter-spacing: -0.025em;
}
.statistics-metrics em {
  font-size: 0.73rem;
  font-style: normal;
  font-weight: 600;
  color: var(--app-text-muted);
}
.statistics-metrics__icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
}
.statistics-metrics__icon--primary {
  background: var(--color-primary-50);
  color: var(--app-primary);
}
.statistics-metrics__icon--blue {
  background: #eef7ff;
  color: #3285d4;
}
.statistics-metrics__icon--green {
  background: #effaf5;
  color: #2d9a71;
}
.statistics-metrics__icon--amber {
  background: #fff7ea;
  color: #c9821a;
}
.statistics-grid {
  display: grid;
  gap: 14px;
}
.statistics-grid--charts {
  grid-template-columns: 1.45fr 1fr;
  margin-bottom: 14px;
}
.statistics-grid--insights {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.statistics-card {
  padding: 20px;
  min-width: 0;
}
.statistics-card--products {
  grid-column: span 2;
  order: -1;
}
.statistics-card__heading {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}
.statistics-card__heading h2 {
  margin: 0;
  color: #18243c;
  font-size: 0.96rem;
  letter-spacing: -0.015em;
}
.statistics-card__eyebrow {
  display: flex;
  align-items: center;
  gap: 5px;
}
.statistics-card__caption {
  color: var(--app-text-muted);
  font-size: 0.72rem;
}
.statistics-card__trend {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 5px 7px;
  border-radius: 6px;
  background: #effaf5;
  color: #278764;
  font-size: 0.73rem;
  font-weight: 750;
}
.statistics-card__trend.is-negative {
  background: var(--color-danger-50);
  color: var(--app-danger);
}
.statistics-chart {
  height: 256px;
  margin-top: 14px;
}
.statistics-chart--ranking {
  height: 220px;
}
.statistics-product-chart {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  height: 220px;
  margin-top: 14px;
}
.statistics-product-chart__labels {
  display: grid;
  min-width: 0;
  grid-template-rows: repeat(8, minmax(0, 1fr));
  padding-right: 20px;
}
.statistics-product-chart__labels span {
  align-self: center;
  overflow: hidden;
  color: #27354d;
  font-size: 0.76rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.statistics-product-chart .statistics-chart {
  margin-top: 0;
}
.statistics-card__empty {
  margin: 28px 0;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  text-align: center;
}
@media (max-width: 1100px) {
  .statistics-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
  .statistics-grid--insights {
    grid-template-columns: 1fr 1fr;
  }
}
@media (max-width: 760px) {
  .statistics-page {
    padding: 20px 16px;
  }
  .statistics-page__header {
    align-items: flex-start;
    flex-direction: column;
  }
  .statistics-page__filters {
    width: 100%;
    flex-wrap: wrap;
  }
  .statistics-page__filters :deep(.p-select),
  .statistics-page__filters :deep(.p-datepicker) {
    flex: 1;
    min-width: 150px;
  }
  .statistics-grid--charts,
  .statistics-grid--insights {
    grid-template-columns: 1fr;
  }
  .statistics-card--products {
    grid-column: auto;
  }
  .statistics-metrics {
    grid-template-columns: 1fr 1fr;
  }
  .statistics-metrics article {
    padding: 14px;
  }
  .statistics-metrics__icon {
    width: 32px;
    height: 32px;
  }
  .statistics-metrics strong {
    font-size: 1.08rem;
  }
}
.statistics-metrics article { animation: statistics-metric-enter .42s ease-out both; }
.statistics-metrics article:nth-child(2) { animation-delay: .06s; }
.statistics-metrics article:nth-child(3) { animation-delay: .12s; }
.statistics-metrics article:nth-child(4) { animation-delay: .18s; }
.statistics-metrics__accent { border-color: #dfe4ff !important; background: linear-gradient(135deg, var(--color-primary-900), #3546a9) !important; }
.statistics-metrics__accent .statistics-metrics__icon { background: rgba(255, 255, 255, .16); color: var(--color-white); }
.statistics-metrics__accent small, .statistics-metrics__accent strong, .statistics-metrics__accent em { color: var(--color-white); }
.statistics-metrics__accent small { color: rgba(255, 255, 255, .74); }
@keyframes statistics-metric-enter { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
</style>
