<script setup lang="ts">
import { ref, watch } from 'vue'
import { Boxes, Plus, RefreshCw } from '@lucide/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import { useRoute } from 'vue-router'

import BlockingActionDialog from '@/components/common/BlockingActionDialog.vue'
import OrderPalletDocumentsDialog from './components/OrderPalletDocumentsDialog.vue'
import OrderPalletFormDialog from './components/OrderPalletFormDialog.vue'
import OrderPalletsTable from './components/OrderPalletsTable.vue'
import OrderPalletWorkspaceDialog from './components/OrderPalletWorkspaceDialog.vue'
import { useOrderPalletsPage } from './composables/useOrderPalletsPage'
import { usePalletDocuments } from './composables/usePalletDocuments'
import { getDepartmentBadgeStyle } from '@/constants/departments'
import type { Pallet } from '@/types/orders/responses/orders.response.types'

const documentsDialogVisible = ref(false)
const documentPallet = ref<Pallet | null>(null)
const { printPackingList, printPalletLabel } = usePalletDocuments()
const route = useRoute()
const openedPalletQuery = ref<string | null>(null)

const {
  canManagePallets,
  confirmDeletePallet,
  confirmPalletReady,
  dialogVisible,
  form,
  formError,
  importablePalletOptions,
  importPallet,
  importPalletId,
  isPageLoadingVisible,
  isOrderLocked,
  isLoadingImportablePallets,
  isSaving,
  isWorkspaceParametersReadonly,
  isWorkspaceReadonly,
  loadImportablePallets,
  loadPageData,
  markPalletReady,
  openAddDialog,
  openEditDialog,
  order,
  palletReadyCandidate,
  palletReadyConfirmed,
  palletReadyDialogVisible,
  palletReadyErrors,
  pallets,
  savePallet,
  saveWorkspacePalletItems,
  saveWorkspacePalletParams,
  summary,
  typeOptions,
  workspaceDialogVisible,
  workspaceError,
  workspacePallet,
} = useOrderPalletsPage()

function openDocumentsDialog(pallet: Pallet): void {
  documentPallet.value = pallet
  documentsDialogVisible.value = true
}

function printSelectedPackingList(): void {
  if (order.value && documentPallet.value) printPackingList(order.value, documentPallet.value)
}

function printSelectedPalletLabel(): void {
  if (order.value && documentPallet.value) printPalletLabel(order.value, documentPallet.value)
}

function openPalletFromUrl(): void {
  const palletName = typeof route.query.pallet === 'string' ? route.query.pallet.trim() : ''
  if (!palletName) {
    openedPalletQuery.value = null
    return
  }
  if (openedPalletQuery.value === palletName) return

  const pallet = pallets.value.find((candidate) => candidate.name === palletName)
  if (!pallet) return

  openedPalletQuery.value = palletName
  openEditDialog(pallet)
}

watch(
  [pallets, () => route.query.pallet],
  () => openPalletFromUrl(),
  { immediate: true },
)
</script>

