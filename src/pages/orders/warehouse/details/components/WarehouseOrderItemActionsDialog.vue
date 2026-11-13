<script setup lang="ts">
import { Package, Trash2 } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { orderStatusCodes } from '@/constants/orders/orders.const'
import {
  warehouseItemStatusCodes,
  warehouseOrderStatusCodes,
  warehouseOrderUsesPallets,
} from '@/constants/warehouse/warehouseWorkflow.const'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type {
  WarehouseOrder,
  WarehouseOrderItem,
  WarehousePallet,
} from '@/types/warehouse/responses/warehouse.response.types'
import { getStatusColor } from '@/utils/styles/statusUtils'

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  order: WarehouseOrder | null
  item: WarehouseOrderItem | null
  refreshOrder: () => Promise<void>
}>()

const confirm = useAppConfirm()
const toast = useAppToast()
const errorPalletId = ref<number | null>(null)
const warehousePallets = ref<WarehousePallet[]>([])
const canSendErrorToDepartment = computed(
  () => props.order?.status.code === warehouseOrderStatusCodes.inProductionShortages,
)
const canAddErrorToPallet = computed(() =>
  [warehouseOrderStatusCodes.collecting, warehouseOrderStatusCodes.inProductionShortages].includes(
    props.order?.status.code as never,
  ),
)

watch(visible, (isVisible) => {
  if (!isVisible) return

  errorPalletId.value = null
  warehousePallets.value = []
  if (
    props.item?.status.code === warehouseItemStatusCodes.error &&
    props.order &&
    warehouseOrderUsesPallets(props.order.orderType)
  ) {
    void warehouseApiClient.getPallets(props.order.id).then((pallets) => {
      warehousePallets.value = pallets
    })
  }
})

async function closeAfterChange(message: string): Promise<void> {
  await props.refreshOrder()
  visible.value = false
  toast.success(message)
}

function deleteItem(): void {
  if (!props.order || !props.item) return

  const { item, order } = props
  const departmentOrder = item.departmentOrder
  const deletesDepartmentOrder = departmentOrder?.itemCount === 1
  confirm.require({
    header: 'Usunąć pozycję z zamówienia?',
    message: deletesDepartmentOrder
      ? `To ostatnia pozycja zamówienia działowego ${departmentOrder?.name ?? `#${departmentOrder?.id}`}. Usunięte zostanie również całe zamówienie działowe wraz z jego przypisaniami.`
      : departmentOrder
        ? 'Pozycja zostanie trwale usunięta z zamówienia magazynowego oraz z powiązanego zamówienia działowego.'
        : 'Pozycja zostanie trwale usunięta z zamówienia magazynowego.',
    acceptLabel: 'Usuń',
    accept: async () => {
      await warehouseApiClient.deleteItem(order.id, item.id)
      await closeAfterChange('Pozycja została usunięta')
    },
  })
}

function sendErrorItemToDepartment(): void {
  if (!props.order || !props.item) return

  const { item, order } = props
  const existingDepartmentOrder = order.departmentProgress.some(
    (departmentOrder) =>
      departmentOrder.department.id === item.product.department.id &&
      departmentOrder.status?.code !== orderStatusCodes.sentToWarehouse,
  )
  confirm.require({
    header: existingDepartmentOrder ? 'Wysłać pozycję do działu?' : 'Utworzyć zamówienie działowe?',
    message: existingDepartmentOrder
      ? 'Pozycja wróci do aktywnego zamówienia wybranego działu.'
      : `Dla działu ${item.product.department.name} nie ma aktywnego zamówienia. System utworzy je i przekaże do niego pozycję.`,
    acceptLabel: existingDepartmentOrder ? 'Wyślij do działu' : 'Utwórz i wyślij',
    accept: async () => {
      await warehouseApiClient.sendErrorItemToDepartment(order.id, item.id, !existingDepartmentOrder)
      await closeAfterChange(
        existingDepartmentOrder
          ? 'Pozycja została wysłana do działu'
          : 'Utworzono zamówienie działowe i wysłano pozycję',
      )
    },
  })
}

