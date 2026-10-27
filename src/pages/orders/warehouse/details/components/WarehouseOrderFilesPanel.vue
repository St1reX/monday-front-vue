<script setup lang="ts">
import { Download, FileUp } from '@lucide/vue'
import Button from 'primevue/button'
import { ref } from 'vue'

import { warehouseApiClient } from '@/api/warehouse/WarehouseApiClient'
import { saveDownloadedFile } from '@/api/files/download'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'

const props = defineProps<{ canWrite: boolean; orderId: number; isReadOnly: boolean }>()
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
    const file = await warehouseApiClient.downloadOrderFiles(props.orderId)
    saveDownloadedFile(file)
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <div class="warehouse-order-files-panel">
    <p>Możesz dodać maksymalnie 20 plików naraz, po 50 MB każdy.</p>
    <input
      ref="fileInput"
      class="warehouse-order-files-panel__input"
      type="file"
      multiple
      accept=".pdf,.xlsx,.xls,.csv,.doc,.docx,.ods,.odt,.jpg,.jpeg,.png,.webp,.zip"
      :disabled="isReadOnly || !canWrite"
      @change="uploadFiles"
    >
    <div class="warehouse-order-files-panel__actions">
      <Button v-if="canWrite" label="Dodaj pliki" :loading="isUploading" :disabled="isReadOnly" @click="selectFiles"><FileUp :size="17" /></Button>
      <Button label="Pobierz wszystkie" severity="secondary" outlined :loading="isDownloading" @click="downloadFiles"><Download :size="17" /></Button>
    </div>
  </div>
</template>

<style scoped>
.warehouse-order-files-panel {
  display: grid;
  gap: 1rem;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  padding: 1rem;
  background: var(--app-bg);
}
.warehouse-order-files-panel > p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
  line-height: 1.45;
}
.warehouse-order-files-panel__input { display: none; }
.warehouse-order-files-panel__actions { display: flex; flex-wrap: wrap; gap: 0.65rem; }
</style>
