<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { FileText, PackageCheck, Save } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import PickList from 'primevue/picklist'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import type { PalletType } from '@/constants/pallets/pallets.const'
import type { Order, Pallet, PalletItem } from '@/types/orders/types/orders.response.types'

type Option<TValue> = {
  label: string
  value: TValue
}

type PalletFormInput = {
  name: string
  type: PalletType | null
  extraWeight: number | null
  manualWeightKg: number | null
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  error: string | null
  importablePalletOptions: Array<Option<number>>
  importPalletId: number | null
  isLoadingImportablePallets: boolean
  isSaving: boolean
  orderLocked: boolean
  order: Order
  pallet: Pallet | null
  readonly: boolean
  typeOptions: Array<Option<PalletType | null>>
}>()

const emit = defineEmits<{
  importPallet: []
  'load-importable-pallets': []
  'update:importPalletId': [value: number | null]
  saveItems: [pallet: Pallet, items: PalletItem[]]
  saveParams: [pallet: Pallet, input: PalletFormInput]
}>()

const form = reactive<PalletFormInput>({
  name: '',
  type: null,
  extraWeight: null,
  manualWeightKg: null,
})
const pickedItems = ref<[PalletItem[], PalletItem[]]>([[], []])

const orderItems = computed(() => props.pallet?.items.filter((item) => item.sourceType === 'order') ?? [])
const availableOrderItems = computed(() => {
  const selectedIds = new Set(orderItems.value.map((item) => item.id))

  return props.pallet?.availableItems
    .filter((item) => item.sourceType === 'order' && !selectedIds.has(item.id)) ?? []
})
const warehouseItems = computed(() => props.pallet?.items.filter((item) => item.sourceType === 'warehouse') ?? [])
const targetItems = computed(() => pickedItems.value[1])
const readonlyMessage = computed(() => {
  if (!props.readonly) return null

  return props.orderLocked
    ? 'Zamówienie jest już zablokowane. W tym widoku możesz tylko wygenerować packing list.'
    : 'Ta paleta jest już zgłoszona. W tym widoku możesz tylko wygenerować packing list.'
})
const hasItemChanges = computed(() => {
  const initialIds = orderItems.value.map((item) => item.id).sort().join(',')
  const currentIds = targetItems.value.map((item) => item.id).sort().join(',')

  return initialIds !== currentIds
})

watch(
  () => [props.pallet?.id, visible.value] as const,
  () => {
    if (!props.pallet || !visible.value) return

    form.name = props.pallet.name
    form.type = props.pallet.type
    form.extraWeight = props.pallet.extraWeight
    form.manualWeightKg = props.pallet.manualWeightKg
    pickedItems.value = [[...availableOrderItems.value], [...orderItems.value]]
  },
  { immediate: true },
)

function saveParams(): void {
  if (!props.pallet || props.readonly) return

  emit('saveParams', props.pallet, { ...form })
}

function saveItems(): void {
  if (!props.pallet || props.readonly || !hasItemChanges.value) return

  emit('saveItems', props.pallet, targetItems.value)
}

function printPackingList(): void {
  if (!props.pallet) return

  openPrintDocument('Packing list', buildPackingListHtml(props.order, props.pallet))
}

function openPrintDocument(title: string, body: string): void {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  printWindow.document.write(`
    <!doctype html>
    <html lang="pl">
      <head>
        <meta charset="utf-8">
        <title>${escapeHtml(title)}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 28px; color: #111827; }
          h1 { margin: 0 0 8px; font-size: 24px; }
          h2 { margin: 24px 0 8px; font-size: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; }
          th, td { border: 1px solid #d1d5db; padding: 8px; text-align: left; font-size: 12px; }
          th { background: #f3f4f6; }
          .meta { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 16px; }
          .meta div { border: 1px solid #d1d5db; padding: 10px; }
          .label { display: block; color: #6b7280; font-size: 11px; text-transform: uppercase; }
          .value { display: block; margin-top: 4px; font-weight: 700; }
        </style>
      </head>
      <body>${body}</body>
    </html>
  `)
  printWindow.document.close()
  printWindow.focus()
  printWindow.print()
}