<template>
  <main class="order-pallets-page">
    <section class="order-pallets-page__toolbar" data-tour="order-pallets-header">
      <div class="order-pallets-page__title">
        <span><Boxes :size="23" /></span>
        <div>
          <Tag
            :value="order?.department.name ?? 'Palety'"
            :style="getDepartmentBadgeStyle(order?.department.slug)"
          />
          <h1>Palety zamówienia</h1>
          <p>{{ order?.name || `Zamówienie #${order?.id ?? ''}` }}</p>
        </div>
      </div>

      <div class="order-pallets-page__actions">
        <Button
          type="button"
          severity="secondary"
          outlined
          title="Odśwież"
          aria-label="Odśwież"
          @click="loadPageData"
        >
          <RefreshCw :size="18" />
        </Button>
        <Button
          v-if="!isOrderLocked"
          type="button"
          label="Dodaj paletę"
          data-tour="order-pallets-add"
          @click="openAddDialog"
        >
          <Plus :size="18" />
        </Button>
      </div>
    </section>

    <div v-if="isPageLoadingVisible" class="order-pallets-page__state">
      <ProgressSpinner />
      <span>Ładuję palety...</span>
    </div>

    <Message v-else-if="!order" severity="error"> Nie znaleziono zamówienia. </Message>

    <template v-else>
      <section class="order-pallets-page__summary" data-tour="order-pallets-summary">
        <div>
          <span>Palety</span>
          <strong>{{ summary.count }}</strong>
        </div>
        <div>
          <span>Waga zamówienia</span>
          <strong>{{ summary.orderWeight.toFixed(2) }} kg</strong>
        </div>
        <div>
          <span>Ilość</span>
          <strong>{{ summary.quantity }} szt.</strong>
        </div>
        <div>
          <span>Waga</span>
          <strong>{{ summary.weight.toFixed(2) }} kg</strong>
        </div>
      </section>

      <OrderPalletsTable
        :can-manage-pallets="canManagePallets"
        :department-id="order.departmentId"
        :is-order-locked="isOrderLocked"
        :pallets="pallets"
        @delete="confirmDeletePallet"
        @edit="openEditDialog"
        @documents="openDocumentsDialog"
        @ready="confirmPalletReady"
      />
    </template>

    <OrderPalletFormDialog
      v-model:visible="dialogVisible"
      :error="formError"
      :form="form"
      v-model:import-pallet-id="importPalletId"
      :importable-pallet-options="importablePalletOptions"
      :is-loading-importable-pallets="isLoadingImportablePallets"
      :is-saving="isSaving"
      :type-options="typeOptions"
      @import-pallet="importPallet"
      @load-importable-pallets="loadImportablePallets"
      @save="savePallet"
    />

    <OrderPalletDocumentsDialog
      v-model:visible="documentsDialogVisible"
      :pallet="documentPallet"
      @packing-list="printSelectedPackingList"
      @pallet-label="printSelectedPalletLabel"
    />

    <OrderPalletWorkspaceDialog
      v-if="order"
      v-model:visible="workspaceDialogVisible"
      :error="workspaceError"
      :is-saving="isSaving"
      :order="order"
      :order-locked="isOrderLocked"
      :pallet="workspacePallet"
      :parameters-readonly="isWorkspaceParametersReadonly"
      :readonly="isWorkspaceReadonly"
      :type-options="typeOptions"
      @save-items="saveWorkspacePalletItems"
      @save-params="saveWorkspacePalletParams"
    />

    <BlockingActionDialog
      v-model:visible="palletReadyDialogVisible"
      v-model:confirmed="palletReadyConfirmed"
      eyebrow="Uwaga: to zakończy paletę"
      :title="`${palletReadyCandidate?.name ?? 'Paleta'} zostanie ukończona`"
      confirm-label="Zakończ paletę"
      confirmation-label="Potwierdzam, że paleta jest sprawdzona, a wszystkie pozycje mają status końcowy."
      :warnings="[
        'Po kliknięciu nie da się już edytować danych tej palety.',
        'Nie da się przenosić ani zmieniać pozycji przypisanych do tej palety.',
        'Backend odrzuci ukończenie, jeśli jakakolwiek pozycja nie ma statusu końcowego.',
      ]"
      :errors="palletReadyErrors"
      :is-loading="isSaving"
      @confirm="markPalletReady"
    />
  </main>
</template>

<style scoped>
.order-pallets-page {
  display: grid;
  gap: 16px;
}

.order-pallets-page__toolbar,
.order-pallets-page__summary > div {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}

.order-pallets-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
}

.order-pallets-page__title {
  display: flex;
  align-items: center;
  gap: 13px;
}

.order-pallets-page__title > span {
  width: 50px;
  height: 50px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.order-pallets-page__title h1 {
  margin: 7px 0 0;
  color: var(--app-text);
  font-size: 1.65rem;
  font-weight: 950;
}

.order-pallets-page__title p {
  margin: 4px 0 0;
  color: var(--app-text-muted);
  font-weight: 750;
}

.order-pallets-page__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.order-pallets-page__summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.order-pallets-page__summary > div {
  min-height: 76px;
  display: grid;
  gap: 4px;
  padding: 13px;
}

.order-pallets-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallets-page__summary strong {
  color: var(--app-text);
  font-size: 1.15rem;
  font-weight: 950;
}

.order-pallets-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

@media (max-width: 920px) {
  .order-pallets-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-pallets-page__summary {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
