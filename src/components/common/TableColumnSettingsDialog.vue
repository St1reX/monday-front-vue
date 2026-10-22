<script setup lang="ts">
import { computed } from 'vue'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import OrderList from 'primevue/orderlist'
import Tag from 'primevue/tag'

import type { TableColumnDefinition } from '@/composables/ui/tables/useTableColumns'

const props = defineProps<{
  visible: boolean
  columns: readonly TableColumnDefinition[]
  columnOrder: string[]
  visibleColumnKeys: string[]
}>()

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  'update:columnOrder': [columnOrder: string[]]
  'update:visibleColumnKeys': [visibleColumnKeys: string[]]
}>()

const orderedColumns = computed({
  get: () => {
    const columnsByKey = new Map(props.columns.map((column) => [column.key, column]))
    const ordered = props.columnOrder
      .map((key) => columnsByKey.get(key))
      .filter((column): column is TableColumnDefinition => Boolean(column))

    return [...ordered, ...props.columns.filter((column) => !props.columnOrder.includes(column.key))]
  },
  set: (columns: TableColumnDefinition[]) => {
    emit('update:columnOrder', columns.map((column) => column.key))
  },
})

const selectedColumnKeys = computed({
  get: () => props.visibleColumnKeys,
  set: (visibleColumnKeys: string[]) => emit('update:visibleColumnKeys', visibleColumnKeys),
})
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Widok tabeli"
    :draggable="false"
    :style="{ width: 'min(500px, calc(100vw - 24px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="table-column-settings-dialog">
      <p>Wybierz widoczne kolumny i ustaw ich kolejność. Ustawienie zapisuje się tylko dla Twojego konta.</p>

      <OrderList v-model="orderedColumns" data-key="key" :responsive="false">
        <template #option="{ option: column }">
          <label
            class="table-column-settings-dialog__option"
            :class="{ 'is-locked': column.locked }"
            :for="`table-column-${column.key}`"
          >
            <Checkbox
              v-model="selectedColumnKeys"
              :input-id="`table-column-${column.key}`"
              :value="column.key"
              :disabled="column.locked"
            />
            <span>{{ column.label }}</span>
            <Tag v-if="column.locked" value="Wymagana" severity="secondary" rounded />
          </label>
        </template>
      </OrderList>
    </div>
  </Dialog>
</template>

<style scoped>
.table-column-settings-dialog {
  display: grid;
  gap: 12px;
}

.table-column-settings-dialog > p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.88rem;
  line-height: 1.45;
}

.table-column-settings-dialog :deep(.p-orderlist) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}

.table-column-settings-dialog :deep(.p-orderlist-list-container) {
  grid-row: 1;
}

.table-column-settings-dialog :deep(.p-orderlist-controls) {
  grid-column: 2;
  grid-row: 1;
  align-self: center;
}

.table-column-settings-dialog__option {
  min-height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  color: var(--app-text);
  cursor: pointer;
  font-weight: 800;
}

.table-column-settings-dialog__option.is-locked {
  cursor: not-allowed;
  color: var(--app-text-muted);
}

.table-column-settings-dialog__option :deep(.p-tag) {
  margin-left: auto;
  font-size: 0.68rem;
}
</style>
