<script setup lang="ts">
import { Download, FileUp, FolderOpen } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import { ref } from 'vue'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { useAppToast } from '@/composables/useAppToast'

const props = defineProps<{ orderId: number }>()
const visible = defineModel<boolean>('visible', { required: true })
const fileInput = ref<HTMLInputElement | null>(null)
const isUploading = ref(false)
const isDownloading = ref(false)
const toast = useAppToast()

function selectFiles(): void {
  fileInput.value?.click()
}

async function uploadFiles(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  if (!files.length) return

  isUploading.value = true
  try {
    await warehouseApiClient.uploadOrderFiles(props.orderId, files)
    toast.success('Pliki dodane', `Dodano ${files.length} ${files.length === 1 ? 'plik' : 'pliki'} do zamówienia.`)
  } finally {
    isUploading.value = false
  }
}

async function downloadFiles(): Promise<void> {
  isDownloading.value = true
  try {
    const { blob, filename } = await warehouseApiClient.downloadOrderFiles(props.orderId)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <Dialog v-model:visible="visible" modal :draggable="false" class="warehouse-files-dialog">
    <template #header>
      <div class="warehouse-files-dialog__header">
        <span><FolderOpen :size="19" /></span>
        <div><strong>Pliki zamówienia</strong><small>Dokumenty, zestawienia i materiały dla realizacji.</small></div>
      </div>
    </template>

    <div class="warehouse-files-dialog__content">
      <p>Możesz dodać maksymalnie 20 plików naraz, po 50 MB każdy.</p>
      <input
        ref="fileInput"
        class="warehouse-files-dialog__input"
        type="file"
        multiple
        accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.ods,.odt,.jpg,.jpeg,.png,.webp,.zip"
        @change="uploadFiles"
      >
      <div class="warehouse-files-dialog__actions">
        <Button label="Dodaj pliki" :loading="isUploading" @click="selectFiles"><FileUp :size="17" /></Button>
        <Button label="Pobierz wszystkie" severity="secondary" outlined :loading="isDownloading" @click="downloadFiles"><Download :size="17" /></Button>
      </div>
    </div>
  </Dialog>
</template>

<style scoped>
.warehouse-files-dialog__header { display:flex; align-items:center; gap:.75rem; }
.warehouse-files-dialog__header > span { display:grid; place-items:center; width:36px; height:36px; border-radius:8px; background:rgb(18 31 104 / 10%); color:var(--app-primary); }
.warehouse-files-dialog__header strong, .warehouse-files-dialog__header small { display:block; }
.warehouse-files-dialog__header strong { color:#0b2742; }
.warehouse-files-dialog__header small, .warehouse-files-dialog__content > p { margin:.2rem 0 0; color:var(--app-text-muted); font-size:.82rem; font-weight:700; line-height:1.45; }
.warehouse-files-dialog__content { display:grid; gap:1rem; min-width:min(430px,calc(100vw - 4rem)); }
.warehouse-files-dialog__input { display:none; }
.warehouse-files-dialog__actions { display:flex; flex-wrap:wrap; gap:.65rem; }
</style>
