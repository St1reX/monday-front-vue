<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, PackageCheck, Save, Search } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'

import { palletTypes, type PalletType } from '@/constants/pallets/pallets.const'
import type { Order, Pallet, PalletItem } from '@/types/orders/responses/orders.response.types'

type Option<TValue> = {
  label: string
  value: TValue
}

type PalletFormInput = {
  type: PalletType
  extraWeight: number | null
  manualWeightKg: number | null
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  error: string | null
  isSaving: boolean
  orderLocked: boolean
  order: Order
  parametersReadonly: boolean
  pallet: Pallet | null
  readonly: boolean
  typeOptions: Array<Option<PalletType>>
}>()

const emit = defineEmits<{
  saveItems: [pallet: Pallet, items: PalletItem[]]
  saveParams: [pallet: Pallet, input: PalletFormInput]
}>()

const form = reactive<PalletFormInput>({
  type: palletTypes.crate,
  extraWeight: null,
  manualWeightKg: null,
})
const pickedItems = ref<[PalletItem[], PalletItem[]]>([[], []])
const sourceFilter = ref('')
const targetFilter = ref('')

const ownOrderItems = computed(
  () =>
    props.pallet?.items.filter(
      (item) => item.sourceType === 'order' && item.orderId === props.order.id,
    ) ?? [],
)
const otherDepartmentItems = computed(
  () =>
    props.pallet?.items.filter(
      (item) => item.sourceType === 'order' && item.orderId !== props.order.id,
    ) ?? [],
)
const availableOrderItems = computed(() => {
  const selectedIds = new Set(ownOrderItems.value.map((item) => item.id))

  return (
    props.pallet?.availableItems.filter(
      (item) => item.sourceType === 'order' && !selectedIds.has(item.id),
    ) ?? []
  )
})
const warehouseItems = computed(
  () => props.pallet?.items.filter((item) => item.sourceType === 'warehouse') ?? [],
)
const targetItems = computed(() => pickedItems.value[1])
const visibleSourceItems = computed(() => filterPalletItems(pickedItems.value[0], sourceFilter.value))
const visibleTargetItems = computed(() => filterPalletItems(pickedItems.value[1], targetFilter.value))
const readonlyMessage = computed(() => {
  if (!props.readonly) return null

  return props.orderLocked
    ? 'Zamówienie jest już zablokowane. Parametry i zawartość palety są tylko do podglądu.'
    : 'Ta paleta jest już zatwierdzona. Parametry i zawartość palety są tylko do podglądu.'
})
const hasItemChanges = computed(() => {
  const initialIds = ownOrderItems.value
    .map((item) => item.id)
    .sort()
    .join(',')
  const currentIds = targetItems.value
    .map((item) => item.id)
    .sort()
    .join(',')

  return initialIds !== currentIds
})

watch(
  () => [props.pallet?.id, visible.value] as const,
  () => {
    if (!props.pallet || !visible.value) return

    form.type = props.pallet.type ?? palletTypes.crate
    form.extraWeight = props.pallet.extraWeight
    form.manualWeightKg = props.pallet.manualWeightKg
    pickedItems.value = [[...availableOrderItems.value], [...ownOrderItems.value]]
    sourceFilter.value = ''
    targetFilter.value = ''
  },
  { immediate: true },
)

function saveParams(): void {
  if (!props.pallet || props.parametersReadonly) return

  emit('saveParams', props.pallet, { ...form })
}

function saveItems(): void {
  if (!props.pallet || props.readonly || !hasItemChanges.value) return

  emit('saveItems', props.pallet, targetItems.value)
}

function moveToTarget(item: PalletItem): void {
  if (props.readonly) return

  pickedItems.value = [
    pickedItems.value[0].filter((sourceItem) => sourceItem.id !== item.id),
    [...pickedItems.value[1], item],
  ]
}

function moveToSource(item: PalletItem): void {
  if (props.readonly) return

  pickedItems.value = [
    [...pickedItems.value[0], item],
    pickedItems.value[1].filter((targetItem) => targetItem.id !== item.id),
  ]
}

