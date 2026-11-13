<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { FileUp, PackageCheck } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Tag from 'primevue/tag'

import type { LaserQueueItem } from '@/types/lasers/responses/lasers.response.types'

const props = defineProps<{
  visible: boolean
  item: LaserQueueItem | null
  isUploading: boolean
  error: string | null
}>()

const emit = defineEmits<{
  'update:visible': [value: boolean]
  submit: [file: File]
}>()

const selectedFile = ref<File | null>(null)

const skuCode = computed(() => props.item?.product.skuCode || '-')
const productName = computed(() => props.item?.product.model || 'Bez nazwy')
const hasProduct = computed(() => Boolean(props.item?.product.id))
const currentFiles = computed(() => props.item?.product.dxfFiles || [])

watch(
  () => props.visible,
  (visible) => {
    if (!visible) {
      selectedFile.value = null
    }
  },
)

function setVisible(value: boolean): void {
  emit('update:visible', value)
}

function selectFile(event: Event): void {
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] ?? null
}

function submitUpload(): void {
  if (!selectedFile.value) {
    return
  }

  emit('submit', selectedFile.value)
}
</script>

<template>
  <Dialog
    :visible="visible"
    modal
    :draggable="false"
    header="Upload DXF"
    class="laser-dxf-dialog"
    @update:visible="setVisible"
  >
    <form class="laser-dxf-upload" @submit.prevent="submitUpload">
      <section class="laser-dxf-upload__summary">
        <div>
          <span>SKU</span>
          <strong>{{ skuCode }}</strong>
        </div>
        <div>
          <span>Produkt</span>
          <strong>{{ productName }}</strong>
        </div>
        <div>
          <span>Dział</span>
          <strong>{{ item?.department.name || '-' }}</strong>
        </div>
      </section>

      <Message v-if="!hasProduct" severity="warn">
        Ta pozycja nie ma podpiętego produktu, więc nie ma gdzie przypisać pliku DXF.
      </Message>

      <Message v-if="error" severity="error">
        {{ error }}
      </Message>

      <section class="laser-dxf-upload__files">
        <header>
          <PackageCheck :size="17" />
          <strong>Obecne pliki</strong>
        </header>

        <div v-if="currentFiles.length" class="laser-dxf-upload__file-list">
          <Tag
            v-for="file in currentFiles"
            :key="file.id"
            severity="secondary"
            :value="file.originalName || file.filePath.split('/').pop() || 'DXF'"
          />
        </div>
        <small v-else>Brak plików DXF dla tego produktu.</small>
      </section>

      <label class="laser-dxf-upload__drop" :class="{ 'is-disabled': isUploading || !hasProduct }">
        <FileUp :size="24" />
        <strong>{{ selectedFile?.name || 'Wybierz plik DXF' }}</strong>
        <span>Akceptowane są tylko pliki z rozszerzeniem .dxf</span>
        <input type="file" accept=".dxf" :disabled="isUploading || !hasProduct" @change="selectFile" />
      </label>

      <footer class="laser-dxf-upload__actions">
        <Button
          type="button"
          label="Anuluj"
          severity="secondary"
          text
          :disabled="isUploading"
          @click="setVisible(false)"
        />
        <Button
          type="submit"
          label="Wgraj DXF"
          :loading="isUploading"
          :disabled="!selectedFile || !hasProduct"
        />
      </footer>
    </form>
  </Dialog>
</template>

<style scoped>
.laser-dxf-upload {
  width: min(560px, 86vw);
  display: grid;
  gap: 14px;
}

.laser-dxf-upload__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.laser-dxf-upload__summary div,
.laser-dxf-upload__files {
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
}

.laser-dxf-upload__summary span,
.laser-dxf-upload__drop span,
.laser-dxf-upload__files small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 750;
}

.laser-dxf-upload__summary strong {
  display: block;
  margin-top: 4px;
  color: var(--app-text);
  font-size: 0.9rem;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.laser-dxf-upload__files {
  display: grid;
  gap: 10px;
}

.laser-dxf-upload__files header {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--app-text);
  font-weight: 900;
}

.laser-dxf-upload__file-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.laser-dxf-upload__drop {
  min-height: 138px;
  display: grid;
  place-items: center;
  gap: 6px;
  padding: 18px;
  border: 1px dashed color-mix(in srgb, var(--color-primary-900) 32%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-primary-900) 4%, transparent);
  color: var(--app-primary);
  cursor: pointer;
  text-align: center;
}

.laser-dxf-upload__drop strong {
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 950;
}

.laser-dxf-upload__drop input {
  display: none;
}

.laser-dxf-upload__drop.is-disabled {
  opacity: var(--app-opacity-disabled);
  cursor: default;
}

.laser-dxf-upload__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 640px) {
  .laser-dxf-upload__summary {
    grid-template-columns: 1fr;
  }
}
</style>
