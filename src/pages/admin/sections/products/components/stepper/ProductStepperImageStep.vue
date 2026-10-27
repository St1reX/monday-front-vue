<script setup lang="ts">
import { Image } from '@lucide/vue'
import Button from 'primevue/button'
import FileUpload, {
  type FileUploadRemoveEvent,
  type FileUploadSelectEvent,
} from 'primevue/fileupload'
import type { Product } from '@/types/products/responses/products.response.types'
defineProps<{ product: Product | null; imageFile: File | null; managingAsset: boolean }>()
const emit = defineEmits<{
  back: []
  next: []
  select: [event: FileUploadSelectEvent]
  remove: [event: FileUploadRemoveEvent]
  clear: []
}>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <Image :size="18" />
      <div>
        <h3>Zdjęcie produktu</h3>
        <p>Jedno główne zdjęcie produktu z podglądem przed zapisem.</p>
      </div>
    </div>
    <section class="product-image-upload">
      <FileUpload
        class="product-image-upload__control"
        custom-upload
        accept="image/*"
        :file-limit="1"
        :show-upload-button="false"
        :show-cancel-button="false"
        @select="emit('select', $event)"
        @remove="emit('remove', $event)"
        @clear="emit('clear')"
        ><template #header="{ chooseCallback }"
          ><div class="product-image-upload__picker">
            <Button
              type="button"
              label="Wybierz zdjęcie"
              severity="secondary"
              outlined
              :disabled="managingAsset"
              @click="chooseCallback"
            /><span
              :title="imageFile?.name || product?.imagePath || product?.thumbnailPath || ''"
              >{{
                imageFile?.name ||
                product?.imagePath ||
                product?.thumbnailPath ||
                'Nie wybrano pliku'
              }}</span
            >
          </div></template
        ><template #empty
      /></FileUpload>
    </section>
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
