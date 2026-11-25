<script setup lang="ts">
import {
  Boxes,
  CheckCircle2,
  CircleAlert,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  Weight,
} from '@lucide/vue'
import { computed, ref } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { contractorCouriers } from '@/constants/contractors/contractorCouriers.const'
import { warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { warehouseAccess } from '@/constants/access'
import WarehouseContainerItems from './components/WarehouseContainerItems.vue'
import { useWarehouseOrderContainersData } from './composables/useWarehouseOrderContainersData'
import type {
  WarehouseContainerItem,
  WarehousePackage,
  WarehousePallet,
} from '@/types/warehouse/responses/warehouse.response.types'
import {
  getPalletConstructionWeight,
  palletTypes,
  type PalletType,
} from '@/constants/pallets/pallets.const'
import { useWarehouseOrderSocket } from '../sockets/useWarehouseOrderSocket'


const toast = useAppToast()
const confirm = useAppConfirm()
const isSaving = ref(false)
const isGeneratingPackageLabel = ref(false)
const actionDialogVisible = ref(false)
const editDialogVisible = ref(false)
const assignmentDialogVisible = ref(false)
const isPrintingPackageLabel = ref(false)
const containerWeight = ref<number | null>(null)
const palletType = ref<PalletType>(palletTypes.crate)
const palletStatus = ref<string | null>(null)
const departmentOrderId = ref<number | null>(null)
const itemSearch = ref('')
const warehousePrintClients = ref<Array<{ id: number; name: string }>>([])
const selectedPrintClientId = ref<number | null>(null)
const { canAccess } = useRequireAccess()
const canWriteWarehouse = computed(() => canAccess(warehouseAccess.write))
const {
  canManageContainers,
  containerManagementMessage,
  containerLabel,
  containers,
  isInternalOrder,
  isLoading,
  isPackages,
  loadPageData,
  order,
  orderId,
  packages,
  pallets,
  palletStatuses,
  refreshContainers,
  selected,
  selectedId,
  statusStyle,
  summary,
} = useWarehouseOrderContainersData()
useWarehouseOrderSocket({
  page: 'warehouse-order-containers',
  warehouseOrderId: orderId,
  refresh: () => refreshContainers(),
})
const departmentOrderOptions = computed(() => {
  const assignedOrderIds = new Set(
    isPackages.value || !selected.value
      ? []
      : (selected.value as WarehousePallet).assignments.map((assignment) => assignment.orderId),
  )

  return (order.value?.departmentProgress ?? [])
    .filter((departmentOrder) => !assignedOrderIds.has(departmentOrder.orderId))
    .map((departmentOrder) => ({
    label: `${departmentOrder.department.name} — ${departmentOrder.orderName ?? `Zamówienie #${departmentOrder.orderId}`}`,
    value: departmentOrder.orderId,
    }))
})
const canReprintPackageLabel = computed(() =>
  canWriteWarehouse.value && isPackages.value
  && order.value?.status.code === warehouseOrderStatusCodes.waitingForTransport
  && Boolean((selected.value as WarehousePackage | null)?.labelPath),
)
const canOpenActions = computed(() => canManageContainers.value || canReprintPackageLabel.value)
const selectedPackageTrackingUrl = computed(() => {
  if (!isPackages.value || !selected.value) return null
  const shipmentPackage = selected.value as WarehousePackage
  const trackingNumber = shipmentPackage.trackingNumber?.trim()
  if (!trackingNumber) return null

  switch (shipmentPackage.labelProvider) {
    case contractorCouriers.gls:
      return `https://gls-group.com/PL/pl/sledzenie-paczek/?match=${encodeURIComponent(trackingNumber)}`
    case contractorCouriers.inpost:
      return `https://inpost.pl/sledzenie-przesylek?number=${encodeURIComponent(trackingNumber)}`
    default:
      return null
  }
})
const canManageContainerItems = computed(() =>
  canManageContainers.value && Boolean(selected.value) &&
  (isPackages.value || !(selected.value as WarehousePallet).locked),
)
const palletAssignments = computed(() => {
  if (!selected.value || isPackages.value) return []
  const assignments = (selected.value as WarehousePallet).assignments
  return assignments.map((assignment) => ({
    ...assignment,
    order: order.value?.departmentProgress.find(
      (departmentOrder) => departmentOrder.orderId === assignment.orderId,
    ),
  }))
})

async function addContainer(): Promise<void> {
  isSaving.value = true
  try {
    const saved = isPackages.value
      ? await warehouseApiClient.addPackage(orderId.value, { name: `P${String(containers.value.length + 1).padStart(2, '0')}` })
      : await warehouseApiClient.addPallet(orderId.value, { type: palletTypes.crate })
    await refreshContainers(saved.id)
    toast.success(isPackages.value ? 'Dodano paczkę' : 'Dodano paletę', saved.name)
  } finally {
    isSaving.value = false
  }
}

async function openActions(): Promise<void> {
  if (!selected.value || !canOpenActions.value) return

  if (canReprintPackageLabel.value) {
    warehousePrintClients.value = await warehouseApiClient.getPackagePrintClients(orderId.value)
    selectedPrintClientId.value = null
  }

  actionDialogVisible.value = true
}
function updateActionDialogVisibility(visible: boolean): void {
  if (!isGeneratingPackageLabel.value && !isPrintingPackageLabel.value) actionDialogVisible.value = visible
}
function openEdit(): void {
  if (!selected.value || !canManageContainers.value) return
  containerWeight.value = isPackages.value
    ? (selected.value as WarehousePackage).weightKg
    : (selected.value as WarehousePallet).manualWeightKg
  palletType.value = (selected.value as WarehousePallet).type ?? palletTypes.crate
  palletStatus.value = isPackages.value ? null : selected.value.status.code
  actionDialogVisible.value = false
  editDialogVisible.value = true
}
function openAssignments(): void {
  if (!selected.value || isPackages.value) return
  actionDialogVisible.value = false
  departmentOrderId.value = null
  assignmentDialogVisible.value = true
}
async function assignPallet(): Promise<void> {
  if (!selected.value || !departmentOrderId.value) return
  isSaving.value = true
  try {
    const saved = await warehouseApiClient.assignPalletToDepartmentOrder(
      orderId.value,
      selected.value.id,
      departmentOrderId.value,
    )
    pallets.value = pallets.value.map((item) => (item.id === saved.id ? saved : item))
    departmentOrderId.value = null
    toast.success('Paleta przypisana')
  } finally {
    isSaving.value = false
  }
}
async function removePalletAssignment(departmentOrderId: number): Promise<void> {
  if (!selected.value) return
  isSaving.value = true
  try {
    const saved = await warehouseApiClient.removePalletDepartmentOrderAssignment(
      orderId.value,
      selected.value.id,
      departmentOrderId,
    )
    pallets.value = pallets.value.map((item) => (item.id === saved.id ? saved : item))
    toast.success('Przypisanie usunięte')
  } finally {
    isSaving.value = false
  }
}
async function saveContainer(): Promise<void> {
  if (!selected.value || !canManageContainers.value || isSaving.value) return
  if (!isPackages.value && !palletStatus.value) return
  isSaving.value = true
  try {
    const saved = isPackages.value
      ? await warehouseApiClient.patchPackage(orderId.value, selected.value.id, {
          weightKg: containerWeight.value,
        })
      : await warehouseApiClient.patchPallet(orderId.value, selected.value.id, {
          type: palletType.value,
          manualWeightKg: containerWeight.value,
          status: palletStatus.value ?? undefined,
        })
    if (isPackages.value)
      packages.value = packages.value.map((item) =>
        item.id === saved.id ? (saved as WarehousePackage) : item,
      )
    else
      pallets.value = pallets.value.map((item) =>
        item.id === saved.id ? (saved as WarehousePallet) : item,
      )
    editDialogVisible.value = false
    toast.success('Dane zapisane', saved.name)
  } finally {
    isSaving.value = false
  }
}
async function generatePackageLabel(): Promise<void> {
  if (!selected.value || !isPackages.value) return
  isGeneratingPackageLabel.value = true
  try {
    const saved = await warehouseApiClient.generatePackageLabel(orderId.value, selected.value.id)
    packages.value = packages.value.map((item) => (item.id === saved.id ? saved : item))
    actionDialogVisible.value = false
    toast.success('Wygenerowano etykietę', saved.name)
  } finally {
    isGeneratingPackageLabel.value = false
  }
}
async function printPackageLabel(): Promise<void> {
  if (!selected.value || !isPackages.value || !selectedPrintClientId.value) return
  isPrintingPackageLabel.value = true
  try {
    const result = await warehouseApiClient.printPackageLabel(
      orderId.value,
      selected.value.id,
      selectedPrintClientId.value,
    )
    packages.value = packages.value.map((item) =>
      item.id === result.package.id ? result.package : item,
    )
    actionDialogVisible.value = false
    toast.success('Utworzono zadanie druku', `Etykieta ${result.package.name} trafiła do kolejki.`)
  } finally {
    isPrintingPackageLabel.value = false
  }
}
function deleteContainer(): void {
  const current = selected.value
  if (!current) return
  confirm.require({
    header: `Usunąć ${isPackages.value ? 'paczkę' : 'paletę'}?`,
    message: `Czy na pewno usunąć ${current.name}?`,
    acceptLabel: 'Usuń',
    accept: async () => {
      if (isPackages.value) {
        await warehouseApiClient.deletePackage(orderId.value, current.id)
        packages.value = packages.value.filter((item) => item.id !== current.id)
      } else {
        await warehouseApiClient.deletePallet(orderId.value, current.id)
        pallets.value = pallets.value.filter((item) => item.id !== current.id)
      }
      selectedId.value = containers.value[0]?.id ?? null
      actionDialogVisible.value = false
      toast.success('Usunięto', current.name)
    },
  })
}
async function moveItem(item: WarehouseContainerItem, add: boolean): Promise<void> {
  if (!selected.value || !canManageContainerItems.value || isSaving.value) return
  const itemId = !add && order.value?.status.code === warehouseOrderStatusCodes.inProductionShortages
    ? item.sourceWarehouseOrderItemId
    : item.id
  if (itemId === null) {
    toast.error('Nie znaleziono pozycji magazynowej', 'Pozycja przekazana do produkcji nie ma powiązania z magazynem.')
    return
  }
  isSaving.value = true
  try {
    if (isPackages.value)
      await (add
        ? warehouseApiClient.addPackageItem(orderId.value, selected.value.id, item.id)
        : warehouseApiClient.removePackageItem(orderId.value, selected.value.id, item.id))
    else
      await (add
        ? warehouseApiClient.addPalletItem(orderId.value, selected.value.id, itemId)
        : warehouseApiClient.removePalletItem(orderId.value, selected.value.id, itemId))
    await refreshContainers(selected.value.id)
    toast.success(
      add ? 'Pozycja przypisana' : 'Pozycja usunięta',
      `${itemLabel(item)} ${add ? `trafiła do ${isPackages.value ? 'paczki' : 'palety'}` : `została usunięta z ${isPackages.value ? 'paczki' : 'palety'}`}.`,
    )
  } finally {
    isSaving.value = false
  }
}
function itemLabel(item: WarehouseContainerItem): string {
  return item.product?.skuCode ?? item.skuCode ?? `Pozycja #${item.id}`
}
function palletConstructionWeight(pallet: WarehousePallet): number {
  return getPalletConstructionWeight(pallet.type)
}
</script>

<template>
  <main class="warehouse-containers-page">
    <section class="warehouse-containers-page__toolbar">
      <div class="warehouse-containers-page__title">
        <span class="warehouse-containers-page__title-mark">
          <component :is="isPackages ? Package : Boxes" :size="25" />
        </span>
        <div>
          <span class="warehouse-containers-page__eyebrow">Magazyn · pakowanie</span>
          <h1>{{ isPackages ? 'Paczki zamówienia' : 'Palety zamówienia' }}</h1>
          <p>{{ order?.company || `Zamówienie ${order?.orderNumber ?? ''}` }}</p>
        </div>
      </div>
      <div>
        <Button severity="secondary" outlined title="Odśwież" @click="loadPageData"
          ><RefreshCw :size="18"
        /></Button>
      </div>
    </section>
    <div v-if="isLoading" class="warehouse-containers-page__state">
      <ProgressSpinner /><span>Ładuję pakowanie...</span>
    </div>
    <Message v-else-if="!order" severity="error">Nie znaleziono zamówienia.</Message>
    <Message v-else-if="isInternalOrder" severity="info">
      Zamówienie wewnętrzne nie korzysta z paczek ani palet.
    </Message>
    <template v-else>
      <section class="warehouse-containers-page__summary">
        <article>
          <CheckCircle2 :size="22" />
          <div>
            <strong>{{ summary.ready }} / {{ summary.total }}</strong
            ><span>Gotowe</span>
          </div>
        </article>
        <article>
          <Weight :size="22" />
          <div>
            <strong>{{ summary.weight.toFixed(2) }} kg</strong><span>Waga razem</span>
          </div>
        </article>
        <article>
          <Boxes :size="22" />
          <div>
            <strong>{{ summary.departmentOrders }}</strong
            ><span>Zamówienia działowe</span>
          </div>
        </article>
        <article>
          <Package :size="22" />
          <div>
            <strong>{{ summary.total }}</strong
            ><span>{{ isPackages ? 'Paczki' : 'Palety' }}</span>
          </div>
        </article>
      </section>
      <Message v-if="containerManagementMessage" severity="info">
        {{ containerManagementMessage }}
      </Message>
      <section class="warehouse-containers-page__layout">
        <aside class="warehouse-containers-page__panel warehouse-containers-page__sidebar">
          <header>
            <div>
              <h2>{{ isPackages ? 'Paczki' : 'Palety' }}</h2>
              <p>Dodaj i wybierz kontener.</p>
            </div>
            <Button :disabled="isSaving || !canManageContainers" title="Dodaj" @click="addContainer"
              ><Plus :size="18"
            /></Button>
          </header>
          <div class="warehouse-containers-page__container-list">
            <button
              v-for="container in containers"
              :key="container.id"
              type="button"
              :class="{ 'is-active': selectedId === container.id }"
              @click="selectedId = container.id"
            >
              <span class="warehouse-containers-page__container-icon">
                <component :is="isPackages ? Package : Boxes" :size="18" />
              </span>
              <span class="warehouse-containers-page__container-info"
                ><strong>{{ container.name }}</strong
                ><small
                  >{{ container.summary.quantity }} szt. ·
                  {{ container.summary.totalWeightKg.toFixed(2) }} kg</small
                ></span
              ><Tag :value="container.status.label" :style="statusStyle(container)" />
            </button>
            <p v-if="!containers.length">Brak {{ containerLabel }}.</p>
          </div>
        </aside>
        <section
          v-if="selected"
          class="warehouse-containers-page__panel warehouse-containers-page__details"
        >
          <header>
            <div>
              <span class="warehouse-containers-page__eyebrow">
                {{ isPackages ? 'Paczka' : 'Paleta' }}
              </span>
              <h2>{{ selected.name }}</h2>
              <p>{{ selected.summary.quantity }} szt. · {{ selected.status.label }}</p>
            </div>
            <Button label="Akcje" :disabled="!canOpenActions" @click="openActions" />
          </header>
          <div
            class="warehouse-containers-page__stats"
            :class="{ 'warehouse-containers-page__stats--package': isPackages }"
          >
            <template v-if="isPackages"
              ><article>
                <strong>{{ selected.ready ? 'Gotowa' : 'Niegotowa' }}</strong
                ><span>Status</span>
              </article>
              <article>
                <strong>Waga: {{ selected.summary.totalWeightKg.toFixed(2) }} kg</strong
                ><span>{{ selected.summary.isManualWeight ? 'ręczna' : 'wyliczona' }}</span>
              </article>
              <article>
                <strong>{{
                  (selected as WarehousePackage).labelPath ? 'Etykieta gotowa' : 'Brak etykiety'
                }}</strong
                ><span>Etykieta</span>
              </article>
              <article>
                <strong>
                  <a v-if="selectedPackageTrackingUrl" :href="selectedPackageTrackingUrl" target="_blank" rel="noopener noreferrer">
                    {{ (selected as WarehousePackage).trackingNumber }}
                  </a>
                  <template v-else>{{ (selected as WarehousePackage).trackingNumber || 'Brak' }}</template>
                </strong>
                <span>Numer śledzenia</span>
              </article></template
            >
            <template v-else
              ><article>
                <strong>{{ selected.summary.quantity }}</strong
                ><span>Sztuki</span>
              </article>
              <article>
                <strong>{{ palletConstructionWeight(selected as WarehousePallet).toFixed(2) }} kg</strong
                ><span>Konstrukcja</span>
              </article>
              <article>
                <strong>{{ selected.summary.productsWeightKg.toFixed(2) }} kg</strong
                ><span>Waga produktów</span>
              </article>
              <article>
                <strong
                  >{{ ((selected as WarehousePallet).manualWeightKg ?? 0).toFixed(2) }} kg</strong
                ><span>Waga ręczna</span>
              </article>
              <article>
                <strong>{{ selected.summary.totalWeightKg.toFixed(2) }} kg</strong
                ><span>Razem</span>
              </article></template
            >
          </div>
          <section
            v-if="isPackages && (selected as WarehousePackage).errors.length"
            class="warehouse-containers-page__package-errors"
          >
            <div class="warehouse-containers-page__package-errors-header">
              <span><CircleAlert :size="20" /></span>
              <div>
                <strong>Etykieta wymaga uwagi</strong>
                <p>Popraw dane i wygeneruj etykietę ponownie.</p>
              </div>
            </div>
            <div class="warehouse-containers-page__package-errors-list">
              <p v-for="(error, index) in (selected as WarehousePackage).errors" :key="index">
                {{ error }}
              </p>
            </div>
          </section>
          <WarehouseContainerItems
            v-model:search="itemSearch"
            :can-manage="canManageContainerItems"
            :is-packages="isPackages"
            :is-saving="isSaving"
            :order-status-code="order?.status.code"
            :selected="selected"
            @move="moveItem"
          />
        </section>
        <section v-else class="warehouse-containers-page__panel warehouse-containers-page__empty">
          <Boxes :size="38" /><strong
            >Wybierz lub dodaj {{ isPackages ? 'paczkę' : 'paletę' }}</strong
          >
        </section>
      </section>
    </template>
    <Dialog
      :visible="actionDialogVisible"
      modal
      :header="isGeneratingPackageLabel ? 'Generowanie etykiety' : isPrintingPackageLabel ? 'Tworzenie zadania druku' : 'Akcje'"
      :closable="!isGeneratingPackageLabel && !isPrintingPackageLabel"
      :close-on-escape="!isGeneratingPackageLabel && !isPrintingPackageLabel"
      :dismissable-mask="!isGeneratingPackageLabel && !isPrintingPackageLabel"
      :style="{ width: 'min(420px, 95vw)' }"
      @update:visible="updateActionDialogVisibility"
      ><div v-if="isGeneratingPackageLabel" class="warehouse-containers-page__label-generation">
        <ProgressSpinner :stroke-width="4" aria-label="Generowanie etykiety" />
        <strong>Generowanie etykiety</strong>
        <span>Trwa komunikacja z przewoźnikiem. Nie zamykaj tego okna.</span>
      </div>
      <div v-else class="warehouse-containers-page__action-dialog">
        <button v-if="isPackages && canManageContainers" type="button" @click="generatePackageLabel">
          <Package :size="18" /><span
            ><strong>Generuj etykietę</strong
            ><small>Utwórz etykietę przewozową dla paczki.</small></span
          >
        </button>
        <div v-if="isPackages && canReprintPackageLabel" class="warehouse-containers-page__print-label">
          <span
            ><strong>Drukuj etykietę</strong
            ><small>Utwórz nowe zadanie druku z istniejącej etykiety.</small></span
          >
          <Select
            v-model="selectedPrintClientId"
            :options="warehousePrintClients"
            option-label="name"
            option-value="id"
            placeholder="Wybierz klienta druku"
            filter
            fluid
          />
          <Button
            label="Utwórz zadanie druku"
            :disabled="!selectedPrintClientId"
            :loading="isPrintingPackageLabel"
            @click="printPackageLabel"
          />
          <Message v-if="!warehousePrintClients.length" severity="warn">
            Brak aktywnych klientów druku przypisanych do magazynu.
          </Message>
        </div>
        <button v-if="canManageContainers" type="button" @click="openEdit">
          <Pencil :size="18" /><span
            ><strong>Edytuj dane</strong
            ><small>Zmień ręczną wagę {{ isPackages ? 'paczki' : 'palety' }}<template v-if="!isPackages">, typ konstrukcji oraz status palety</template>.</small></span
          >
        </button>
        <button v-if="!isPackages && canManageContainers" type="button" @click="openAssignments">
          <Send :size="18" /><span
            ><strong>Przypisz do zamówień działowych</strong
            ><small>Deleguj paletę do wybranych zamówień działowych.</small></span
          >
        </button>
        <button v-if="canManageContainers" type="button" class="is-danger" @click="deleteContainer">
          <Trash2 :size="18" /><span
            ><strong>Usuń {{ isPackages ? 'paczkę' : 'paletę' }}</strong
            ><small>Ta operacja usuwa kontener z zamówienia magazynowego.</small></span
          >
        </button>
      </div></Dialog
    >
    <Dialog
      v-model:visible="assignmentDialogVisible"
      modal
      header="Przypisania palety do zamówień działowych"
      :style="{ width: 'min(580px, 95vw)' }"
    >
      <div class="warehouse-containers-page__assignment-dialog">
        <div class="warehouse-containers-page__assignment-form">
          <Select
            v-model="departmentOrderId"
            :options="departmentOrderOptions"
            option-label="label"
            option-value="value"
            placeholder="Wybierz zamówienie działowe"
          />
          <Button
            label="Przypisz paletę"
            :disabled="!departmentOrderId"
            :loading="isSaving"
            @click="assignPallet"
            ><Send :size="17"
          /></Button>
        </div>
        <section>
          <h3>Aktualne przypisania</h3>
          <div v-if="palletAssignments.length" class="warehouse-containers-page__assignments">
            <article v-for="assignment in palletAssignments" :key="assignment.orderId">
              <div>
                <strong>{{ assignment.order?.department.name ?? 'Zamówienie działowe' }}</strong
                ><span>{{
                  assignment.order?.orderName ?? `Zamówienie #${assignment.orderId}`
                }}</span>
              </div>
              <Button
                text
                rounded
                severity="danger"
                title="Usuń przypisanie"
                aria-label="Usuń przypisanie"
                :disabled="isSaving || !canManageContainers"
                @click="removePalletAssignment(assignment.orderId)"
                ><Trash2 :size="17"
              /></Button>
            </article>
          </div>
          <p v-else>Paleta nie jest jeszcze przypisana do żadnego zamówienia działowego.</p>
        </section>
      </div>
    </Dialog>
    <Dialog
      v-model:visible="editDialogVisible"
      modal
      :header="`Edytuj ${isPackages ? 'paczkę' : 'paletę'}`"
      :style="{ width: 'min(440px, 95vw)' }"
      ><div class="warehouse-containers-page__edit-form">
        <label v-if="!isPackages">Status
          <Select v-model="palletStatus" :options="palletStatuses" option-label="label" option-value="code" />
        </label>
        <label v-if="!isPackages">Typ konstrukcji
          <Select v-model="palletType" :options="[
            { label: 'Europaleta', value: palletTypes.euroPallet },
            { label: 'Skrzynia', value: palletTypes.crate },
          ]" option-label="label" option-value="value" />
        </label><label>Waga ręczna kg<InputNumber
            v-model="containerWeight"
            :min="0"
            :max-fraction-digits="2" /></label
        ><Button label="Zapisz" :loading="isSaving" @click="saveContainer" /></div
    ></Dialog>
  </main>
