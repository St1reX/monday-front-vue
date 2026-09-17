<script setup lang="ts">
import { Plus, Search, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'

import type { WarehouseContainerItem, WarehousePackage, WarehousePallet } from '@/types/warehouse/types/warehouse.response.types'
import { warehouseItemStatusCodes, warehouseOrderStatusCodes } from '@/constants/warehouse/warehouseWorkflow.const'
import { palletItemSourceTypes } from '@/constants/pallets/pallets.const'

const search = defineModel<string>('search', { required: true })
const props = defineProps<{
  canManage: boolean
  isPackages: boolean
  isSaving: boolean
  orderStatusCode: string | undefined
  selected: WarehousePallet | WarehousePackage
}>()
const emit = defineEmits<{ move: [item: WarehouseContainerItem, add: boolean] }>()

function itemLabel(item: WarehouseContainerItem): string {
  return item.product?.skuCode ?? item.skuCode ?? `Pozycja #${item.id}`
}

function isLocked(item: WarehouseContainerItem): boolean {
  return !props.isPackages && props.orderStatusCode === warehouseOrderStatusCodes.inProductionShortages && item.sourceType === palletItemSourceTypes.warehouse && item.status?.code === warehouseItemStatusCodes.collected
}

function filterItems(items: WarehouseContainerItem[]): WarehouseContainerItem[] {
  const query = search.value.trim().toLowerCase()
  if (!query) return items

  return items.filter((item) =>
    [item.product?.skuCode, item.skuCode, item.product?.model, item.model]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(query)),
  )
}
</script>

<template>
  <div class="warehouse-container-items">
    <div class="warehouse-container-items__filterbar"><label><Search :size="18" /><InputText v-model="search" placeholder="Filtruj SKU lub model" /></label></div>
    <div class="warehouse-container-items__sections">
      <section>
        <header><h3>Produkty w {{ isPackages ? 'paczce' : 'palecie' }}</h3></header>
        <div v-if="filterItems(selected.items).length" class="warehouse-container-items__table-wrap">
          <table><thead><tr><th>Produkt</th><th>Ilość</th><th>Waga</th><th>Akcje</th></tr></thead><tbody>
            <tr v-for="item in filterItems(selected.items)" :key="item.id"><td><strong>{{ itemLabel(item) }}</strong><small>{{ item.product?.model ?? item.model ?? '-' }}</small><small v-if="isLocked(item)" class="warehouse-container-items__locked">Nie można zdjąć — zebrana w magazynie.</small></td><td>{{ item.quantity }}</td><td>{{ (item.totalWeightKg ?? 0).toFixed(2) }} kg</td><td><Button text rounded severity="danger" label="Usuń" :disabled="isSaving || !canManage || isLocked(item)" @click="emit('move', item, false)"><Trash2 :size="16" /></Button></td></tr>
          </tbody></table>
        </div>
        <p v-else>Brak produktów pasujących do filtra.</p>
      </section>
      <section>
        <header><h3>Produkty możliwe do dodania</h3></header>
        <div v-if="filterItems(selected.availableItems).length" class="warehouse-container-items__table-wrap">
          <table><thead><tr><th>Produkt</th><th>Ilość</th><th>Obecny kontener</th><th>Akcje</th></tr></thead><tbody>
            <tr v-for="item in filterItems(selected.availableItems)" :key="item.id"><td><strong>{{ itemLabel(item) }}</strong><small>{{ item.product?.model ?? item.model ?? '-' }}</small></td><td>{{ item.quantity }}</td><td>-</td><td><Button text rounded severity="success" label="Dodaj" :disabled="isSaving || !canManage" @click="emit('move', item, true)"><Plus :size="16" /></Button></td></tr>
          </tbody></table>
        </div>
        <p v-else>Brak produktów możliwych do dodania.</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.warehouse-container-items__filterbar { margin: 0 16px 16px; border: 1px solid var(--color-neutral-200); border-radius: 8px; padding: 10px; background: var(--color-neutral-50); }.warehouse-container-items__filterbar label { display: flex; align-items: center; gap: 8px; border: 1px solid var(--color-neutral-300); border-radius: 8px; padding: 0 10px; background: var(--color-white); color: var(--app-text-muted); }.warehouse-container-items__filterbar :deep(.p-inputtext) { width: 100%; border: 0; box-shadow: none; background: transparent; }
.warehouse-container-items__sections { display: grid; gap: 16px; padding: 0 16px 16px; }.warehouse-container-items__sections > section { border: 1px solid var(--color-neutral-200); border-radius: 8px; overflow: hidden; }.warehouse-container-items__sections header { padding: 11px; border-bottom: 1px solid var(--color-neutral-200); background: var(--color-neutral-50); }.warehouse-container-items__sections h3 { margin: 0; font-size: .9rem; }.warehouse-container-items__table-wrap { overflow: auto; }.warehouse-container-items__table-wrap table { width: 100%; min-width: 680px; border-collapse: collapse; }.warehouse-container-items__table-wrap th, .warehouse-container-items__table-wrap td { padding: 10px 12px; border-bottom: 1px solid var(--color-neutral-100); text-align: left; vertical-align: middle; }.warehouse-container-items__table-wrap th { background: var(--color-neutral-50); color: var(--app-text-muted); font-size: .72rem; font-weight: 900; text-transform: uppercase; }.warehouse-container-items__table-wrap tr:last-child td { border-bottom: 0; }.warehouse-container-items__table-wrap strong, .warehouse-container-items__table-wrap small { display: block; }.warehouse-container-items__table-wrap small { color: var(--app-text-muted); font-size: .75rem; }.warehouse-container-items__locked { display: inline-flex; margin-top: .3rem; border-radius: 999px; padding: .16rem .42rem; background: #e2e8f0; color: #475569 !important; font-size: .66rem !important; font-weight: 800; }.warehouse-container-items__sections > section > p { padding: 12px; }
</style>
