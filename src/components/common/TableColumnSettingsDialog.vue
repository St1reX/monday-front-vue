<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Checkbox from 'primevue/checkbox'
import Dialog from 'primevue/dialog'
import OrderList from 'primevue/orderlist'
import Slider from 'primevue/slider'
import Tag from 'primevue/tag'

import type {
  TableColumnDefinition,
  TableHeightSettings,
} from '@/composables/ui/tables/useTableColumns'

const props = defineProps<{
  visible: boolean
  columns: readonly TableColumnDefinition[]
  columnOrder: string[]
  visibleColumnKeys: string[]
  tableHeight?: number
  tableHeightSettings?: TableHeightSettings
}>()

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  'update:columnOrder': [columnOrder: string[]]
  'update:visibleColumnKeys': [visibleColumnKeys: string[]]
  'update:tableHeight': [tableHeight: number]
}>()

const orderedColumns = ref<TableColumnDefinition[]>([])
const selectedColumns = ref<TableColumnDefinition[]>([])

watch(
  () => props.visible,
  (visible) => {
    if (!visible) return

    orderedColumns.value = getOrderedColumns()
    selectedColumns.value = []
  },
  { immediate: true },
)

const selectedColumnKeys = computed({
  get: () => props.visibleColumnKeys,
  set: (visibleColumnKeys: string[]) => emit('update:visibleColumnKeys', visibleColumnKeys),
})

function getOrderedColumns(): TableColumnDefinition[] {
  const columnsByKey = new Map(props.columns.map((column) => [column.key, column]))
  const configuredColumns = props.columnOrder
    .map((key) => columnsByKey.get(key))
    .filter((column): column is TableColumnDefinition => Boolean(column))

  return [
    ...configuredColumns,
    ...props.columns.filter((column) => !props.columnOrder.includes(column.key)),
  ]
}

function updateColumnOrder(columns: Array<TableColumnDefinition | undefined>): void {
  const knownColumnKeys = new Set(props.columns.map((column) => column.key))
  const validColumns = columns.filter(
    (column): column is TableColumnDefinition => Boolean(column && knownColumnKeys.has(column.key)),
  )
  const validColumnKeys = new Set(validColumns.map((column) => column.key))
  const normalizedColumns = [
    ...validColumns,
    ...props.columns.filter((column) => !validColumnKeys.has(column.key)),
  ]

  orderedColumns.value = normalizedColumns
  emit('update:columnOrder', normalizedColumns.map((column) => column.key))
}

function updateSelectedColumns(columns: TableColumnDefinition[]): void {
  selectedColumns.value = columns.length ? [columns.at(-1)!] : []
}

function updateTableHeight(value: number | number[]): void {
  if (Array.isArray(value)) return

  emit('update:tableHeight', value)
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    header="Widok tabeli"
    :draggable="false"
    :style="{ width: 'min(760px, calc(100vw - 40px))' }"
    @update:visible="emit('update:visible', $event)"
  >
    <div class="table-column-settings-dialog">
      <p>Wybierz widoczne kolumny i ustaw ich kolejność. Ustawienie zapisuje się tylko dla Twojego konta.</p>

      <div
        v-if="typeof tableHeight === 'number' && tableHeightSettings"
        class="table-column-settings-dialog__height"
      >
        <div>
          <strong>Wysokość tabeli</strong>
          <span>{{ tableHeight }} px</span>
        </div>
        <Slider
          :model-value="tableHeight"
          :min="tableHeightSettings.min"
          :max="tableHeightSettings.max"
          :step="tableHeightSettings.step"
          aria-label="Wysokość tabeli"
          @update:model-value="updateTableHeight"
        />
      </div>

      <OrderList
        v-if="visible"
        :key="selectedColumns[0]?.key ?? 'no-selection'"
        :model-value="orderedColumns"
        :selection="selectedColumns"
        data-key="key"
        :responsive="false"
        scroll-height="min(600px, calc(100vh - 290px))"
        @update:model-value="updateColumnOrder"
        @update:selection="updateSelectedColumns"
      >
        <template #option="{ option: column }">
          <div
            class="table-column-settings-dialog__option"
            :class="{ 'is-locked': column.locked }"
          >
            <label :for="`table-column-${column.key}`" @click.stop>
              <Checkbox
                v-model="selectedColumnKeys"
                :input-id="`table-column-${column.key}`"
                :value="column.key"
                :disabled="column.locked"
              />
            </label>
            <span>{{ column.label }}</span>
            <Tag v-if="column.locked" value="Wymagana" severity="secondary" rounded />
          </div>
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

.table-column-settings-dialog__height {
  display: grid;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
}

.table-column-settings-dialog__height > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.table-column-settings-dialog__height strong {
  color: var(--app-text);
  font-size: 0.84rem;
}

.table-column-settings-dialog__height span {
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 800;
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
