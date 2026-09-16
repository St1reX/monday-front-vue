<script setup lang="ts">
import {
  Boxes,
  CheckCircle2,
  History,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  Weight,
} from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import type {
  WarehouseContainerItem,
  WarehousePackage,
  WarehousePallet,
} from '@/types/warehouse/types/warehouse.response.types'

type Container = WarehousePallet | WarehousePackage
const route = useRoute()
const toast = useAppToast()
const confirm = useAppConfirm()
const orderId = computed(() => Number(route.params.id))
const order = ref<Awaited<ReturnType<typeof warehouseApiClient.getOrder>> | null>(null)
const isPackages = computed(() => order.value?.isSmallOrder ?? false)
const canManageContainers = computed(() => [
  'READY_FOR_COLLECTION',
  'COLLECTING',
  'IN_PRODUCTION_SHORTAGES',
].includes(order.value?.status.code ?? ''))
const pallets = ref<WarehousePallet[]>([])
const packages = ref<WarehousePackage[]>([])
const selectedId = ref<number | null>(null)
const isLoading = ref(false)
const isSaving = ref(false)
const actionDialogVisible = ref(false)
const editDialogVisible = ref(false)
const assignmentDialogVisible = ref(false)
const containerName = ref('')
const containerWeight = ref<number | null>(null)
const departmentOrderId = ref<number | null>(null)
const itemSearch = ref('')

const containers = computed<Container[]>(() => (isPackages.value ? packages.value : pallets.value))
const selected = computed(
  () => containers.value.find((container) => container.id === selectedId.value) ?? null,
)
const summary = computed(() => ({
  ready: containers.value.filter((container) => container.ready).length,
  weight: containers.value.reduce((total, container) => total + container.summary.totalWeightKg, 0),
  departmentOrders: order.value?.counts.departmentOrdersCount ?? 0,
  total: containers.value.length,
}))
const containerLabel = computed(() => (isPackages.value ? 'paczki' : 'palety'))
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

watch(orderId, () => void loadPageData(), { immediate: true })
async function loadPageData(): Promise<void> {
  if (!Number.isFinite(orderId.value)) return
  isLoading.value = true
  try {
    const loadedOrder = await warehouseApiClient.getOrder(orderId.value)
    order.value = loadedOrder
    await refreshContainers()
  } finally {
    isLoading.value = false
  }
}

async function refreshContainers(
  preferredContainerId: number | null = selectedId.value,
): Promise<void> {
  if (isPackages.value) {
    packages.value = await warehouseApiClient.getPackages(orderId.value)
    pallets.value = []
  } else {
    pallets.value = await warehouseApiClient.getPallets(orderId.value)
    packages.value = []
  }

  selectedId.value = containers.value.some((container) => container.id === preferredContainerId)
    ? preferredContainerId
    : (containers.value[0]?.id ?? null)
}

async function addContainer(): Promise<void> {
  isSaving.value = true
  try {
    const number = containers.value.length + 1
    const name = `${isPackages.value ? 'P' : 'M'}${String(number).padStart(2, '0')}`
    const saved = isPackages.value
      ? await warehouseApiClient.addPackage(orderId.value, { name })
      : await warehouseApiClient.addPallet(orderId.value, { name, type: 'EuPaleta' })
    if (isPackages.value) packages.value.push(saved as WarehousePackage)
    else pallets.value.push(saved as WarehousePallet)
    selectedId.value = saved.id
    toast.success(isPackages.value ? 'Dodano paczkę' : 'Dodano paletę', name)
  } finally {
    isSaving.value = false
  }
}

