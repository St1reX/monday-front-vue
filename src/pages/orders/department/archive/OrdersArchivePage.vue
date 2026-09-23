<script setup lang="ts">
import {
  Archive,
  CalendarClock,
  ClipboardList,
  Eraser,
  RefreshCw,
  Search,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import OrderDetailsDialog from '@/pages/orders/department/menu/components/OrderDetailsDialog.vue'
import moment from '@/utils/formatDate'
import OrdersArchiveTable from './components/OrdersArchiveTable.vue'
import { useOrdersArchivePage } from './composables/useOrdersArchivePage'

const {
  accessibleDepartments,
  archivedOrders,
  archivedQuantity,
  canUseDepartment,
  clearFilters,
  companiesCount,
  companyOptions,
  currentDepartment,
  departmentSlug,
  detailsOrder,
  detailsVisible,
  filteredOrders,
  goToDepartment,
  isPageLoadingVisible,
  itemsByOrder,
  latestArchiveDate,
  loadPageData,
  openDetails,
  requestedDepartmentExists,
  search,
  selectedCompany,
  selectedDateRange,
  selectedStatus,
  statusOptions,
} = useOrdersArchivePage()
</script>

<template>
  <main class="orders-archive-page">
    <section class="orders-archive-page__toolbar">
      <div class="orders-archive-page__title">
        <span class="orders-archive-page__title-mark">
          <Archive :size="23" />
        </span>
        <div>
          <Tag value="Archiwum" severity="secondary" />
          <h1>{{ currentDepartment?.name ?? 'Dział' }}</h1>
          <p>Zamknięte zamówienia produkcyjne, historia terminów i szybkie wyszukiwanie.</p>
        </div>
      </div>

      <div class="orders-archive-page__actions">
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Wyczyść filtry"
          aria-label="Wyczyść filtry"
          @click="clearFilters"
        >
          <Eraser :size="18" />
        </Button>
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="() => loadPageData()"
        >
          <RefreshCw :size="18" />
        </Button>
      </div>
    </section>

    <Message v-if="!isPageLoadingVisible && !requestedDepartmentExists" severity="error">
      Nie znaleziono działu „{{ departmentSlug }}”.
    </Message>

    <Message v-else-if="!isPageLoadingVisible && !canUseDepartment" severity="warn">
      Nie masz dostępu do tego działu.
    </Message>

    <template v-else>
      <section class="orders-archive-page__departments">
        <button
          v-for="department in accessibleDepartments"
          :key="department.id"
          class="orders-archive-page__department"
          :class="{ 'is-active': department.slug === departmentSlug }"
          type="button"
          @click="goToDepartment(department.slug)"
        >
          <strong>{{ department.shortcut || department.name.charAt(0) }}</strong>
          <span>{{ department.name }}</span>
        </button>
      </section>

      <section class="orders-archive-page__summary" aria-label="Podsumowanie archiwum">
        <div>
          <ClipboardList :size="19" />
          <span>Zarchiwizowane</span>
          <strong>{{ archivedOrders.length }}</strong>
        </div>
        <div>
          <UsersRound :size="19" />
          <span>Firmy</span>
          <strong>{{ companiesCount }}</strong>
        </div>
        <div>
          <CalendarClock :size="19" />
          <span>Ostatni wpis</span>
          <strong>{{
            latestArchiveDate ? moment(latestArchiveDate).format('DD.MM.YYYY') : '-'
          }}</strong>
        </div>
        <div>
          <Archive :size="19" />
          <span>Sztuki</span>
          <strong>{{ archivedQuantity }}</strong>
        </div>
      </section>

      <section class="orders-archive-page__filters">
        <span class="orders-archive-page__search">
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po zamówieniu, firmie, SKU lub autorze" />
        </span>

        <Select
          v-model="selectedCompany"
          :options="companyOptions"
          placeholder="Firma"
          :show-clear="Boolean(selectedCompany)"
        />

        <Select
          v-model="selectedStatus"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="Status"
          :show-clear="Boolean(selectedStatus)"
        />

        <DatePicker
          v-model="selectedDateRange"
          selection-mode="range"
          date-format="dd.mm.yy"
          show-icon
          icon-display="input"
          placeholder="Zakres archiwizacji"
        />
      </section>

      <section class="orders-archive-page__table-wrap">
        <div v-if="isPageLoadingVisible" class="orders-archive-page__state">
          <ProgressSpinner />
          <span>Ładuję archiwum...</span>
        </div>

        <div v-else-if="filteredOrders.length === 0" class="orders-archive-page__state">
          <Archive :size="44" />
          <strong>Brak zamówień</strong>
          <span>Nie ma archiwalnych pozycji dla wybranych filtrów.</span>
        </div>

        <OrdersArchiveTable
          v-else
          :orders="filteredOrders"
          :items-by-order="itemsByOrder"
          @details="openDetails"
        />
      </section>
    </template>

    <OrderDetailsDialog v-model:visible="detailsVisible" :order="detailsOrder" />
  </main>
</template>

<style scoped>
.orders-archive-page {
  display: grid;
  gap: 18px;
}

.orders-archive-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 22px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.orders-archive-page__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.orders-archive-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--color-neutral-800);
  color: var(--color-white);
}

.orders-archive-page__title h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.orders-archive-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.orders-archive-page__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.orders-archive-page__departments {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.orders-archive-page__department {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: 0 0 auto;
  padding: 7px 13px 7px 7px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text-soft);
  cursor: pointer;
  font-weight: 850;
}

.orders-archive-page__department strong {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--color-neutral-100);
  color: var(--app-primary);
}

.orders-archive-page__department.is-active {
  border-color: rgba(18, 31, 104, 0.24);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.orders-archive-page__summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.orders-archive-page__summary div {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.orders-archive-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.orders-archive-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.22rem;
  font-weight: 950;
}

.orders-archive-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 220px) minmax(170px, 220px) minmax(
      210px,
      260px
    );
  gap: 10px;
}

.orders-archive-page__search {
  position: relative;
  display: flex;
  align-items: center;
}

.orders-archive-page__search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.orders-archive-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}

.orders-archive-page__table-wrap {
  overflow: hidden;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.07);
}

.orders-archive-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.orders-archive-page__state strong {
  color: var(--app-text);
  font-weight: 950;
}

@media (max-width: 1120px) {
  .orders-archive-page__filters,
  .orders-archive-page__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .orders-archive-page__table-wrap {
    overflow-x: auto;
  }

  .orders-archive-page__table-wrap :deep(.orders-archive-table) {
    min-width: 1040px;
  }
}

@media (max-width: 720px) {
  .orders-archive-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .orders-archive-page__actions {
    justify-content: flex-start;
  }

  .orders-archive-page__filters,
  .orders-archive-page__summary {
    grid-template-columns: 1fr;
  }

  .orders-archive-page__title {
    align-items: flex-start;
  }

  .orders-archive-page__title-mark {
    width: 46px;
    height: 46px;
  }
}
</style>
