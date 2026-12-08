<script setup lang="ts">
import { ref, watch } from 'vue'
import { Boxes, Package, Plus, RefreshCw, Weight } from '@lucide/vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import { useRoute } from 'vue-router'

import BlockingActionDialog from '@/components/common/BlockingActionDialog.vue'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'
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
  isLoadingPalletOwners,
  isSaving,
  isWorkspaceParametersReadonly,
  isWorkspaceReadonly,
  loadImportablePallets,
  loadPalletOwners,
  loadPageData,
  markPalletReady,
  openAddDialog,
  openEditDialog,
  order,
  palletReadyCandidate,
  palletReadyConfirmed,
  palletReadyDialogVisible,
  palletReadyErrors,
  palletOwnerOptions,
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
  if (order.value && documentPallet.value) {
    printPackingList(order.value, documentPallet.value, summary.value.orderWeight)
  }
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
      <AppStatistics
        data-tour="order-pallets-summary"
        aria-label="Podsumowanie palet"
        :items="[
          { icon: Boxes, label: 'Palety', value: summary.count },
          { icon: Weight, label: 'Waga zamówienia', value: `${summary.orderWeight.toFixed(2)} kg` },
          { icon: Package, label: 'Ilość na paletach', value: `${summary.quantity} szt.` },
          { icon: Weight, label: 'Waga palet', value: `${summary.weight.toFixed(2)} kg` },
        ]"
      />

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
      :is-loading-pallet-owners="isLoadingPalletOwners"
      :is-saving="isSaving"
      :type-options="typeOptions"
      :pallet-owner-options="palletOwnerOptions"
      @import-pallet="importPallet"
      @load-importable-pallets="loadImportablePallets"
      @load-pallet-owners="loadPalletOwners"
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
      eyebrow="Zatwierdzenie do odbioru"
      :title="`${palletReadyCandidate?.name ?? 'Paleta'} będzie oczekiwać na kierowcę`"
      confirm-label="Zatwierdź paletę"
      confirmation-label="Potwierdzam, że paleta jest sprawdzona, a wszystkie pozycje mają status końcowy."
      :warnings="[
        'Po kliknięciu nie da się już edytować danych tej palety.',
        'Nie da się przenosić ani zmieniać pozycji przypisanych do tej palety.',
        'Wszystkie pozycje muszą mieć status końcowy, aby zgłosić paletę do odbioru.',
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

.order-pallets-page__state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

</style>
