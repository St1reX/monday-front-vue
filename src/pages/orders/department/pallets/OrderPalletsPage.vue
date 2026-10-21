<script setup lang="ts">
import { ref, watch } from 'vue'
import { Boxes, Plus, RefreshCw } from '@lucide/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import { useRoute } from 'vue-router'

import BlockingActionDialog from '@/components/common/BlockingActionDialog.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import OrderPalletDocumentsDialog from './components/OrderPalletDocumentsDialog.vue'
import OrderPalletFormDialog from './components/OrderPalletFormDialog.vue'
import OrderPalletsTable from './components/OrderPalletsTable.vue'
import OrderPalletWorkspaceDialog from './components/OrderPalletWorkspaceDialog.vue'
import { useOrderPalletsPage } from './composables/useOrderPalletsPage'
import { usePalletDocuments } from './composables/usePalletDocuments'
import type { Pallet } from '@/types/orders/responses/orders.response.types'

const documentsDialogVisible = ref(false)
const documentPallet = ref<Pallet | null>(null)
const { printPackingList, printPalletLabel } = usePalletDocuments()
const route = useRoute()
const openedPalletQuery = ref<string | null>(null)
const openedCreateQuery = ref(false)

const {
  canManagePallets,
  canWritePallets,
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

function openAddDialogFromUrl(): void {
  if (route.query.create !== 'true') {
    openedCreateQuery.value = false
    return
  }
  if (!order.value || !canWritePallets.value || isOrderLocked.value || openedCreateQuery.value) return

  openedCreateQuery.value = true
  openAddDialog()
}

watch(
  [pallets, () => route.query.pallet],
  () => openPalletFromUrl(),
  { immediate: true },
)

watch(
  [order, canWritePallets, isOrderLocked, () => route.query.create],
  () => openAddDialogFromUrl(),
  { immediate: true },
)
</script>

<template>
  <main class="order-pallets-page">
    <AppPageHeader
      data-tour="order-pallets-header"
      :eyebrow="order?.department.name ?? 'Palety'"
      title="Palety zamówienia"
      :description="order?.name || `Zamówienie #${order?.id ?? ''}`"
      :icon="Boxes"
    >
      <template #actions>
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
          v-if="canWritePallets && !isOrderLocked"
          type="button"
          label="Dodaj paletę"
          data-tour="order-pallets-add"
          @click="openAddDialog"
        >
          <Plus :size="18" />
        </Button>
      </template>
    </AppPageHeader>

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
        :can-write-pallets="canWritePallets"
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

.order-pallets-page__summary > div {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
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
  .order-pallets-page__summary {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
