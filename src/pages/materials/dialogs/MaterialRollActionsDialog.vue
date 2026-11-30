<script setup lang="ts">
import { Archive, Pencil, Printer, RotateCcw, Settings2, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

import type { MaterialRoll } from '@/types/material-inventory/responses/materialInventory.response.types'

const visible = defineModel<boolean>('visible', { required: true })
const props = defineProps<{
  roll: MaterialRoll | null
  archiveView: boolean
  canManage: boolean
  canWrite: boolean
}>()
const emit = defineEmits<{
  install: []
  edit: []
  archive: []
  unarchive: []
  delete: []
  print: []
}>()

function run(action: 'install' | 'edit' | 'archive' | 'unarchive' | 'delete' | 'print'): void {
  visible.value = false
  switch (action) {
    case 'install':
      emit('install')
      return
    case 'edit':
      emit('edit')
      return
    case 'archive':
      emit('archive')
      return
    case 'unarchive':
      emit('unarchive')
      return
    case 'delete':
      emit('delete')
      return
    case 'print':
      emit('print')
  }
}
</script>

<template>
  <Dialog v-model:visible="visible" modal :draggable="false" :style="{ width: 'min(390px, calc(100vw - 24px))' }">
    <template #header><strong>Akcje: {{ roll?.number }}</strong></template>

    <div class="roll-actions">
      <Button v-if="roll" type="button" label="Drukuj etykietę QR" severity="secondary" outlined @click="run('print')"><template #icon><Printer :size="16" /></template></Button>
      <template v-if="archiveView">
        <Button v-if="canWrite" type="button" label="Przywróć do rejestru" severity="secondary" outlined @click="run('unarchive')"><template #icon><RotateCcw :size="16" /></template></Button>
        <Button v-if="canManage" type="button" label="Usuń trwale" severity="danger" outlined @click="run('delete')"><template #icon><Trash2 :size="16" /></template></Button>
      </template>
      <template v-else-if="roll?.installedMachineId">
        <Button v-if="canWrite" type="button" label="Archiwizuj wałek" severity="secondary" outlined @click="run('archive')"><template #icon><Archive :size="16" /></template></Button>
      </template>
      <template v-else>
        <Button v-if="canWrite" type="button" label="Załóż na maszynę" severity="secondary" outlined @click="run('install')"><template #icon><Settings2 :size="16" /></template></Button>
        <Button v-if="canWrite" type="button" label="Edytuj wałek" severity="secondary" outlined @click="run('edit')"><template #icon><Pencil :size="16" /></template></Button>
        <Button v-if="canWrite" type="button" label="Archiwizuj wałek" severity="secondary" outlined @click="run('archive')"><template #icon><Archive :size="16" /></template></Button>
        <Button v-if="canManage" type="button" label="Usuń trwale" severity="danger" outlined @click="run('delete')"><template #icon><Trash2 :size="16" /></template></Button>
      </template>
    </div>
  </Dialog>
</template>

<style scoped>
.roll-actions { display: grid; gap: 9px; }.roll-actions :deep(.p-button) { justify-content: flex-start; }
</style>
