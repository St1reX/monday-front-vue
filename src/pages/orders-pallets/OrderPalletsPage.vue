<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Boxes, CheckCircle2, Pencil, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { ApiError } from '@/api/errors'
import { ordersApiClient } from '@/api/orders/OrdersApiClient'
import { useAppConfirm } from '@/composables/useAppConfirm'
import { useAppToast } from '@/composables/useAppToast'
import { useLoadSpinner } from '@/composables/useLoadSpinner'
import { accessLevels, hasRequiredAccessLevel } from '@/constants/accessLevels'
import { allDepartments } from '@/constants/departments'
import { modules } from '@/constants/modules'
import { palletStatusCodes, palletTypes, type PalletType } from '@/constants/pallets/pallets.const'
import { useAuthStore } from '@/stores/auth.store'
import type { Order, Pallet } from '@/types/orders/types/orders.response.types'
import moment from '@/utils/formatDate'

type PalletForm = {
  id: number | null
  name: string
  type: PalletType | null
  extraWeight: number | null
  manualWeightKg: number | null
}

const route = useRoute()
const loader = useLoadSpinner()
const toast = useAppToast()
const confirm = useAppConfirm()
const authStore = useAuthStore()

const order = ref<Order | null>(null)
const pallets = ref<Pallet[]>([])
const dialogVisible = ref(false)
const isSaving = ref(false)
const isLoadingPage = ref(false)
const formError = ref<string | null>(null)
const form = reactive<PalletForm>({
  id: null,
  name: '',
  type: null,
  extraWeight: null,
  manualWeightKg: null,
})

const orderId = computed(() => Number(route.params.id))
const isPageLoadingVisible = computed(() => isLoadingPage.value || loader.isVisible.value)
const typeOptions = [
  { label: 'Bez typu', value: null },
  { label: 'Europaleta', value: palletTypes.euroPallet },
  { label: 'Skrzynia', value: palletTypes.crate },
]
const canManagePallets = computed(() => {
  if (!authStore.user || !order.value) return false
  if (authStore.user.department === allDepartments) return true

  const hasOrderManageAccess = authStore.user.access.modules.some(
    (access) =>
      access.moduleSlug === modules.orders &&
      hasRequiredAccessLevel(access.accessLevel, accessLevels.manage) &&
      (!access.departmentSlug || access.departmentSlug === order.value?.department.slug),
  )
  const hasDepartmentManageAccess = authStore.user.access.departments.some(
    (access) =>
      access.departmentSlug === order.value?.department.slug &&
      hasRequiredAccessLevel(access.accessLevel, accessLevels.manage),
  )

  return hasOrderManageAccess && hasDepartmentManageAccess
})
const summary = computed(() => ({
  count: pallets.value.length,
  ready: pallets.value.filter((pallet) => pallet.ready).length,
  quantity: pallets.value.reduce((sum, pallet) => sum + pallet.summary.quantity, 0),
  weight: pallets.value.reduce((sum, pallet) => sum + pallet.summary.totalWeightKg, 0),
}))

watch(orderId, () => {
  void loadPageData()
}, { immediate: true })

async function loadPageData(): Promise<void> {
  if (!Number.isFinite(orderId.value)) return

  try {
    isLoadingPage.value = true
    await loader.run(async () => {
      const [loadedOrder, loadedPallets] = await Promise.all([
        ordersApiClient.getOrder(orderId.value),
        ordersApiClient.getPallets(orderId.value),
      ])

      order.value = loadedOrder
      pallets.value = loadedPallets
    })
  } finally {
    isLoadingPage.value = false
  }
}

function openAddDialog(): void {
  formError.value = null
  Object.assign(form, {
    id: null,
    name: nextPalletName(),
    type: null,
    extraWeight: null,
    manualWeightKg: null,
  })
  dialogVisible.value = true
}

function openEditDialog(pallet: Pallet): void {
  formError.value = null
  Object.assign(form, {
    id: pallet.id,
    name: pallet.name,
    type: pallet.type,
    extraWeight: pallet.extraWeight,
    manualWeightKg: pallet.manualWeightKg,
  })
  dialogVisible.value = true
}

async function savePallet(): Promise<void> {
  if (!order.value || !form.name.trim()) {
    formError.value = 'Podaj nazwę palety.'
    return
  }

  isSaving.value = true
  formError.value = null

  try {
    const payload = {
      name: form.name.trim(),
      type: form.type,
      extraWeight: form.extraWeight,
      manualWeightKg: form.manualWeightKg,
    }
    const savedPallet = form.id
      ? await ordersApiClient.patchPallet(order.value.id, form.id, payload)
      : await ordersApiClient.addPallet(order.value.id, payload)

    upsertPallet(savedPallet)
    dialogVisible.value = false
    toast.success('Paleta zapisana', savedPallet.name)
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać palety.'
  } finally {
    isSaving.value = false
  }
}

