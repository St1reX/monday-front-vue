<script setup lang="ts">
import { Boxes, Plus, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import type { ProductionElementForm } from './useProductCreateStepper'
defineProps<{ elements: ProductionElementForm[]; managingAsset: boolean }>()
const emit = defineEmits<{
  back: []
  next: []
  add: []
  remove: [index: number]
  selectFile: [payload: { event: FileUploadSelectEvent; index: number }]
}>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <Boxes :size="18" />
      <div>
        <h3>Elementy produkcyjne</h3>
        <p>Dodaj części, które trzeba przygotować do wyprodukowania jednej sztuki produktu.</p>
      </div>
    </div>
    <div v-if="elements.length" class="production-elements-list">
      <section
        v-for="(element, index) in elements"
        :key="element.id ?? `new-${index}`"
        class="production-element-card"
      >
        <div class="production-element-card__header">
          <strong>Element {{ index + 1 }}</strong
          ><Button
            type="button"
            label="Usuń"
            severity="danger"
            text
            size="small"
            @click="emit('remove', index)"
            ><template #icon><Trash2 :size="15" /></template
          ></Button>
        </div>
        <div class="product-form-grid product-form-grid--four">
          <label class="product-form-grid__wide"
            ><span>Nazwa</span
            ><InputText v-model="element.name" placeholder="np. Płaskownik" /></label
          ><label
            ><span>Potrzeba na 1 produkt</span
            ><InputNumber
              v-model="element.quantityPerProduct"
              :min="1"
              :use-grouping="false" /></label
          ><label
            ><span>Pozycja magazynowa</span
            ><InputText v-model="element.warehousePosition" placeholder="np. A-12" /></label
          ><label
            ><span>Dostępna ilość</span
            ><InputNumber v-model="element.currentStock" :min="0" :use-grouping="false" /></label
          ><label class="product-form-grid__wide"
            ><span>DXF</span
            ><FileUpload
              class="production-element-file"
              custom-upload
              accept=".dxf"
              :file-limit="1"
              :show-upload-button="false"
              :show-cancel-button="false"
              @select="emit('selectFile', { event: $event, index })"
              @remove="element.dxfFile = null"
              @clear="element.dxfFile = null"
              ><template #header="{ chooseCallback }"
                ><div class="file-picker">
                  <Button
                    type="button"
                    label="Wybierz DXF"
                    severity="secondary"
                    outlined
                    :disabled="managingAsset"
                    @click="chooseCallback"
                  /><span :title="element.dxfFile?.name || element.dxfFilePath || ''">{{
                    element.dxfFile?.name ||
                    element.dxfFilePath?.split('/').pop() ||
                    'Nie wybrano pliku'
                  }}</span>
                </div></template
              ><template #empty /></FileUpload
            ><small v-if="!element.dxfFile && !element.dxfFilePath"
              >Opcjonalny plik DXF elementu.</small
            ></label
          >
        </div>
      </section>
    </div>
    <p v-else class="empty-containers">Brak elementów produkcyjnych.</p>
    <div class="step-actions">
      <Button type="button" label="Dodaj element" severity="secondary" outlined @click="emit('add')"
        ><template #icon><Plus :size="15" /></template></Button
      ><span class="step-actions__spacer" /><Button
        type="button"
        label="Wstecz"
        severity="secondary"
        outlined
        @click="emit('back')"
      /><Button type="button" label="Dalej" @click="emit('next')" />
    </div>
  </div>
</template>