</template>

<style scoped>
.warehouse-containers-page {
  display: grid;
  gap: 18px;
}
.warehouse-containers-page__toolbar,
.warehouse-containers-page__panel,
.warehouse-containers-page__summary article {
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-panel);
}
.warehouse-containers-page__toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 24px;
  background: linear-gradient(120deg, var(--app-surface) 0%, var(--app-surface-tinted) 100%);
}
.warehouse-containers-page__title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 0.85rem;
}
.warehouse-containers-page__title-mark {
  display: grid;
  width: 56px;
  height: 56px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: var(--app-radius-lg);
  background: var(--app-primary);
  color: var(--app-on-primary);
  box-shadow: 0 8px 16px color-mix(in srgb, var(--app-primary) 26%, transparent);
}
.warehouse-containers-page__eyebrow {
  display: block;
  color: var(--app-primary);
  font-size: 0.73rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.warehouse-containers-page__toolbar h1,
.warehouse-containers-page__toolbar p,
.warehouse-containers-page__panel h2,
.warehouse-containers-page__panel p {
  margin: 0;
}
.warehouse-containers-page__toolbar h1 {
  margin-top: 0.25rem;
  color: var(--app-text);
  font-size: clamp(1.4rem, 2vw, 1.7rem);
  letter-spacing: -0.025em;
}
.warehouse-containers-page__toolbar p,
.warehouse-containers-page__panel p {
  margin-top: 4px;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 700;
}
.warehouse-containers-page__toolbar > div:last-child {
  display: flex;
  gap: 8px;
}
.warehouse-containers-page__summary {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-containers-page__summary article {
  display: grid;
  grid-template-columns: 42px minmax(0, 1fr);
  gap: 0.75rem;
  align-items: center;
  min-height: 82px;
  padding: 0.85rem 0.95rem;
}
.warehouse-containers-page__summary article > svg {
  width: 42px;
  height: 42px;
  padding: 11px;
  box-sizing: border-box;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.warehouse-containers-page__summary strong,
.warehouse-containers-page__summary span {
  display: block;
}
.warehouse-containers-page__summary strong {
  color: var(--app-text);
  font-size: 1.25rem;
  line-height: 1;
}
.warehouse-containers-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 800;
}
.warehouse-containers-page__layout {
  display: grid;
  grid-template-columns: minmax(290px, 350px) minmax(0, 1fr);
  gap: 18px;
}
.warehouse-containers-page__panel > header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  padding: 1rem 1.1rem;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-bg);
}
.warehouse-containers-page__sidebar {
  align-self: start;
}
.warehouse-containers-page__container-list {
  display: grid;
  gap: 8px;
  padding: 0.8rem;
}
.warehouse-containers-page__container-list button {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.65rem;
  width: 100%;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 0.7rem;
  background: var(--app-surface);
  color: var(--app-text);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease;
}
.warehouse-containers-page__container-list button:hover {
  border-color: color-mix(in srgb, var(--app-primary) 45%, var(--app-surface));
  background: var(--app-surface-tinted);
}
.warehouse-containers-page__container-list button.is-active {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--app-primary) 13%, transparent);
}
.warehouse-containers-page__container-icon {
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-surface-muted);
  color: var(--app-primary);
}
.warehouse-containers-page__container-list button.is-active .warehouse-containers-page__container-icon {
  background: var(--app-primary);
  color: var(--app-on-primary);
}
.warehouse-containers-page__container-info {
  min-width: 0;
}
.warehouse-containers-page__container-list strong,
.warehouse-containers-page__container-list small {
  display: block;
}
.warehouse-containers-page__container-list small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-weight: 700;
}
.warehouse-containers-page__stats {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;
  padding: 1rem 1.1rem;
}
.warehouse-containers-page__stats--package {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.warehouse-containers-page__stats strong { overflow-wrap: anywhere; }
.warehouse-containers-page__stats a { color: var(--app-primary); }
.warehouse-containers-page__stats article {
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 0.75rem;
  background: var(--app-bg);
}
.warehouse-containers-page__stats strong,
.warehouse-containers-page__stats span {
  display: block;
}
.warehouse-containers-page__stats span {
  margin-top: 4px;
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 800;
}
.warehouse-containers-page__empty,
.warehouse-containers-page__state {
  min-height: 280px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}
.warehouse-containers-page__action-dialog,
.warehouse-containers-page__edit-form {
  display: grid;
  gap: 10px;
}
.warehouse-containers-page__label-generation {
  display: grid;
  min-height: 180px;
  place-items: center;
  align-content: center;
  gap: 10px;
  text-align: center;
}
.warehouse-containers-page__label-generation :deep(.p-progressspinner) {
  width: 42px;
  height: 42px;
}
.warehouse-containers-page__label-generation span {
  color: var(--app-text-muted);
  font-size: 0.85rem;
}
.warehouse-containers-page__action-dialog > button {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  width: 100%;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 12px;
  background: var(--app-surface);
  color: var(--app-text);
  text-align: left;
  cursor: pointer;
}
.warehouse-containers-page__action-dialog > button:hover:not(:disabled) {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
}
.warehouse-containers-page__action-dialog > button:disabled {
  opacity: var(--app-opacity-disabled);
  cursor: not-allowed;
}
.warehouse-containers-page__action-dialog > button.is-danger {
  border-color: var(--app-danger-border);
  color: var(--app-danger-strong);
}
.warehouse-containers-page__action-dialog strong,
.warehouse-containers-page__action-dialog small {
  display: block;
}
.warehouse-containers-page__action-dialog small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 700;
  line-height: 1.35;
}
.warehouse-containers-page__print-label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 12px;
}
.warehouse-containers-page__package-errors {
  margin: 0 1.1rem 1rem;
  overflow: hidden;
  border: 1px solid var(--app-danger-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-danger-bg);
}
.warehouse-containers-page__package-errors-header {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 13px 14px;
  color: var(--app-danger-strong);
  background: var(--app-danger-bg);
}
.warehouse-containers-page__package-errors-header > span {
  display: grid;
  flex: 0 0 auto;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: var(--app-radius-md);
  color: var(--app-danger);
  background: var(--app-danger-border);
}
.warehouse-containers-page__package-errors-header strong {
  display: block;
  font-size: 0.88rem;
}
.warehouse-containers-page__package-errors-header p {
  margin: 3px 0 0;
  color: var(--app-danger-strong);
  font-size: 0.78rem;
  font-weight: 600;
}
.warehouse-containers-page__package-errors-list {
  display: grid;
  gap: 8px;
  padding: 12px 14px;
}
.warehouse-containers-page__package-errors-list p {
  position: relative;
  margin: 0;
  padding-left: 14px;
  color: var(--app-danger-strong);
  font-size: 0.82rem;
  font-weight: 600;
  line-height: 1.45;
}
.warehouse-containers-page__package-errors-list p::before {
  position: absolute;
  top: 0.55em;
  left: 0;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--app-danger);
  content: '';
}
.warehouse-containers-page__assignment-dialog {
  display: grid;
  gap: 18px;
}
.warehouse-containers-page__assignment-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
}
.warehouse-containers-page__assignment-form :deep(.p-select) {
  min-width: 0;
}
.warehouse-containers-page__assignment-dialog h3 {
  margin: 0 0 8px;
  font-size: 0.9rem;
}
.warehouse-containers-page__assignments {
  display: grid;
  gap: 8px;
}
.warehouse-containers-page__assignments article {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border: 1px solid var(--app-border-strong);
  border-radius: var(--app-radius-md);
  padding: 10px 12px;
  background: var(--app-primary-bg);
}
.warehouse-containers-page__assignments strong,
.warehouse-containers-page__assignments span {
  display: block;
}
.warehouse-containers-page__assignments span {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-containers-page__edit-form label {
  display: grid;
  gap: 5px;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 800;
}
.warehouse-containers-page__edit-form :deep(.p-inputtext),
.warehouse-containers-page__edit-form :deep(.p-inputnumber) {
  width: 100%;
}
@media (max-width: 950px) {
  .warehouse-containers-page__layout {
    grid-template-columns: 1fr;
  }
  .warehouse-containers-page__summary {
    grid-template-columns: repeat(2, 1fr);
  }
  .warehouse-containers-page__stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 620px) {
  .warehouse-containers-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }
  .warehouse-containers-page__summary,
  .warehouse-containers-page__stats,
  .warehouse-containers-page__stats--package {
    grid-template-columns: 1fr;
  }
  .warehouse-containers-page__assignment-form {
    grid-template-columns: 1fr;
  }
}
</style>