function confirmPalletReady(pallet: Pallet): void {
  if (!order.value) return

  confirm.require({
    header: 'Zgłosić paletę?',
    message: `Paleta ${pallet.name} zostanie zgłoszona do odbioru.`,
    acceptLabel: 'Zgłoś',
    accept: async () => {
      if (!order.value) return

      upsertPallet(await ordersApiClient.markPalletReady(order.value.id, pallet.id))
      toast.success('Paleta zgłoszona', pallet.name)
    },
  })
}

function confirmDeletePallet(pallet: Pallet): void {
  if (!order.value) return

  confirm.require({
    header: 'Usunąć paletę?',
    message: `Czy na pewno usunąć paletę ${pallet.name}?`,
    acceptLabel: 'Usuń',
    accept: async () => {
      if (!order.value) return

      await ordersApiClient.deletePallet(order.value.id, pallet.id)
      pallets.value = pallets.value.filter((candidate) => candidate.id !== pallet.id)
      toast.success('Paleta usunięta', pallet.name)
    },
  })
}

function upsertPallet(pallet: Pallet): void {
  const exists = pallets.value.some((candidate) => candidate.id === pallet.id)
  pallets.value = exists
    ? pallets.value.map((candidate) => (candidate.id === pallet.id ? pallet : candidate))
    : [...pallets.value, pallet]
}

function nextPalletName(): string {
  return `Paleta ${pallets.value.length + 1}`
}

function formatDate(value: string | null): string {
  return value ? moment(value).format('DD.MM.YYYY HH:mm') : '-'
}

function getStatusStyle(pallet: Pallet): Record<string, string> {
  if (!pallet.status.color) return {}

  return {
    background: `${pallet.status.color}1f`,
    color: pallet.status.color,
  }
}
</script>

