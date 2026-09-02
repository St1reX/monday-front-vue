<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { PackageCheck, Save } from '@lucide/vue'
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
  isSaving: boolean
  orderLocked: boolean
  order: Order
  pallet: Pallet | null
  readonly: boolean
  typeOptions: Array<Option<PalletType | null>>
}>()

const emit = defineEmits<{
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

const orderItems = computed(
  () => props.pallet?.items.filter((item) => item.sourceType === 'order') ?? [],
)
const availableOrderItems = computed(() => {
  const selectedIds = new Set(orderItems.value.map((item) => item.id))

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
const readonlyMessage = computed(() => {
  if (!props.readonly) return null

  return props.orderLocked
    ? 'Zamówienie jest już zablokowane. Parametry i zawartość palety są tylko do podglądu.'
    : 'Ta paleta jest już zgłoszona. Parametry i zawartość palety są tylko do podglądu.'
})
const hasItemChanges = computed(() => {
  const initialIds = orderItems.value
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
            <Select
              v-model="form.type"
              :options="typeOptions"
              option-label="label"
              option-value="value"
              :disabled="readonly"
            />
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

        <section class="order-pallet-workspace__status">
          <span>Status</span>
          <Tag :value="pallet.status.label" />
          <strong
            >{{ pallet.summary.quantity }} szt. /
            {{ pallet.summary.totalWeightKg.toFixed(2) }} kg</strong
          >
        </section>
      </section>

      <section v-if="!readonly" class="order-pallet-workspace__items">
        <header>
          <div>
            <strong>Zawartość palety</strong>
            <span>Przenieś pozycje między listami i zapisz zmiany.</span>
          </div>
          <Button
            type="button"
            label="Zapisz zawartość"
            :disabled="!hasItemChanges"
            :loading="isSaving"
            @click="saveItems"
          />
        </header>

        <PickList
          v-model="pickedItems"
          data-key="id"
          filter-by="skuCode,model"
          source-filter-placeholder="Szukaj poza paletą"
          target-filter-placeholder="Szukaj na palecie"
          :show-source-controls="false"
          :show-target-controls="false"
          :list-style="{ height: '520px' }"
        >
          <template #sourceempty>Brak dostępnych pozycji.</template>
          <template #targetempty>Brak pozycji na palecie.</template>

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
:global(.order-pallet-workspace .p-dialog-content) {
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

.order-pallet-workspace__grid {
  display: grid;
  grid-template-columns: minmax(360px, 520px) minmax(460px, 1fr);
  gap: 16px;
}

.order-pallet-workspace__form,
.order-pallet-workspace__items,
.order-pallet-workspace__warehouse,
.order-pallet-workspace__status {
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 14px 36px rgba(18, 31, 104, 0.07);
}

.order-pallet-workspace__form {
  gap: 14px;
  padding: 16px;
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

.order-pallet-workspace__status,
.order-pallet-workspace__items,
.order-pallet-workspace__warehouse {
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

.order-pallet-workspace__items header span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
  line-height: 1.35;
}

.order-pallet-workspace__items :deep(.p-picklist) {
  gap: 14px;
}

.order-pallet-workspace__items :deep(.p-picklist-list-container) {
  min-width: 0;
}

.order-pallet-workspace__items :deep(.p-picklist-list) {
  border-radius: var(--app-radius);
}

.order-pallet-workspace__item {
  display: grid;
  gap: 4px;
  padding: 4px 2px;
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
}
</style>