function openActions(): void {
  if (selected.value) actionDialogVisible.value = true
}
function openEdit(): void {
  if (!selected.value) return
  containerName.value = selected.value.name
  containerWeight.value = isPackages.value
    ? (selected.value as WarehousePackage).weightKg
    : (selected.value as WarehousePallet).manualWeightKg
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
  if (!selected.value || !containerName.value.trim()) return
  isSaving.value = true
  try {
    const saved = isPackages.value
      ? await warehouseApiClient.patchPackage(orderId.value, selected.value.id, {
          name: containerName.value.trim(),
          weightKg: containerWeight.value,
        })
      : await warehouseApiClient.patchPallet(orderId.value, selected.value.id, {
          name: containerName.value.trim(),
          manualWeightKg: containerWeight.value,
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
  if (!selected.value) return
  isSaving.value = true
  try {
    if (isPackages.value)
      await (add
        ? warehouseApiClient.addPackageItem(orderId.value, selected.value.id, item.id)
        : warehouseApiClient.removePackageItem(orderId.value, selected.value.id, item.id))
    else
      await (add
        ? warehouseApiClient.addPalletItem(orderId.value, selected.value.id, item.id)
        : warehouseApiClient.removePalletItem(orderId.value, selected.value.id, item.id))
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
function isWarehouseItemLocked(item: WarehouseContainerItem): boolean {
  return !isPackages.value &&
    order.value?.status.code === 'IN_PRODUCTION_SHORTAGES' &&
    item.sourceType === 'warehouse' &&
    item.status?.code === 'COLLECTED'
}
function filterItems(items: WarehouseContainerItem[]): WarehouseContainerItem[] {
  const query = itemSearch.value.trim().toLowerCase()
  if (!query) return items

  return items.filter((item) =>
    [item.product?.skuCode, item.skuCode, item.product?.model, item.model]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query)),
  )
}
function statusStyle(container: Container): Record<string, string> {
  return container.status.color
    ? { background: `${container.status.color}1f`, color: container.status.color }
    : {}
}
</script>

<template>
  <main class="warehouse-containers-page">
    <section class="warehouse-containers-page__toolbar">
      <div>
        <h1>Pakowanie zamówienia {{ order?.orderNumber }}</h1>
        <p>Palety i paczki w jednym widoku magazynu.</p>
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
      <Message v-if="!canManageContainers" severity="info">
        Przygotowanie transportu zostało rozpoczęte — palety i przypisania są już tylko do odczytu.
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
              <span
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
              <h2>{{ selected.name }}</h2>
              <p>{{ isPackages ? 'Paczka' : 'Paleta' }} · {{ selected.status.label }}</p>
            </div>
            <Button label="Akcje" :disabled="!canManageContainers" @click="openActions" />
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
              </article></template
            >
            <template v-else
              ><article>
                <strong>{{ selected.summary.quantity }}</strong
                ><span>Sztuki</span>
              </article>
              <article>
                <strong>{{ ((selected as WarehousePallet).extraWeight ?? 0).toFixed(2) }} kg</strong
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
          <div class="warehouse-containers-page__items-filterbar">
            <label
              ><Search :size="18" /><InputText
                v-model="itemSearch"
                placeholder="Filtruj SKU lub model"
            /></label>
          </div>
          <div class="warehouse-containers-page__item-sections">
            <section class="warehouse-containers-page__item-section">
              <header>
                <h3>Produkty w {{ isPackages ? 'paczce' : 'palecie' }}</h3>
              </header>
              <div
                v-if="filterItems(selected.items).length"
                class="warehouse-containers-page__table-wrap"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Produkt</th>
                      <th>Ilość</th>
                      <th>Waga</th>
                      <th>Akcje</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in filterItems(selected.items)" :key="item.id">
                      <td>
                        <strong>{{ itemLabel(item) }}</strong
                        ><small>{{ item.product?.model ?? item.model ?? '-' }}</small>
                        <small v-if="isWarehouseItemLocked(item)" class="warehouse-containers-page__locked-item">Nie można zdjąć — zebrana w magazynie.</small>
                      </td>
                      <td>{{ item.quantity }}</td>
                      <td>{{ (item.totalWeightKg ?? 0).toFixed(2) }} kg</td>
                      <td>
                        <Button
                          text
                          rounded
                          severity="danger"
                          label="Usuń"
                          :disabled="isSaving || !canManageContainers || isWarehouseItemLocked(item)"
                          @click="moveItem(item, false)"
                          ><Trash2 :size="16"
                        /></Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else>Brak produktów pasujących do filtra.</p>
            </section>
            <section class="warehouse-containers-page__item-section">
              <header><h3>Produkty możliwe do dodania</h3></header>
              <div
                v-if="filterItems(selected.availableItems).length"
                class="warehouse-containers-page__table-wrap"
              >
                <table>
                  <thead>
                    <tr>
                      <th>Produkt</th>
                      <th>Ilość</th>
                      <th>Obecny kontener</th>
                      <th>Akcje</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="item in filterItems(selected.availableItems)" :key="item.id">
                      <td>
                        <strong>{{ itemLabel(item) }}</strong
                        ><small>{{ item.product?.model ?? item.model ?? '-' }}</small>
                        <small v-if="isWarehouseItemLocked(item)" class="warehouse-containers-page__locked-item">Nie można zdjąć — zebrana w magazynie.</small>
                      </td>
                      <td>{{ item.quantity }}</td>
                      <td>-</td>
                      <td>
                        <Button
                          text
                          rounded
                          severity="success"
                          label="Dodaj"
                          :disabled="isSaving || !canManageContainers || isWarehouseItemLocked(item)"
                          @click="moveItem(item, true)"
                          ><Plus :size="16"
                        /></Button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else>Brak produktów możliwych do dodania.</p>
            </section>
          </div>
        </section>
        <section v-else class="warehouse-containers-page__panel warehouse-containers-page__empty">
          <Boxes :size="38" /><strong
            >Wybierz lub dodaj {{ isPackages ? 'paczkę' : 'paletę' }}</strong
          >
        </section>
      </section>
    </template>
    <Dialog
      v-model:visible="actionDialogVisible"
      modal
      header="Akcje"
      :style="{ width: 'min(420px, 95vw)' }"
      ><div class="warehouse-containers-page__action-dialog">
        <button type="button" disabled>
          <History :size="18" /><span
            ><strong>Historia dostarczenia</strong
            ><small>Historia nie jest jeszcze dostępna w nowym API.</small></span
          >
        </button>
        <button type="button" @click="openEdit">
          <Pencil :size="18" /><span
            ><strong>Edytuj wagę i dane</strong
            ><small
              >Zmień nazwę oraz ręczną wagę {{ isPackages ? 'paczki' : 'palety' }}.</small
            ></span
          >
        </button>
        <button v-if="!isPackages" type="button" @click="openAssignments">
          <Send :size="18" /><span
            ><strong>Przypisz do zamówień działowych</strong
            ><small>Deleguj paletę do wybranych zamówień działowych.</small></span
          >
        </button>
        <button type="button" class="is-danger" @click="deleteContainer">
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
        <label>Nazwa<InputText v-model="containerName" /></label
        ><label
          >Waga ręczna kg<InputNumber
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
  gap: 16px;
}
.warehouse-containers-page__toolbar,
.warehouse-containers-page__panel,
.warehouse-containers-page__summary article {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}
.warehouse-containers-page__toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 18px;
}
.warehouse-containers-page__toolbar h1,
.warehouse-containers-page__toolbar p,
.warehouse-containers-page__panel h2,
.warehouse-containers-page__panel p {
  margin: 0;
}
.warehouse-containers-page__toolbar h1 {
  font-size: 1.3rem;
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
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.warehouse-containers-page__summary article {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 14px;
  color: var(--app-primary);
}
.warehouse-containers-page__summary strong,
.warehouse-containers-page__summary span {
  display: block;
}
.warehouse-containers-page__summary strong {
  color: var(--app-text);
  font-size: 1.05rem;
}
.warehouse-containers-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 800;
}
.warehouse-containers-page__layout {
  display: grid;
  grid-template-columns: minmax(280px, 360px) minmax(0, 1fr);
  gap: 16px;
}
.warehouse-containers-page__panel > header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  padding: 16px;
  border-bottom: 1px solid var(--color-neutral-100);
}
.warehouse-containers-page__sidebar {
  align-self: start;
}
.warehouse-containers-page__container-list {
  display: grid;
  gap: 7px;
  padding: 12px;
}
.warehouse-containers-page__container-list button {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  border: 1px solid var(--color-neutral-200);
  border-radius: 8px;
  padding: 11px;
  background: #fff;
  text-align: left;
  cursor: pointer;
}
.warehouse-containers-page__container-list button.is-active {
  border-color: var(--app-primary);
  background: color-mix(in srgb, var(--app-primary) 7%, #fff);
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
  gap: 8px;
  padding: 16px;
}
.warehouse-containers-page__stats--package {
  grid-template-columns: repeat(3, 1fr);
}
.warehouse-containers-page__stats article {
  border: 1px solid var(--color-neutral-200);
  border-radius: 8px;
  padding: 12px;
  background: var(--color-neutral-50);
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
.warehouse-containers-page__items-filterbar {
  margin: 0 16px 16px;
  border: 1px solid var(--color-neutral-200);
  border-radius: 8px;
  padding: 10px;
  background: var(--color-neutral-50);
}
.warehouse-containers-page__items-filterbar label {
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--color-neutral-300);
  border-radius: 8px;
  padding: 0 10px;
  background: var(--color-white);
  color: var(--app-text-muted);
}
.warehouse-containers-page__items-filterbar :deep(.p-inputtext) {
  width: 100%;
  border: 0;
  box-shadow: none;
  background: transparent;
}
.warehouse-containers-page__item-sections {
  display: grid;
  gap: 16px;
  padding: 0 16px 16px;
}
.warehouse-containers-page__item-section {
  border: 1px solid var(--color-neutral-200);
  border-radius: 8px;
  overflow: hidden;
}
.warehouse-containers-page__item-section header {
  padding: 11px;
  border-bottom: 1px solid var(--color-neutral-200);
  background: var(--color-neutral-50);
}
.warehouse-containers-page__item-section h3 {
  margin: 0;
  font-size: 0.9rem;
}
.warehouse-containers-page__table-wrap {
  overflow: auto;
}
.warehouse-containers-page__table-wrap table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
}
.warehouse-containers-page__table-wrap th,
.warehouse-containers-page__table-wrap td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--color-neutral-100);
  text-align: left;
  vertical-align: middle;
}
.warehouse-containers-page__table-wrap th {
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
}
.warehouse-containers-page__table-wrap tr:last-child td {
  border-bottom: 0;
}
.warehouse-containers-page__table-wrap strong,
.warehouse-containers-page__table-wrap small {
  display: block;
}
.warehouse-containers-page__table-wrap small {
  color: var(--app-text-muted);
  font-size: 0.75rem;
}
.warehouse-containers-page__table-wrap .warehouse-containers-page__locked-item {
  display: inline-flex;
  margin-top: 0.3rem;
  border-radius: 999px;
  padding: 0.16rem 0.42rem;
  background: #e2e8f0;
  color: #475569;
  font-size: 0.66rem;
  font-weight: 800;
}
.warehouse-containers-page__item-section > p {
  padding: 12px;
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
.warehouse-containers-page__action-dialog > button {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  width: 100%;
  border: 1px solid var(--color-neutral-200);
  border-radius: 8px;
  padding: 12px;
  background: var(--color-white);
  color: var(--app-text);
  text-align: left;
  cursor: pointer;
}
.warehouse-containers-page__action-dialog > button:hover:not(:disabled) {
  border-color: var(--app-primary);
  background: var(--color-neutral-50);
}
.warehouse-containers-page__action-dialog > button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.warehouse-containers-page__action-dialog > button.is-danger {
  border-color: #fecaca;
  color: #b91c1c;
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
  border: 1px solid #c7d2fe;
  border-radius: 8px;
  padding: 10px 12px;
  background: #eef2ff;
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
  .warehouse-containers-page__items-filterbar,
  .warehouse-containers-page__assignment-form {
    grid-template-columns: 1fr;
  }
}
</style>
