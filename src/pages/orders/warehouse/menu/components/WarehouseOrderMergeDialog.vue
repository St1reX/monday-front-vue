<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Merge } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Select from 'primevue/select'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { ApiError } from '@/api/errors'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import type { WarehouseOrder } from '@/types/warehouse/responses/warehouse.response.types'
import { formatDate } from '@/utils/date/formatDate'

const emit = defineEmits<{ merged: [] }>()
const toast = useAppToast()
const visible = ref(false)
const orders = ref<WarehouseOrder[]>([])
const targetOrderId = ref<number | null>(null)
const sourceOrderId = ref<number | null>(null)
const targetDetails = ref<WarehouseOrder | null>(null)
const sourceDetails = ref<WarehouseOrder | null>(null)
const isLoading = ref(false)
const isPreviewLoading = ref(false)
const isMerging = ref(false)
const errorMessage = ref<string | null>(null)
let previewVersion = 0

function isEligible(order: WarehouseOrder): boolean {
  return Boolean(
    order.contractorId &&
    !order.isInternalOrder &&
    !order.archivedAt &&
    !order.packingStartedAt &&
    !order.distributedAt &&
    !order.readyAt &&
    (order.status.code === warehouseOrderStatusCodes.new ||
      order.status.code === warehouseOrderStatusCodes.readyForCollection) &&
    order.counts.itemCount > 0 &&
    order.counts.collectedQuantity === 0 &&
    order.counts.notCollectedQuantity === order.counts.totalQuantity &&
    !order.counts.departmentOrdersCount &&
    !order.counts.palletsCount &&
    !order.counts.packagesCount,
  )
}

const targetOptions = computed(() => orders.value.filter(isEligible))
const selectedTarget = computed(() =>
  orders.value.find((order) => order.id === targetOrderId.value),
)
const sourceOptions = computed(() => {
  const target = selectedTarget.value
  if (!target) return []
  return targetOptions.value.filter(
    (order) =>
      order.id !== target.id &&
      order.contractorId === target.contractorId &&
      order.orderType === target.orderType &&
      (order.noContainers ?? false) === (target.noContainers ?? false) &&
      order.invertedPacking === target.invertedPacking,
  )
})
const previewItems = computed(() => {
  const products = new Map<
    number,
    {
      productId: number
      skuCode: string
      model: string
      targetQuantity: number
      sourceQuantity: number
    }
  >()
  for (const [items, field] of [
    [targetDetails.value?.items ?? [], 'targetQuantity'],
    [sourceDetails.value?.items ?? [], 'sourceQuantity'],
  ] as const) {
    for (const item of items) {
      let product = products.get(item.productId)
      if (!product) {
        product = {
          productId: item.productId,
          skuCode: item.product.skuCode,
          model: item.product.model,
          targetQuantity: 0,
          sourceQuantity: 0,
        }
        products.set(item.productId, product)
      }
      product[field] += item.quantity
    }
  }
  return [...products.values()]
})
const canMerge = computed(
  () =>
    !isLoading.value &&
    !isPreviewLoading.value &&
    !isMerging.value &&
    targetDetails.value?.id === targetOrderId.value &&
    sourceDetails.value?.id === sourceOrderId.value &&
    Boolean(targetDetails.value?.items?.length && sourceDetails.value?.items?.length) &&
    !errorMessage.value,
)

async function open(): Promise<void> {
  targetOrderId.value = null
  sourceOrderId.value = null
  errorMessage.value = null
  visible.value = true
  isLoading.value = true
  try {
    orders.value = await warehouseApiClient.getOrders()
  } catch (error) {
    errorMessage.value =
      error instanceof ApiError ? error.message : 'Nie udało się pobrać zamówień.'
  } finally {
    isLoading.value = false
  }
}

watch(targetOrderId, () => {
  sourceOrderId.value = null
})
watch([targetOrderId, sourceOrderId, visible], async ([targetId, sourceId, isVisible]) => {
  const version = ++previewVersion
  targetDetails.value = null
  sourceDetails.value = null
  isPreviewLoading.value = false
  if (isVisible) errorMessage.value = null
  if (!isVisible || !targetId || !sourceId) return
  isPreviewLoading.value = true
  try {
    const [target, source] = await Promise.all([
      warehouseApiClient.getOrder(targetId),
      warehouseApiClient.getOrder(sourceId),
    ])
    if (version !== previewVersion) return
    if (
      !isEligible(target) ||
      !isEligible(source) ||
      target.contractorId !== source.contractorId ||
      target.orderType !== source.orderType ||
      (target.noContainers ?? false) !== (source.noContainers ?? false) ||
      target.invertedPacking !== source.invertedPacking
    ) {
      errorMessage.value =
        'Zamówienia zostały zmienione i nie spełniają już warunków scalania. Otwórz formularz ponownie, aby odświeżyć listę.'
      return
    }
    targetDetails.value = target
    sourceDetails.value = source
  } catch (error) {
    if (version === previewVersion) {
      errorMessage.value =
        error instanceof ApiError ? error.message : 'Nie udało się pobrać podglądu scalania.'
    }
  } finally {
    if (version === previewVersion) isPreviewLoading.value = false
  }
})