function addErrorItemToPallet(): void {
  if (!props.order || !props.item || !errorPalletId.value) return

  const { item, order } = props
  const pallet = warehousePallets.value.find((candidate) => candidate.id === errorPalletId.value)
  confirm.require({
    header: 'Dodać pozycję do palety?',
    message: `Pozycja zostanie oznaczona jako zebrana i przypisana do palety ${pallet?.name ?? '-'}.`,
    acceptLabel: 'Dodaj do palety',
    accept: async () => {
      await warehouseApiClient.addErrorItemToPallet(order.id, item.id, errorPalletId.value!)
      await closeAfterChange('Pozycja została dodana do palety')
    },
  })
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    header="Akcje pozycji"
    :draggable="false"
    class="warehouse-order-item-actions-dialog"
  >
    <div v-if="item" class="warehouse-order-item-actions-dialog__content">
      <header class="warehouse-order-item-actions-dialog__summary">
        <div class="warehouse-order-item-actions-dialog__icon"><Package :size="21" /></div>
        <div>
          <strong>{{ item.product.skuCode }}</strong>
          <span>{{ item.product.model }}</span>
          <small>{{ item.product.department.name }} · {{ item.quantity }} szt.</small>
        </div>
        <Tag
          :value="item.status.label"
          :style="{ backgroundColor: getStatusColor(item.status) }"
          class="warehouse-order-item-actions-dialog__status"
        />
      </header>

      <section
        v-if="item.status.code === warehouseItemStatusCodes.error"
        class="warehouse-order-item-actions-dialog__section"
      >
        <Message severity="error">{{ item.errorReason || 'Pozycja wymaga decyzji magazynu.' }}</Message>
        <div class="warehouse-order-item-actions-dialog__action-list">
          <Button v-if="canSendErrorToDepartment" severity="secondary" outlined @click="sendErrorItemToDepartment">
            <span>Wyślij do działu</span>
          </Button>
          <template v-if="order && warehouseOrderUsesPallets(order.orderType) && canAddErrorToPallet">
            <Select
              v-model="errorPalletId"
              :options="warehousePallets"
              option-label="name"
              option-value="id"
              placeholder="Wybierz paletę magazynową"
            />
            <Button severity="secondary" outlined :disabled="!errorPalletId" @click="addErrorItemToPallet">
              <span>Dodaj do palety magazynowej</span>
            </Button>
          </template>
        </div>
      </section>

      <section class="warehouse-order-item-actions-dialog__danger-zone">
        <div>
          <strong>Usunięcie pozycji</strong>
          <p>Akcja jest trwała i usuwa także wszystkie jej powiązania.</p>
        </div>
        <Button severity="danger" outlined @click="deleteItem">
          <Trash2 :size="17" />
          <span>Usuń z zamówienia</span>
        </Button>
      </section>
    </div>
    <template #footer>
      <Button label="Zamknij" severity="secondary" text @click="visible = false" />
    </template>
  </Dialog>
</template>

<style scoped>
.warehouse-order-item-actions-dialog__content {
  display: grid;
  gap: 1rem;
  min-width: min(460px, calc(100vw - 4rem));
}
.warehouse-order-item-actions-dialog__summary {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 0.75rem;
  align-items: center;
  padding: 0.85rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: linear-gradient(135deg, var(--app-surface-tinted), var(--app-surface));
}
.warehouse-order-item-actions-dialog__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
  line-height: 0;
}
.warehouse-order-item-actions-dialog__summary strong,
.warehouse-order-item-actions-dialog__summary span,
.warehouse-order-item-actions-dialog__summary small {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-order-item-actions-dialog__summary strong { color: var(--app-text-heading); font-size: 0.95rem; }
.warehouse-order-item-actions-dialog__summary span { margin-top: 0.12rem; color: var(--app-text-muted); font-size: 0.81rem; font-weight: 700; }
.warehouse-order-item-actions-dialog__summary small { margin-top: 0.24rem; color: var(--app-text-muted); font-size: 0.72rem; font-weight: 750; }
.warehouse-order-item-actions-dialog__status,
.warehouse-order-item-actions-dialog__status :deep(.p-tag-label) { color: var(--color-white) !important; font-weight: 800; white-space: nowrap; }
.warehouse-order-item-actions-dialog__section,
.warehouse-order-item-actions-dialog__action-list { display: grid; gap: 0.75rem; }
.warehouse-order-item-actions-dialog__action-list { gap: 0.55rem; }
.warehouse-order-item-actions-dialog__section :deep(.p-message) { margin: 0; }
.warehouse-order-item-actions-dialog__action-list :deep(.p-button) { justify-content: center; width: 100%; }
.warehouse-order-item-actions-dialog__danger-zone {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 1rem;
  align-items: center;
  border: 1px solid var(--app-danger-border);
  border-radius: var(--app-radius-lg);
  padding: 0.85rem;
  background: var(--app-danger-bg);
}
.warehouse-order-item-actions-dialog__danger-zone strong { display: block; color: var(--app-danger-strong); font-size: 0.88rem; }
.warehouse-order-item-actions-dialog__danger-zone p { margin: 0.2rem 0 0; color: var(--app-danger-strong); font-size: 0.75rem; font-weight: 650; line-height: 1.35; }
.warehouse-order-item-actions-dialog__danger-zone :deep(.p-button) { width: auto; white-space: nowrap; }
@media (max-width: 760px) {
  .warehouse-order-item-actions-dialog__content { min-width: 0; }
  .warehouse-order-item-actions-dialog__danger-zone { grid-template-columns: 1fr; gap: 0.7rem; }
  .warehouse-order-item-actions-dialog__danger-zone :deep(.p-button) { width: 100%; }
}
</style>
