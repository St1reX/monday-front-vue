<script setup lang="ts">
import { computed } from 'vue'
import { CopyCheck, SearchX } from '@lucide/vue'
import Dialog from 'primevue/dialog'
import Tag from 'primevue/tag'

export type OrderItemDuplicate = {
  orderId: number
  orderName: string
  company: string | null
  dateTo: string | null
  quantity: number
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  product: { model: string; skuCode: string; quantity: number } | null
  duplicates: OrderItemDuplicate[]
}>()

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})
const title = computed(() => props.product?.model || 'Produkt')
const totalQuantity = computed(() =>
  (props.product?.quantity ?? 0) + props.duplicates.reduce((total, duplicate) => total + duplicate.quantity, 0),
)

function formatDate(value: string | null): string {
  if (!value) return 'Brak terminu'

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Brak terminu' : dateFormatter.format(date)
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    :style="{ width: 'min(680px, calc(100vw - 24px))' }"
  >
    <template #header>
      <div class="order-item-duplicates-dialog__header">
        <span><CopyCheck :size="20" /></span>
        <div>
          <strong>Duplikat produktu</strong>
          <small>{{ title }}<template v-if="product?.skuCode"> · {{ product.skuCode }}</template></small>
        </div>
      </div>
    </template>

    <div v-if="duplicates.length === 0" class="order-item-duplicates-dialog__empty">
      <SearchX :size="42" />
      <strong>Brak innych wystąpień</strong>
      <span>Produkt nie występuje w innym aktywnym zamówieniu tego działu.</span>
    </div>

    <div v-else class="order-item-duplicates-dialog__list">
      <article v-for="duplicate in duplicates" :key="duplicate.orderId">
        <div>
          <strong>{{ duplicate.orderName }}</strong>
          <span>{{ duplicate.company || 'Bez kontrahenta' }}</span>
        </div>
        <time :datetime="duplicate.dateTo || undefined">{{ formatDate(duplicate.dateTo) }}</time>
        <Tag :value="`${duplicate.quantity} szt.`" />
      </article>

      <footer>
        <span>Łącznie</span>
        <strong>{{ totalQuantity }} szt.</strong>
      </footer>
    </div>
  </Dialog>
</template>

<style scoped>
.order-item-duplicates-dialog__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.order-item-duplicates-dialog__header > span {
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius);
  background: var(--color-danger-50);
  color: var(--app-danger);
}

.order-item-duplicates-dialog__header div {
  display: grid;
  gap: 3px;
}

.order-item-duplicates-dialog__header strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-item-duplicates-dialog__header small {
  color: var(--app-text-muted);
  font-weight: 700;
}

.order-item-duplicates-dialog__empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  text-align: center;
}

.order-item-duplicates-dialog__empty strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-item-duplicates-dialog__list {
  display: grid;
  gap: 10px;
}

.order-item-duplicates-dialog__list article {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 16px;
  padding: 13px 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-item-duplicates-dialog__list article > div {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.order-item-duplicates-dialog__list footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--app-radius);
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.875rem;
  font-weight: 850;
}

.order-item-duplicates-dialog__list footer strong {
  font-size: 1rem;
}

.order-item-duplicates-dialog__list strong,
.order-item-duplicates-dialog__list span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.order-item-duplicates-dialog__list strong {
  color: var(--app-text);
  font-weight: 900;
}

.order-item-duplicates-dialog__list span,
.order-item-duplicates-dialog__list time {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 750;
}

@media (max-width: 560px) {
  .order-item-duplicates-dialog__list article {
    grid-template-columns: 1fr auto;
  }

  .order-item-duplicates-dialog__list article > div {
    grid-column: 1 / -1;
  }
}
</style>
