<script setup lang="ts">
import { Archive, Download, FolderOpen, Link, RefreshCw, RotateCcw, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

defineProps<{ archived: boolean }>()
const visible = defineModel<boolean>('visible', { required: true })
const emit = defineEmits<{
  archiveOrRestore: []
  copyPublicLink: []
  export: []
  manageFiles: []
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

function manageFiles(): void {
  emit('manageFiles')
  close()
}

function copyPublicLink(): void {
  emit('copyPublicLink')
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
    class="warehouse-actions-dialog"
  >
    <template #header>
      <div class="warehouse-actions-dialog__header">
        <span><Settings2 :size="19" /></span>
        <div><strong>Akcje zamówienia</strong><small>Zarządzaj widokiem i realizacją zamówienia.</small></div>
      </div>
    </template>
    <div class="warehouse-actions-dialog__list">
      <Button class="warehouse-actions-dialog__action" severity="secondary" outlined @click="refreshOrder">
        <span class="warehouse-actions-dialog__icon"><RefreshCw :size="18" /></span><span
          ><strong>Odśwież dane</strong><small>Pobiera najnowszy stan zamówienia i jego pozycji.</small></span
        >
      </Button>
      <Button class="warehouse-actions-dialog__action" severity="secondary" outlined @click="exportProducts">
        <span class="warehouse-actions-dialog__icon"><Download :size="18" /></span><span
          ><strong>Pobierz zestawienie produktów</strong
          ><small>Tworzy plik XLSX z pozycjami magazynu.</small></span
        >
      </Button>
      <Button class="warehouse-actions-dialog__action" severity="secondary" outlined @click="manageFiles">
        <span class="warehouse-actions-dialog__icon"><FolderOpen :size="18" /></span><span
          ><strong>Pliki zamówienia</strong><small>Dodaj dokumenty lub pobierz wszystkie w ZIP-ie.</small></span
        >
      </Button>
      <Button class="warehouse-actions-dialog__action" severity="secondary" outlined @click="copyPublicLink">
        <span class="warehouse-actions-dialog__icon"><Link :size="18" /></span><span
          ><strong>Kopiuj link dla kontrahenta</strong><small>Udostępnia publiczny podgląd realizacji zamówienia.</small></span
        >
      </Button>
      <Button
        severity="secondary"
        outlined
        class="warehouse-actions-dialog__action"
        @click="archiveOrRestore"
      >
        <span class="warehouse-actions-dialog__icon"><RotateCcw v-if="archived" :size="18" /><Archive v-else :size="18" /></span>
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
  gap: 0.65rem;
  min-width: min(440px, calc(100vw - 4rem));
}
.warehouse-actions-dialog__header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}
.warehouse-actions-dialog__header > span,
.warehouse-actions-dialog__icon {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: rgb(18 31 104 / 10%);
  color: var(--app-primary);
}
.warehouse-actions-dialog__header strong,
.warehouse-actions-dialog__header small {
  display: block;
}
.warehouse-actions-dialog__header strong { color: #0b2742; }
.warehouse-actions-dialog__header small {
  margin-top: 0.15rem;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}
.warehouse-actions-dialog__action:deep(.p-button) {
  width: 100%;
}
.warehouse-actions-dialog__list :deep(.p-button) {
  min-height: 72px;
  justify-content: flex-start;
  align-items: center;
  gap: 0.75rem;
  border-radius: 8px;
  padding: 0.75rem;
  text-align: left;
}
.warehouse-actions-dialog__list strong,
.warehouse-actions-dialog__list small {
  display: block;
}
.warehouse-actions-dialog__list small {
  margin-top: 0.2rem;
  color: var(--app-text-muted);
  font-weight: 600;
}
</style>
