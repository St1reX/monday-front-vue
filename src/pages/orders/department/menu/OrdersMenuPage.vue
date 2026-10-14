<script setup lang="ts">
import {
  CalendarClock,
  ClipboardList,
  CopyCheck,
  FilterX,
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
import Textarea from 'primevue/textarea'

import { warehouseOrderTypeLabel, warehouseOrderTypes } from '@/constants/warehouse/warehouseWorkflow.const'
import { useOrdersMenuPage } from './composables/useOrdersMenuPage'
import OrderChatDialog from './components/OrderChatDialog.vue'
import OrderDuplicatesDialog from './components/OrderDuplicatesDialog.vue'
import OrdersMenuTable from './components/OrdersMenuTable.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import DepartmentPicker from '@/components/layout/DepartmentPicker.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'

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
  clearFilters,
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

const orderTypeOptions = [
  { label: 'Wszystkie typy', value: 'all' },
  { label: 'Standardowe', value: 'standard' },
  { label: warehouseOrderTypeLabel(warehouseOrderTypes.small), value: 'small' },
  { label: warehouseOrderTypeLabel(warehouseOrderTypes.internal), value: 'internal' },
]
</script>

<template>
  <main class="orders-menu-page">
    <AppPageHeader
      eyebrow="Zamówienia"
      :title="currentDepartment?.name ?? 'Dział'"
      description="Aktywne zamówienia produkcyjne, postęp, terminy i rozmowy zespołu."
      :icon="ClipboardList"
    >
      <template #actions>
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
      </template>
    </AppPageHeader>

    <Message v-if="!isPageLoadingVisible && !requestedDepartmentExists" severity="error">
      Nie znaleziono działu „{{ departmentSlug }}”.
    </Message>

    <Message v-else-if="!isPageLoadingVisible && !canUseDepartment" severity="warn">
      Nie masz dostępu do tego działu.
    </Message>

    <template v-else>
      <DepartmentPicker
        :departments="accessibleDepartments"
        :selected-slug="departmentSlug"
        data-tour="orders-department"
        @select="goToDepartment"
      />

      <AppStatistics
        aria-label="Podsumowanie zamówień"
        :items="[
          { icon: ClipboardList, label: 'Aktywne', value: activeOrders.length },
          { icon: CopyCheck, label: 'Średni postęp', value: `${overallProgressPercent}%` },
          { icon: CalendarClock, label: 'Po terminie', value: lateOrdersCount, attention: lateOrdersCount > 0 },
        ]"
      />

      <section class="orders-menu-page__filters">
        <span class="orders-menu-page__search">
          <Search :size="17" />
          <InputText v-model="search" placeholder="Szukaj po zamówieniu, firmie, SKU lub modelu" />
        </span>

        <Select
          v-model="selectedSegment"
          :options="orderTypeOptions"
          option-label="label"
          option-value="value"
          aria-label="Typ zamówienia"
          placeholder="Typ zamówienia"
          data-tour="orders-type"
        />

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

        <Button
          type="button"
          class="orders-menu-page__clear-filters"
          severity="secondary"
          outlined
          label="Wyczyść"
          @click="clearFilters"
        >
          <FilterX :size="17" />
        </Button>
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

.orders-menu-page__filters {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(280px, 1fr) repeat(3, minmax(150px, 220px)) auto;
  gap: 10px;
}

.orders-menu-page__search {
  position: relative;
  display: flex;
  align-items: center;
  height: 38px;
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

.orders-menu-page__filters :deep(.p-inputtext),
.orders-menu-page__filters :deep(.p-select),
.orders-menu-page__clear-filters {
  height: 38px;
  min-height: 38px;
}

.orders-menu-page__filters :deep(.p-inputtext),
.orders-menu-page__filters :deep(.p-select-label),
.orders-menu-page__clear-filters :deep(.p-button-label) {
  line-height: 1;
}

.orders-menu-page__filters :deep(.p-select-label) {
  display: flex;
  align-items: center;
  padding-top: 0;
  padding-bottom: 0;
}

.orders-menu-page__clear-filters {
  align-self: center;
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

@media (max-width: 1240px) {
  .orders-menu-page__filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .orders-menu-page__table-wrap {
    overflow-x: auto;
  }

  .orders-menu-page__table-wrap :deep(.orders-table) {
    min-width: 920px;
  }
}

@media (max-width: 720px) {
  .orders-menu-page__filters {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1200px) {
  .orders-menu-page__status-details-button {
    display: none;
  }
}

</style>