function filterPalletItems(items: PalletItem[], filter: string): PalletItem[] {
  const query = filter.trim().toLowerCase()
  if (!query) return items

  return items.filter((item) =>
    [item.skuCode, item.model, String(item.quantity)]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query)),
  )
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    class="order-pallet-workspace"
    :style="{ width: '80vw', minWidth: '300px', maxWidth: 'calc(100vw - 24px)' }"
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
      <Message v-if="readonlyMessage" severity="info">{{ readonlyMessage }}</Message>
      <Message v-if="error" severity="error">{{ error }}</Message>

      <form class="order-pallet-workspace__form" @submit.prevent="saveParams">
        <header>
          <div>
            <strong>Parametry palety</strong>
            <small v-if="parametersReadonly && !readonly">Tylko dział-właściciel może zmieniać parametry palety.</small>
          </div>
          <Button type="submit" label="Zapisz" :disabled="parametersReadonly" :loading="isSaving">
            <Save :size="16" />
          </Button>
        </header>

        <label>
          <span>Typ</span>
          <Select
            v-model="form.type"
            :options="typeOptions"
            option-label="label"
            option-value="value"
            :disabled="parametersReadonly"
          />
        </label>
        <label>
          <span>Dodatkowa waga</span>
          <InputNumber v-model="form.extraWeight" :min="0" suffix=" kg" :disabled="parametersReadonly" />
        </label>
        <label>
          <span>Waga ręczna</span>
          <InputNumber v-model="form.manualWeightKg" :min="0" suffix=" kg" :disabled="parametersReadonly" />
        </label>
      </form>

      <section class="order-pallet-workspace__items">
        <header>
          <div>
            <strong>Zawartość palety</strong>
            <span>{{ readonly ? 'Podgląd pozycji przypisanych do palety.' : 'Przenieś pozycje między listami i zapisz zmiany.' }}</span>
          </div>
          <Button
            v-if="!readonly"
            type="button"
            label="Zapisz zawartość"
            :disabled="!hasItemChanges"
            :loading="isSaving"
            @click="saveItems"
          />
        </header>

        <div class="order-pallet-workspace__transfer">
          <section class="order-pallet-workspace__list-panel">
            <header>
              <strong>Poza paletą</strong>
              <span>{{ pickedItems[0].length }} pozycji</span>
            </header>
            <label class="order-pallet-workspace__list-search">
              <Search :size="16" />
              <InputText v-model="sourceFilter" placeholder="Szukaj poza paletą" :disabled="readonly" />
            </label>
            <div class="order-pallet-workspace__list">
              <button
                v-for="item in visibleSourceItems"
                :key="item.id"
                type="button"
                class="order-pallet-workspace__transfer-item"
                :disabled="readonly"
                @click="moveToTarget(item)"
              >
                <span class="order-pallet-workspace__item">
                  <strong>{{ item.skuCode || '-' }}</strong>
                  <span>{{ item.model || '-' }}</span>
                  <small>{{ item.quantity }} szt. · {{ item.totalWeightKg.toFixed(2) }} kg</small>
                </span>
                <ArrowRight :size="17" />
              </button>
              <p v-if="visibleSourceItems.length === 0" class="order-pallet-workspace__empty">
                Brak dostępnych pozycji.
              </p>
            </div>
          </section>

          <section class="order-pallet-workspace__list-panel">
            <header>
              <strong>Na palecie</strong>
              <span>{{ pickedItems[1].length }} pozycji</span>
            </header>
            <label class="order-pallet-workspace__list-search">
              <Search :size="16" />
              <InputText v-model="targetFilter" placeholder="Szukaj na palecie" :disabled="readonly" />
            </label>
            <div class="order-pallet-workspace__list">
              <button
                v-for="item in visibleTargetItems"
                :key="item.id"
                type="button"
                class="order-pallet-workspace__transfer-item"
                :disabled="readonly"
                @click="moveToSource(item)"
              >
                <ArrowLeft :size="17" />
                <span class="order-pallet-workspace__item">
                  <strong>{{ item.skuCode || '-' }}</strong>
                  <span>{{ item.model || '-' }}</span>
                  <small>{{ item.quantity }} szt. · {{ item.totalWeightKg.toFixed(2) }} kg</small>
                </span>
              </button>
              <p v-if="visibleTargetItems.length === 0" class="order-pallet-workspace__empty">
                Brak pozycji na palecie.
              </p>
            </div>
          </section>
        </div>
      </section>

      <section v-if="otherDepartmentItems.length" class="order-pallet-workspace__external">
        <strong>Pozycje innych działów na palecie</strong>
        <div v-for="item in otherDepartmentItems" :key="item.id">
          <span>{{ item.skuCode || '-' }}</span>
          <small>{{ item.department?.name || `Zamówienie #${item.orderId}` }} · {{ item.model || '-' }} · {{ item.quantity }} szt.</small>
        </div>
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
:global(.order-pallet-workspace .p-dialog-content) {
  overflow: hidden auto;
  padding: 18px 22px 24px;
  background: var(--color-neutral-50);
}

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
.order-pallet-workspace__items,
.order-pallet-workspace__external,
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
  min-width: 0;
  width: 100%;
  display: grid;
  gap: 16px;
}