function buildPackingListHtml(order: Order, pallet: Pallet): string {
  return `
    <h1>Packing list</h1>
    <div class="meta">
      <div><span class="label">Zamówienie</span><span class="value">${escapeHtml(order.name || `#${order.id}`)}</span></div>
      <div><span class="label">Paleta</span><span class="value">${escapeHtml(pallet.name)}</span></div>
      <div><span class="label">Pozycje</span><span class="value">${pallet.summary.itemCount}</span></div>
      <div><span class="label">Ilość</span><span class="value">${pallet.summary.quantity} szt.</span></div>
    </div>
    ${buildItemsTable(pallet.items)}
  `
}

function buildItemsTable(items: PalletItem[]): string {
  const rows = items.map((item) => `
    <tr>
      <td>${escapeHtml(item.skuCode || '-')}</td>
      <td>${escapeHtml(item.model || '-')}</td>
      <td>${item.quantity}</td>
      <td>${item.totalWeightKg.toFixed(2)} kg</td>
    </tr>
  `).join('')

  return `
    <h2>Pozycje</h2>
    <table>
      <thead><tr><th>SKU</th><th>Model</th><th>Ilość</th><th>Waga</th></tr></thead>
      <tbody>${rows || '<tr><td colspan="4">Brak pozycji</td></tr>'}</tbody>
    </table>
  `
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    maximized
    :draggable="false"
    class="order-pallet-workspace"
  >
    <template #header>
      <div class="order-pallet-workspace__header">
        <span><PackageCheck :size="22" /></span>
        <div>
          <strong>{{ pallet?.name ?? 'Paleta' }}</strong>
          <small>{{ order.name || `Zamówienie #${order.id}` }}</small>
        </div>
      </div>
    </template>

    <div v-if="pallet" class="order-pallet-workspace__content">
      <section class="order-pallet-workspace__tools">
        <Button type="button" label="Packing list" severity="secondary" outlined @click="printPackingList">
          <FileText :size="17" />
        </Button>
      </section>

      <Message v-if="readonlyMessage" severity="info">{{ readonlyMessage }}</Message>
      <Message v-if="error" severity="error">{{ error }}</Message>

      <section class="order-pallet-workspace__grid">
        <form class="order-pallet-workspace__form" @submit.prevent="saveParams">
          <header>
            <strong>Parametry palety</strong>
            <Button type="submit" label="Zapisz" :disabled="readonly" :loading="isSaving">
              <Save :size="16" />
            </Button>
          </header>

          <label>
            <span>Nazwa</span>
            <InputText v-model="form.name" :disabled="readonly" />
          </label>
          <label>
            <span>Typ</span>
            <Select v-model="form.type" :options="typeOptions" option-label="label" option-value="value" :disabled="readonly" />
          </label>
          <label>
            <span>Dodatkowa waga</span>
            <InputNumber v-model="form.extraWeight" :min="0" suffix=" kg" :disabled="readonly" />
          </label>
          <label>
            <span>Waga ręczna</span>
            <InputNumber v-model="form.manualWeightKg" :min="0" suffix=" kg" :disabled="readonly" />
          </label>
        </form>

        <section v-if="!orderLocked" class="order-pallet-workspace__import">
          <header>
            <div>
              <strong>Import palety</strong>
              <span>Podłącz paletę z magazynu albo innego działu tego zamówienia.</span>
            </div>
            <Tag :value="pallet.status.label" />
          </header>

          <div class="order-pallet-workspace__import-controls">
            <Select
              :model-value="importPalletId"
              :options="importablePalletOptions"
              option-label="label"
              option-value="value"
              placeholder="Wybierz paletę"
              :disabled="readonly || isLoadingImportablePallets || importablePalletOptions.length === 0"
              @update:model-value="emit('update:importPalletId', $event)"
              @show="emit('load-importable-pallets')"
            />
            <Button
              type="button"
              label="Odśwież"
              severity="secondary"
              outlined
              :disabled="readonly"
              :loading="isLoadingImportablePallets"
              @click="emit('load-importable-pallets')"
            />
            <Button
              type="button"
              label="Importuj"
              :disabled="readonly || !importPalletId"
              :loading="isSaving"
              @click="emit('importPallet')"
            />
          </div>
          <small v-if="!readonly && importablePalletOptions.length === 0">
            Otwórz listę albo odśwież, żeby pobrać dostępne palety.
          </small>
        </section>

        <section v-else class="order-pallet-workspace__status">
          <span>Status</span>
          <Tag :value="pallet.status.label" />
          <strong>{{ pallet.summary.quantity }} szt. / {{ pallet.summary.totalWeightKg.toFixed(2) }} kg</strong>
        </section>
      </section>

      <section v-if="!readonly" class="order-pallet-workspace__items">
        <header>
          <div>
            <strong>Zawartość palety</strong>
            <span>Przenieś pozycje między listami i zapisz zmiany.</span>
          </div>
          <Button type="button" label="Zapisz zawartość" :disabled="!hasItemChanges" :loading="isSaving" @click="saveItems" />
        </header>

        <PickList
          v-model="pickedItems"
          data-key="id"
          filter-by="skuCode,model"
          source-filter-placeholder="Szukaj poza paletą"
          target-filter-placeholder="Szukaj na palecie"
          :show-source-controls="false"
          :show-target-controls="false"
          :list-style="{ height: '360px' }"
        >
          <template #option="{ option }">
            <div class="order-pallet-workspace__item">
              <strong>{{ option.skuCode || '-' }}</strong>
              <span>{{ option.model || '-' }}</span>
              <small>{{ option.quantity }} szt. · {{ option.totalWeightKg.toFixed(2) }} kg</small>
            </div>
          </template>
        </PickList>
      </section>

      <section v-if="warehouseItems.length" class="order-pallet-workspace__warehouse">
        <strong>Pozycje magazynowe na palecie</strong>
        <div v-for="item in warehouseItems" :key="item.id">
          <span>{{ item.skuCode || '-' }}</span>
          <small>{{ item.model || '-' }} · {{ item.quantity }} szt.</small>
        </div>
      </section>
    </div>
  </Dialog>
</template>

<style scoped>
.order-pallet-workspace__header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.order-pallet-workspace__header > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.order-pallet-workspace__header div,
.order-pallet-workspace__form,
.order-pallet-workspace__import,
.order-pallet-workspace__status,
.order-pallet-workspace__items,
.order-pallet-workspace__warehouse {
  display: grid;
}

.order-pallet-workspace__header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-workspace__header small {
  color: var(--app-text-muted);
  font-weight: 750;
}

.order-pallet-workspace__content {
  display: grid;
  gap: 14px;
}

.order-pallet-workspace__tools,
.order-pallet-workspace__form header,
.order-pallet-workspace__items header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.order-pallet-workspace__tools {
  justify-content: flex-start;
}

.order-pallet-workspace__grid {
  display: grid;
  grid-template-columns: minmax(280px, 520px) 1fr;
  gap: 12px;
}

.order-pallet-workspace__form,
.order-pallet-workspace__items,
.order-pallet-workspace__warehouse,
.order-pallet-workspace__import,
.order-pallet-workspace__status {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}

.order-pallet-workspace__form {
  gap: 12px;
  padding: 14px;
}

.order-pallet-workspace__form label {
  display: grid;
  gap: 6px;
}

.order-pallet-workspace__form label span,
.order-pallet-workspace__status span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallet-workspace__status strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-workspace__import,
.order-pallet-workspace__status,
.order-pallet-workspace__items,
.order-pallet-workspace__warehouse {
  gap: 12px;
  padding: 14px;
}

.order-pallet-workspace__import header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.order-pallet-workspace__import header div,
.order-pallet-workspace__items header div {
  display: grid;
  gap: 5px;
}

.order-pallet-workspace__import header strong,
.order-pallet-workspace__items header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-workspace__import header span,
.order-pallet-workspace__items header span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
  line-height: 1.35;
}

.order-pallet-workspace__import-controls {
  display: grid;
  grid-template-columns: minmax(180px, 1fr) auto auto;
  gap: 8px;
}

.order-pallet-workspace__import small {
  color: var(--app-text-muted);
  line-height: 1.35;
}

.order-pallet-workspace__item {
  display: grid;
  gap: 2px;
}

.order-pallet-workspace__item strong {
  color: var(--app-primary);
}

.order-pallet-workspace__item span,
.order-pallet-workspace__item small,
.order-pallet-workspace__warehouse small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
}

.order-pallet-workspace__warehouse div {
  display: grid;
  gap: 2px;
  padding: 9px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
}

@media (max-width: 980px) {
  .order-pallet-workspace__grid {
    grid-template-columns: 1fr;
  }

  .order-pallet-workspace__import-controls {
    grid-template-columns: 1fr;
  }
}
</style>
