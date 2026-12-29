<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue'
import { Link2, Search } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Listbox from 'primevue/listbox'
import Message from 'primevue/message'
import Paginator from 'primevue/paginator'
import ProgressBar from 'primevue/progressbar'

import { dxfLibraryApiClient } from '@/api/dxf-library/DxfLibraryApiClient'
import { ApiError } from '@/api/errors'
import { productsApiClient } from '@/api/products/ProductsApiClient'
import AppImage from '@/components/common/AppImage.vue'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import type { DxfLibraryFile } from '@/types/dxf-library/responses/dxfLibrary.response.types'
import type { Product, ProductsPage } from '@/types/products/responses/products.response.types'
import type { DxfDrawing } from '../dxfPreview.worker'
import DxfPreview from './DxfPreview.vue'

const props = defineProps<{ file: DxfLibraryFile; drawing: DxfDrawing | null | undefined }>()
const emit = defineEmits<{ close: []; refresh: [] }>()
const toast = useAppToast()
const search = ref('')
const page = ref(1)
const pageSize = 20
const results = shallowRef<ProductsPage | null>(null)
const product = shallowRef<Product | null>(null)
const loading = ref(false)
const saving = ref(false)

watch(search, () => {
  page.value = 1
})
watch([search, page], ([value, currentPage], _, onCleanup) => {
  product.value = null
  results.value = null
  const term = value.trim()
  loading.value = !!term
  if (!term) return

  let active = true
  const timer = window.setTimeout(async () => {
    try {
      const response = await productsApiClient.getProductsPage({
        search: term,
        page: currentPage,
        pageSize,
      })
      if (active) results.value = response
    } catch {
      // Klient API wyświetla szczegóły błędu.
    } finally {
      if (active) loading.value = false
    }
  }, 250)
  onCleanup(() => {
    active = false
    window.clearTimeout(timer)
  })
})

async function assignFile() {
  const target = product.value
  if (!target || saving.value) return

  saving.value = true
  try {
    await dxfLibraryApiClient.assignFile(props.file.path, target.id)
    toast.success('Przypisano DXF do produktu', target.skuCode + ' · ' + target.model)
    emit('refresh')
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
      emit('refresh')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog
    visible
    modal
    header="Przypisz DXF do produktu"
    :style="{ width: 'min(680px, calc(100vw - 24px))' }"
    :draggable="false"
    :closable="!saving"
    :close-on-escape="!saving"
    @update:visible="!saving && emit('close')"
  >
    <div class="dxf-assignment">
      <div class="dxf-assignment__file">
        <DxfPreview :drawing="drawing" />
        <div>
          <strong>{{ file.name }}</strong>
          <small v-if="file.path.includes('/')">{{
            file.path.slice(0, file.path.lastIndexOf('/'))
          }}</small>
        </div>
      </div>

      <template v-if="!product">
        <IconField>
          <InputIcon><Search :size="16" /></InputIcon>
          <InputText
            v-model="search"
            autofocus
            placeholder="Szukaj produktu po SKU lub modelu"
            aria-label="Szukaj produktu po SKU lub modelu"
          />
        </IconField>
        <ProgressBar v-if="loading" mode="indeterminate" style="height: 4px" />
        <template v-else-if="results">
          <Listbox
            v-model="product"
            :options="results.items"
            option-label="skuCode"
            data-key="id"
            aria-label="Produkty"
            empty-message="Nie znaleziono produktów."
            scroll-height="min(35vh, 300px)"
          >
            <template #option="{ option }">
              <div class="dxf-assignment__option">
                <AppImage
                  :image-path="option.imagePath"
                  :thumbnail-path="option.thumbnailPath"
                  :alt="option.model"
                  fit="contain"
                />
                <div>
                  <strong>{{ option.skuCode }} · {{ option.model }}</strong>
                  <small
                    >{{ option.department.name }} · Pliki DXF ({{ option.dxfFiles.length }})</small
                  >
                </div>
              </div>
            </template>
          </Listbox>
          <Paginator
            v-if="results.total > pageSize"
            :first="(page - 1) * pageSize"
            :rows="pageSize"
            :total-records="results.total"
            :page-link-size="3"
            template="PrevPageLink PageLinks NextPageLink"
            @page="page = $event.page + 1"
          />
        </template>
        <Message v-else-if="search.trim()" severity="error">
          Nie udało się wczytać produktów. Zmień zapytanie lub spróbuj ponownie.
        </Message>
      </template>

      <template v-else>
        <div class="dxf-assignment__target">
          <AppImage
            :image-path="product.imagePath"
            :thumbnail-path="product.thumbnailPath"
            :alt="product.model"
            fit="contain"
          />
          <div>
            <strong>{{ product.skuCode }} · {{ product.model }}</strong>
            <small>{{ product.department.name }}</small>
            <Button
              text
              size="small"
              label="Zmień produkt"
              :disabled="saving"
              @click="product = null"
            />
          </div>
        </div>
        <Message severity="info">
          Po potwierdzeniu plik zniknie z biblioteki i trafi do tego produktu.
          <template v-if="product.dxfFiles.length">
            Dotychczasowe pliki DXF ({{ product.dxfFiles.length }}) pozostaną bez zmian.
          </template>
        </Message>
      </template>
    </div>
    <template #footer>
      <Button
        severity="secondary"
        outlined
        label="Anuluj"
        :disabled="saving"
        @click="emit('close')"
      />
      <Button
        label="Przypisz DXF"
        :disabled="!product || saving"
        :loading="saving"
        @click="assignFile"
      >
        <template #icon><Link2 :size="16" /></template>
      </Button>
    </template>
  </Dialog>
</template>

<style scoped>
.dxf-assignment {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  overflow-wrap: anywhere;
}
.dxf-assignment__file,
.dxf-assignment__option,
.dxf-assignment__target {
  display: flex;
  align-items: center;
  gap: 14px;
  white-space: normal;
}
.dxf-assignment__file,
.dxf-assignment__target {
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
}
.dxf-assignment__file .dxf-preview,
.dxf-assignment__target > :first-child {
  flex: none;
  width: min(32%, 150px);
  height: 100px;
  border-radius: var(--app-radius);
}
.dxf-assignment__option > :first-child {
  flex: none;
  width: 52px;
  height: 44px;
  border-radius: var(--app-radius-sm);
}
small {
  display: block;
  margin-top: 5px;
  color: var(--app-text-muted);
}
.p-inputtext {
  width: 100%;
}
</style>