.order-pallet-workspace__form header,
.order-pallet-workspace__items header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  row-gap: 10px;
}

.order-pallet-workspace__form,
.order-pallet-workspace__items,
.order-pallet-workspace__external,
.order-pallet-workspace__warehouse {
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px color-mix(in srgb, var(--color-primary-900) 7%, transparent);
}

.order-pallet-workspace__form {
  max-width: 760px;
  gap: 14px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  padding: 16px;
}

.order-pallet-workspace__form header {
  grid-column: 1 / -1;
}

.order-pallet-workspace__form label {
  display: grid;
  gap: 6px;
}

.order-pallet-workspace__form label span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallet-workspace__items,
.order-pallet-workspace__external,
.order-pallet-workspace__warehouse {
  min-width: 0;
  width: 100%;
  gap: 14px;
  padding: 16px;
}

.order-pallet-workspace__items header div {
  display: grid;
  gap: 5px;
}

.order-pallet-workspace__items header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-workspace__form header div {
  display: grid;
  gap: 4px;
}

.order-pallet-workspace__items header span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
  line-height: 1.35;
}

.order-pallet-workspace__form header small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
}

.order-pallet-workspace__transfer {
  min-width: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.order-pallet-workspace__list-panel {
  min-width: 0;
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-pallet-workspace__list-panel header {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.order-pallet-workspace__list-panel header span {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 850;
  line-height: 1;
}

.order-pallet-workspace__list-search {
  position: relative;
  min-width: 0;
  width: 100%;
  display: flex;
  align-items: center;
  height: 38px;
}

.order-pallet-workspace__list-search svg {
  position: absolute;
  left: 12px;
  z-index: 1;
  color: var(--app-text-muted);
}

.order-pallet-workspace__list-search :deep(.p-inputtext) {
  min-width: 0;
  width: 100%;
  flex: 1 1 auto;
  height: 38px;
  min-height: 38px;
  padding-left: 38px;
}

.order-pallet-workspace__list {
  height: 680px;
  min-width: 0;
  overflow: auto;
  display: grid;
  align-content: start;
  gap: 7px;
  padding: 6px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.order-pallet-workspace__transfer-item {
  min-width: 0;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: var(--app-radius-md);
  background: transparent;
  color: var(--app-text-muted);
  text-align: left;
  cursor: pointer;
}

.order-pallet-workspace__list-panel:last-child .order-pallet-workspace__transfer-item {
  grid-template-columns: auto minmax(0, 1fr);
}

.order-pallet-workspace__transfer-item:hover {
  border-color: color-mix(in srgb, var(--color-primary-900) 16%, transparent);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-pallet-workspace__transfer-item:disabled,
.order-pallet-workspace__transfer-item:disabled:hover {
  border-color: transparent;
  background: transparent;
  color: var(--app-text-muted);
  cursor: default;
}

.order-pallet-workspace__item {
  min-width: 0;
  display: grid;
  gap: 4px;
  padding: 4px 2px;
}

.order-pallet-workspace__item strong {
  overflow: hidden;
  color: var(--app-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-pallet-workspace__item span,
.order-pallet-workspace__item small,
.order-pallet-workspace__external small,
.order-pallet-workspace__warehouse small {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-pallet-workspace__empty {
  margin: 0;
  padding: 22px 10px;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 800;
  text-align: center;
}

.order-pallet-workspace__external div,
.order-pallet-workspace__warehouse div {
  display: grid;
  gap: 2px;
  padding: 9px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
}

@media (max-width: 980px) {
  .order-pallet-workspace__form {
    grid-template-columns: 1fr;
  }

  .order-pallet-workspace__transfer {
    grid-template-columns: 1fr;
  }

  .order-pallet-workspace__form header {
    grid-column: auto;
  }
}
</style>
