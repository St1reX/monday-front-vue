<script setup lang="ts">
import {
  CalendarClock,
  ClipboardList,
  CopyCheck,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'

import { warehouseOrderTypeLabel, warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import { getInitial } from '@/utils/stringUtils'
import { useOrdersMenuPage } from './composables/useOrdersMenuPage'
import OrderChatDialog from './components/OrderChatDialog.vue'
import OrderDuplicatesDialog from './components/OrderDuplicatesDialog.vue'
import OrdersMenuTable from './components/OrdersMenuTable.vue'

const {
  activeOrders,
  accessibleDepartments,
  canDeleteOrders,
  canEditOrders,
  canUseChat,
  canUseDepartment,
  chatOrder,
  chatTitle,
  chatVisible,
  clearUnread,
  companyOptions,
  confirmDeleteOrder,
  currentDepartment,
  departmentSlug,
  duplicateDialogVisible,
  filteredOrders,
  form,
  formDialogVisible,
  formError,
  goToDepartment,
  isPageLoadingVisible,
  isSavingOrder,
  itemsByOrder,
  lateOrdersCount,
  loadPageData,
  openChat,
  openEditDialog,
  overallProgressPercent,
  requestedDepartmentExists,
  saveOrder,
  search,
  selectedCompany,
  selectedSegment,
  selectedStatus,
  showStatusDetails,
  statusOptions,
  unreadCounts,
} = useOrdersMenuPage()
</script>

<template>
  <main class="orders-menu-page">
    <section class="orders-menu-page__toolbar">
      <div class="orders-menu-page__title">
        <span class="orders-menu-page__title-mark">
          <ClipboardList :size="23" />
        </span>
        <div>
          <Tag value="Zamówienia" />
          <h1>{{ currentDepartment?.name ?? 'Dział' }}</h1>
          <p>Aktywne zamówienia produkcyjne, postęp, terminy i rozmowy zespołu.</p>
        </div>
      </div>

      <div class="orders-menu-page__actions">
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
        <Button
          type="button"
          severity="secondary"
          outlined
          class="orders-menu-page__status-details-button"
          :class="{ 'is-active': showStatusDetails }"
          label="Szczegóły statusów"
          @click="showStatusDetails = !showStatusDetails"
        >
          <template #icon>
            <SlidersHorizontal :size="18" />
          </template>
        </Button>
        <Button
          type="button"
          label="Duplikaty"
          data-tour="orders-duplicates"
          @click="duplicateDialogVisible = true"
        >
          <template #icon>
            <CopyCheck :size="18" />
          </template>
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
      <section class="orders-menu-page__departments" data-tour="orders-department">
        <button
          v-for="department in accessibleDepartments"
          :key="department.id"
          class="orders-menu-page__department"
          :class="{ 'is-active': department.slug === departmentSlug }"
          type="button"
          @click="goToDepartment(department.slug)"
        >
          <strong>{{ getInitial(department.shortcut || department.name) }}</strong>
          <span>{{ department.name }}</span>
        </button>
      </section>

      <section class="orders-menu-page__summary" aria-label="Podsumowanie zamówień">
        <div>
          <ClipboardList :size="19" />
          <span>Aktywne</span>
          <strong>{{ activeOrders.length }}</strong>
        </div>
        <div>
          <CopyCheck :size="19" />
          <span>Średni postęp</span>
          <strong>{{ overallProgressPercent }}%</strong>
        </div>
        <div>
          <CalendarClock :size="19" />
          <span>Po terminie</span>
          <strong>{{ lateOrdersCount }}</strong>
        </div>
      </section>

      <section class="orders-menu-page__filters">
        <div
          class="orders-menu-page__segments"
          aria-label="Rodzaj zamówienia"
          data-tour="orders-type"
        >
          <button type="button" :class="{ 'is-active': selectedSegment === 'all' }" @click="selectedSegment = 'all'">Wszystkie</button>
          <button type="button" :class="{ 'is-active': selectedSegment === 'standard' }" @click="selectedSegment = 'standard'">Standardowe</button>
          <button type="button" :class="{ 'is-active': selectedSegment === 'small' }" @click="selectedSegment = 'small'">{{ warehouseOrderTypeLabel(warehouseOrderTypes.small) }}</button>
          <button type="button" :class="{ 'is-active': selectedSegment === 'internal' }" @click="selectedSegment = 'internal'">{{ warehouseOrderTypeLabel(warehouseOrderTypes.internal) }}</button>
        </div>
        <span class="orders-menu-page__search">
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po zamówieniu, firmie, SKU lub modelu" />
        </span>

        <Select
          v-model="selectedCompany"
          :options="companyOptions"
          placeholder="Firma"
          :show-clear="Boolean(selectedCompany)"
          data-tour="orders-company"
        />

        <Select
          v-model="selectedStatus"
          :options="statusOptions"
          option-label="label"
          option-value="value"
          placeholder="Status"
          :show-clear="Boolean(selectedStatus)"
          data-tour="orders-status"
        />
      </section>

      <section class="orders-menu-page__table-wrap">
        <div v-if="isPageLoadingVisible" class="orders-menu-page__state">
          <ProgressSpinner />
          <span>Ładuję zamówienia...</span>
        </div>

        <div v-else-if="filteredOrders.length === 0" class="orders-menu-page__state">
          <ClipboardList :size="44" />
          <strong>Brak zamówień</strong>
          <span>Nie ma aktywnych pozycji dla wybranych filtrów.</span>
        </div>

        <OrdersMenuTable
          v-else
          :orders="filteredOrders"
          :items-by-order="itemsByOrder"
          :unread-counts="unreadCounts"
          :can-use-chat="canUseChat"
          :can-edit-orders="canEditOrders"
          :can-delete-orders="canDeleteOrders"
          :show-status-details="showStatusDetails"
          @edit="openEditDialog"
          @delete="confirmDeleteOrder"
          @chat="openChat"
        />
      </section>
    </template>

    <Dialog
      v-model:visible="formDialogVisible"
      modal
      :draggable="false"
      :style="{ width: 'min(560px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>Edytuj termin i uwagi</strong>
      </template>

      <form class="orders-menu-page__form" @submit.prevent="saveOrder">
        <Message v-if="formError" severity="error">{{ formError }}</Message>

        <label>
          <span>Termin</span>
          <DatePicker
            v-model="form.dateTo"
            date-format="dd.mm.yy"
            show-icon
            icon-display="input"
            placeholder="Wybierz termin"
          />
        </label>

        <label>
          <span>Uwagi</span>
          <Textarea v-model="form.notes" rows="4" auto-resize placeholder="Uwagi do zamówienia" />
        </label>

        <div class="orders-menu-page__form-actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="formDialogVisible = false"
          />
          <Button type="submit" label="Zapisz" :loading="isSavingOrder" />
        </div>
      </form>
    </Dialog>

    <OrderDuplicatesDialog
      v-model:visible="duplicateDialogVisible"
      :orders="activeOrders"
      :items-by-order="itemsByOrder"
    />

    <OrderChatDialog
      v-model:visible="chatVisible"
      :order-id="chatOrder ? String(chatOrder.id) : null"
      :order-name="chatTitle"
      :department-name="currentDepartment?.name ?? ''"
      @read="clearUnread"
    />
  </main>
</template>

<style scoped>
.orders-menu-page {
  display: grid;
  gap: 18px;
}

.orders-menu-page__toolbar {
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

.orders-menu-page__title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.orders-menu-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.orders-menu-page__title h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.orders-menu-page__title p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.orders-menu-page__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.orders-menu-page__departments {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.orders-menu-page__department {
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

.orders-menu-page__department strong {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--color-neutral-100);
  color: var(--app-primary);
}

.orders-menu-page__department.is-active {
  border-color: rgba(18, 31, 104, 0.24);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.orders-menu-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.orders-menu-page__summary div {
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

.orders-menu-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.orders-menu-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}

.orders-menu-page__filters {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(170px, 240px) minmax(170px, 240px);
  gap: 10px;
}

.orders-menu-page__segments {
  display: flex;
  gap: 6px;
  grid-column: 1 / -1;
  flex-wrap: wrap;
}

.orders-menu-page__segments button {
  border: 1px solid var(--app-border);
  border-radius: 999px;
  padding: 7px 11px;
  background: var(--color-white);
  color: var(--app-text-muted);
  cursor: pointer;
  font-size: 0.78rem;
  font-weight: 850;
}

.orders-menu-page__segments button.is-active {
  border-color: var(--app-primary);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.orders-menu-page__search {
  position: relative;
  display: flex;
  align-items: center;
}

.orders-menu-page__search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.orders-menu-page__search :deep(input) {
  width: 100%;
  padding-left: 38px;
}

.orders-menu-page__table-wrap {
  overflow: hidden;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.07);
}

.orders-menu-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.orders-menu-page__state strong {
  color: var(--app-text);
  font-weight: 950;
}

.orders-menu-page__form {
  display: grid;
  gap: 14px;
}

.orders-menu-page__form label {
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.orders-menu-page__form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 980px) {
  .orders-menu-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .orders-menu-page__actions {
    justify-content: flex-start;
  }

  .orders-menu-page__filters,
  .orders-menu-page__summary {
    grid-template-columns: 1fr;
  }

  .orders-menu-page__table-wrap {
    overflow-x: auto;
  }

  .orders-menu-page__table-wrap :deep(.orders-table) {
    min-width: 920px;
  }
}

@media (max-width: 1200px) {
  .orders-menu-page__status-details-button {
    display: none;
  }
}

@media (max-width: 640px) {
  .orders-menu-page__departments {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    overflow: visible;
  }

  .orders-menu-page__department {
    width: 100%;
    min-width: 0;
  }

  .orders-menu-page__title {
    align-items: flex-start;
  }

  .orders-menu-page__title-mark {
    width: 46px;
    height: 46px;
  }
}
</style>
