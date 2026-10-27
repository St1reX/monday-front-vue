<script setup lang="ts">
import { FileArchive, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import FileUpload, {
  type FileUploadRemoveEvent,
  type FileUploadSelectEvent,
} from 'primevue/fileupload'
import type { Product, ProductFile } from '@/types/products/responses/products.response.types'
defineProps<{
  product: Product | null
  mode: 'create' | 'edit'
  dxfFiles: File[]
  manufacturingFiles: File[]
  managingAsset: boolean
}>()
const emit = defineEmits<{
  back: []
  next: []
  dxfSelect: [event: FileUploadSelectEvent]
  dxfRemove: [event: FileUploadRemoveEvent]
  manufacturingSelect: [event: FileUploadSelectEvent]
  manufacturingRemove: [event: FileUploadRemoveEvent]
  deleteDxf: [id: number]
  deleteManufacturing: [id: number]
}>()
function label(count: number): string {
  return count ? (count === 1 ? 'Wybrano 1 plik' : `Wybrano ${count} plików`) : 'Nie wybrano pliku'
}
function name(file: ProductFile): string {
  return file.originalName || file.filePath.split('/').pop() || 'Plik'
}
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <FileArchive :size="18" />
      <div>
        <h3>Pliki produktu</h3>
        <p>DXF oraz pliki pomocnicze do produkcji.</p>
      </div>
    </div>
    <div class="file-grid">
      <section class="file-box">
        <h4>Pliki DXF</h4>
        <FileUpload
          class="product-file-upload"
          custom-upload
          multiple
          accept=".dxf"
          :show-upload-button="false"
          :show-cancel-button="false"
          @select="emit('dxfSelect', $event)"
          @remove="emit('dxfRemove', $event)"
          ><template #header="{ chooseCallback }"
            ><div class="file-picker">
              <Button
                type="button"
                :label="mode === 'edit' ? 'Dodaj DXF' : 'Wybierz DXF'"
                severity="secondary"
                outlined
                :disabled="managingAsset"
                @click="chooseCallback"
              /><span>{{ label(dxfFiles.length) }}</span>
            </div></template
          ><template #empty
        /></FileUpload>
        <ul v-if="product?.dxfFiles.length" class="selected-files">
          <li v-for="file in product.dxfFiles" :key="file.id">
            <span
              ><strong>{{ name(file) }}</strong
              ><small>{{ file.filePath }}</small></span
            ><button
              type="button"
              aria-label="Usuń DXF"
              :disabled="managingAsset"
              @click="emit('deleteDxf', file.id)"
            >
              <Trash2 :size="15" />
            </button>
          </li>
        </ul>
        <p v-else-if="!dxfFiles.length" class="empty-files">Brak plików DXF.</p>
      </section>
      <section class="file-box">
        <h4>Instrukcje wytwarzania</h4>
        <FileUpload
          class="product-file-upload"
          custom-upload
          multiple
          :show-upload-button="false"
          :show-cancel-button="false"
          @select="emit('manufacturingSelect', $event)"
          @remove="emit('manufacturingRemove', $event)"
          ><template #header="{ chooseCallback }"
            ><div class="file-picker">
              <Button
                type="button"
                :label="mode === 'edit' ? 'Dodaj pliki' : 'Wybierz pliki'"
                severity="secondary"
                outlined
                :disabled="managingAsset"
                @click="chooseCallback"
              /><span>{{ label(manufacturingFiles.length) }}</span>
            </div></template
          ><template #empty
        /></FileUpload>
        <ul v-if="product?.manufacturingFiles.length" class="selected-files">
          <li v-for="file in product.manufacturingFiles" :key="file.id">
            <span
              ><strong>{{ name(file) }}</strong
              ><small>{{ file.filePath }}</small></span
            ><button
              type="button"
              aria-label="Usuń plik wytwarzania"
              :disabled="managingAsset"
              @click="emit('deleteManufacturing', file.id)"
            >
              <Trash2 :size="15" />
            </button>
          </li>
        </ul>
        <p v-else-if="!manufacturingFiles.length" class="empty-files">Brak plików wytwarzania.</p>
      </section>
    </div>
    <div class="step-actions">
      <Button
        type="button"
        label="Wstecz"
        severity="secondary"
        outlined
        @click="emit('back')"
      /><Button type="button" label="Dalej" @click="emit('next')" />
    </div>
  </div>
</template>