async function merge(): Promise<void> {
  if (!canMerge.value || !targetOrderId.value || !sourceOrderId.value) return
  isMerging.value = true
  try {
    const order = await warehouseApiClient.mergeOrders(targetOrderId.value, {
      sourceOrderId: sourceOrderId.value,
    })
    visible.value = false
    if (order.filesError) {
      toast.warning('Scalono zamówienia — problem z plikami', order.filesError)
    } else {
      toast.success(
        'Scalono zamówienia',
        `Pozycje i pliki znajdują się w zamówieniu ${order.orderNumber}.`,
      )
    }
    emit('merged')
  } catch (error) {
    errorMessage.value =
      error instanceof ApiError ? error.message : 'Nie udało się scalić zamówień.'
  } finally {
    isMerging.value = false
  }
}
</script>

<template>
  <Button type="button" label="Scal zamówienia" severity="secondary" outlined @click="open">
    <Merge :size="18" />
  </Button>
  <Dialog
    v-model:visible="visible"
    modal
    header="Scal zamówienia magazynowe"
    :closable="!isMerging"
    :close-on-escape="!isMerging"
    :style="{ width: 'min(900px, calc(100vw - 32px))' }"
  >
    <div class="warehouse-merge-dialog">
      <p>
        Wybierz zamówienie, które zachowasz, i drugie, którego pozycje chcesz do niego przenieść.
      </p>
      <label>
        <span>Zamówienie docelowe — pozostaje</span>
        <Select
          v-model="targetOrderId"
          :options="targetOptions"
          option-label="orderNumber"
          option-value="id"
          filter
          :loading="isLoading"
          :disabled="isLoading || isMerging"
          placeholder="Wybierz zamówienie docelowe"
        />
      </label>
      <label>
        <span>Zamówienie źródłowe — zostanie usunięte</span>
        <Select
          v-model="sourceOrderId"
          :options="sourceOptions"
          option-label="orderNumber"
          option-value="id"
          filter
          :disabled="!targetOrderId || isLoading || isMerging"
          placeholder="Wybierz zamówienie źródłowe"
        />
      </label>
      <Message v-if="!isLoading && targetOrderId && !sourceOptions.length" severity="info">
        Brak drugiego zamówienia z tym samym kontrahentem, typem i ustawieniami pakowania,
        dostępnego przed rozpoczęciem zbierania.
      </Message>
      <Message severity="info">
        Załączniki źródła zostaną przeniesione do zamówienia docelowego. Powstanie aktualny XLSX z
        pełną listą pozycji. Błąd obsługi plików nie cofnie scalania zamówień.
      </Message>
      <Message v-if="errorMessage" severity="error">{{ errorMessage }}</Message>
      <p v-if="isPreviewLoading" role="status">Ładowanie podglądu…</p>
      <template v-if="targetDetails && sourceDetails">
        <dl class="warehouse-merge-dialog__summary">
          <div>
            <dt>Kontrahent</dt>
            <dd>{{ targetDetails.company }}</dd>
          </div>
          <div>
            <dt>Pozostaje numer</dt>
            <dd>{{ targetDetails.orderNumber }}</dd>
          </div>
          <div>
            <dt>Pozostaje status</dt>
            <dd>{{ targetDetails.status.label }}</dd>
          </div>
          <div>
            <dt>Pozostaje termin</dt>
            <dd>{{ formatDate(targetDetails.dateTo) }}</dd>
          </div>
          <div>
            <dt>Termin źródła</dt>
            <dd>{{ formatDate(sourceDetails.dateTo) }}</dd>
          </div>
        </dl>
        <div class="warehouse-merge-dialog__table">
          <table>
            <caption>
              Pozycje po scaleniu
            </caption>
            <thead>
              <tr>
                <th>SKU / produkt</th>
                <th>Docelowe</th>
                <th>Źródłowe</th>
                <th>Razem</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in previewItems" :key="item.productId">
                <td>{{ item.skuCode }}<br />{{ item.model }}</td>
                <td>{{ item.targetQuantity }}</td>
                <td>{{ item.sourceQuantity }}</td>
                <td>
                  <strong>{{ item.targetQuantity + item.sourceQuantity }}</strong>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <Message severity="warn">
          Po zatwierdzeniu zamówienie {{ sourceDetails.orderNumber }} zostanie usunięte. Jego
          pozycje trafią do {{ targetDetails.orderNumber }}. Te same produkty zostaną zsumowane.
        </Message>
      </template>
    </div>
    <template #footer>
      <Button
        type="button"
        label="Anuluj"
        severity="secondary"
        outlined
        :disabled="isMerging"
        @click="visible = false"
      />
      <Button
        type="button"
        label="Scal i usuń źródło"
        :loading="isMerging"
        :disabled="!canMerge"
        @click="merge"
      />
    </template>
  </Dialog>
</template>

<style scoped>
.warehouse-merge-dialog {
  display: grid;
  gap: 1rem;
}
.warehouse-merge-dialog p {
  margin: 0;
}
.warehouse-merge-dialog label {
  display: grid;
  gap: 0.5rem;
}
.warehouse-merge-dialog__summary {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem 2rem;
  margin: 0;
}
.warehouse-merge-dialog__summary dt {
  color: var(--p-text-muted-color);
  font-size: 0.875rem;
}
.warehouse-merge-dialog__summary dd {
  margin: 0.25rem 0 0;
  font-weight: 600;
}
.warehouse-merge-dialog__table {
  max-height: 340px;
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
}
caption {
  text-align: left;
  font-weight: 600;
  padding-bottom: 0.75rem;
}
th,
td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid var(--p-content-border-color);
}
</style>