<template>
  <main class="order-pallets-page">
    <section class="order-pallets-page__toolbar">
      <div class="order-pallets-page__title">
        <span><Boxes :size="23" /></span>
        <div>
          <Tag :value="order?.department.name ?? 'Palety'" />
          <h1>Palety zamówienia</h1>
          <p>{{ order?.name || `Zamówienie #${order?.id ?? ''}` }}</p>
        </div>
      </div>

      <div class="order-pallets-page__actions">
        <Button type="button" severity="secondary" outlined title="Odśwież" aria-label="Odśwież" @click="loadPageData">
          <RefreshCw :size="18" />
        </Button>
        <Button type="button" label="Dodaj paletę" @click="openAddDialog">
          <Plus :size="18" />
        </Button>
      </div>
    </section>

    <div v-if="isPageLoadingVisible" class="order-pallets-page__state">
      <ProgressSpinner />
      <span>Ładuję palety...</span>
    </div>

    <Message v-else-if="!order" severity="error">
      Nie znaleziono zamówienia.
    </Message>

    <template v-else>
      <section class="order-pallets-page__summary">
        <div>
          <span>Palety</span>
          <strong>{{ summary.count }}</strong>
        </div>
        <div>
          <span>Gotowe</span>
          <strong>{{ summary.ready }}</strong>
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

      <section class="order-pallets-page__table-wrap">
        <div v-if="pallets.length === 0" class="order-pallets-page__empty">
          <Boxes :size="42" />
          <strong>Brak palet</strong>
          <span>Dodaj pierwszą paletę dla tego zamówienia, żeby rozpocząć pakowanie.</span>
        </div>

        <DataTable v-else class="order-pallets-page__table" :value="pallets" data-key="id">
          <Column header="Paleta">
            <template #body="{ data: pallet }">
              <div class="order-pallets-page__name">
                <strong>{{ pallet.name }}</strong>
                <span>{{ pallet.type || 'Bez typu' }}</span>
              </div>
            </template>
          </Column>

          <Column header="Status">
            <template #body="{ data: pallet }">
              <Tag :value="pallet.status.label" :style="getStatusStyle(pallet)" />
            </template>
          </Column>

          <Column header="Pozycje">
            <template #body="{ data: pallet }">
              <strong>{{ pallet.summary.itemCount }}</strong>
              <span class="order-pallets-page__muted"> / {{ pallet.summary.quantity }} szt.</span>
            </template>
          </Column>

          <Column header="Waga">
            <template #body="{ data: pallet }">
              <strong>{{ pallet.summary.totalWeightKg.toFixed(2) }} kg</strong>
            </template>
          </Column>

          <Column header="Gotowa">
            <template #body="{ data: pallet }">
              <span class="order-pallets-page__muted">{{ formatDate(pallet.readyForTransportAt) }}</span>
            </template>
          </Column>

          <Column header="Akcje">
            <template #body="{ data: pallet }">
              <div class="order-pallets-page__row-actions">
                <Button
                  type="button"
                  outlined
                  severity="success"
                  label="Zgłoś gotowość"
                  title="Zgłoś do odbioru"
                  aria-label="Zgłoś do odbioru"
                  :disabled="pallet.status.code !== palletStatusCodes.inProgress"
                  @click="confirmPalletReady(pallet)"
                >
                  <CheckCircle2 :size="16" />
                </Button>
                <Button
                  type="button"
                  text
                  rounded
                  title="Edytuj"
                  aria-label="Edytuj"
                  :disabled="pallet.status.code !== palletStatusCodes.inProgress"
                  @click="openEditDialog(pallet)"
                >
                  <Pencil :size="16" />
                </Button>
                <Button
                  v-if="canManagePallets"
                  type="button"
                  text
                  rounded
                  severity="danger"
                  title="Usuń"
                  aria-label="Usuń"
                  :disabled="pallet.status.code !== palletStatusCodes.inProgress || pallet.summary.itemCount > 0"
                  @click="confirmDeletePallet(pallet)"
                >
                  <Trash2 :size="16" />
                </Button>
              </div>
            </template>
          </Column>
        </DataTable>
      </section>
    </template>

    <Dialog
      v-model:visible="dialogVisible"
      modal
      :draggable="false"
      :style="{ width: 'min(540px, calc(100vw - 24px))' }"
    >
      <template #header>
        <strong>{{ form.id ? 'Edytuj paletę' : 'Dodaj paletę' }}</strong>
      </template>

      <form class="order-pallets-page__form" @submit.prevent="savePallet">
        <Message v-if="formError" severity="error">{{ formError }}</Message>
        <label>
          <span>Nazwa</span>
          <InputText v-model="form.name" />
        </label>
        <label>
          <span>Typ</span>
          <Select v-model="form.type" :options="typeOptions" option-label="label" option-value="value" />
        </label>
        <label>
          <span>Dodatkowa waga</span>
          <InputNumber v-model="form.extraWeight" :min="0" suffix=" kg" />
        </label>
        <label>
          <span>Waga ręczna</span>
          <InputNumber v-model="form.manualWeightKg" :min="0" suffix=" kg" />
        </label>
        <div class="order-pallets-page__form-actions">
          <Button type="button" label="Anuluj" severity="secondary" outlined @click="dialogVisible = false" />
          <Button type="submit" label="Zapisz" :loading="isSaving" />
        </div>
      </form>
    </Dialog>
  </main>
</template>

<style scoped>
.order-pallets-page {
  display: grid;
  gap: 16px;
}

.order-pallets-page__toolbar,
.order-pallets-page__table-wrap,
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

.order-pallets-page__actions,
.order-pallets-page__row-actions,
.order-pallets-page__form-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.order-pallets-page__actions,
.order-pallets-page__form-actions {
  justify-content: flex-end;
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

.order-pallets-page__summary span,
.order-pallets-page__form label span {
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

.order-pallets-page__table-wrap {
  overflow: hidden;
}

.order-pallets-page__table :deep(.p-datatable-header-cell) {
  padding: 9px 10px;
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallets-page__table :deep(.p-datatable-tbody > tr > td) {
  padding: 8px 10px;
  border-bottom: 1px solid var(--color-neutral-100);
}

.order-pallets-page__name {
  display: grid;
  gap: 2px;
}

.order-pallets-page__name span,
.order-pallets-page__muted {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.order-pallets-page__state,
.order-pallets-page__empty {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.order-pallets-page__empty strong {
  color: var(--app-text);
  font-size: 1rem;
  font-weight: 950;
}

.order-pallets-page__empty span {
  max-width: 360px;
  line-height: 1.45;
}

.order-pallets-page__form {
  display: grid;
  gap: 13px;
}

.order-pallets-page__form label {
  display: grid;
  gap: 6px;
}

@media (max-width: 920px) {
  .order-pallets-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .order-pallets-page__summary {
    grid-template-columns: 1fr 1fr;
  }

  .order-pallets-page__table-wrap {
    overflow-x: auto;
  }

  .order-pallets-page__table {
    min-width: 900px;
  }
}
</style>
