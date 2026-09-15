<script setup lang="ts">
import { Archive, Download, RefreshCw, RotateCcw } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

defineProps<{ archived: boolean }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{
  archiveOrRestore: []
  export: []
  refresh: []
}>()

function close(): void {
  visible.value = false
}

function refreshOrder(): void {
  emit('refresh')
  close()
}

function exportProducts(): void {
  emit('export')
  close()
}

function archiveOrRestore(): void {
  emit('archiveOrRestore')
  close()
}
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    :draggable="false"
    header="Akcje zamówienia"
    class="warehouse-actions-dialog"
  >
    <div class="warehouse-actions-dialog__list">
      <Button severity="secondary" outlined @click="refreshOrder">
        <RefreshCw :size="18" /><span
          ><strong>Odśwież</strong><small>Pobiera aktualne dane zamówienia.</small></span
        >
      </Button>
      <Button severity="secondary" outlined @click="exportProducts">
        <Download :size="18" /><span
          ><strong>Pobierz zestawienie produktów</strong
          ><small>Tworzy plik XLSX z pozycjami magazynu.</small></span
        >
      </Button>
      <Button
        :severity="archived ? 'secondary' : 'danger'"
        :outlined="archived"
        @click="archiveOrRestore"
      >
        <RotateCcw v-if="archived" :size="18" /><Archive v-else :size="18" />
        <span
          ><strong>{{ archived ? 'Przywróć z archiwum' : 'Archiwizuj' }}</strong
          ><small>{{
            archived ? 'Przywraca zamówienie na aktywną listę.' : 'Oznacza zamówienie jako wysłane.'
          }}</small></span
        >
      </Button>
    </div>
  </Dialog>
</template>

<style scoped>
.warehouse-actions-dialog__list {
  display: grid;
  gap: 9px;
}
.warehouse-actions-dialog__list :deep(.p-button) {
  justify-content: flex-start;
  align-items: flex-start;
  text-align: left;
}
.warehouse-actions-dialog__list strong,
.warehouse-actions-dialog__list small {
  display: block;
}
.warehouse-actions-dialog__list small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-weight: 600;
}
</style>
