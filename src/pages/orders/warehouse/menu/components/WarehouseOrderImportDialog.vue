<script setup lang="ts">
import { ref, watch } from 'vue'
import { FileSpreadsheet, Plus, Trash2, Upload, WandSparkles } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'

import ContractorFormDialog from '@/pages/admin/sections/contractors/ContractorFormDialog.vue'
import { useWarehouseOrderImport } from '../composables/useWarehouseOrderImport'

const emit = defineEmits<{ created: [] }>()
const importer = useWarehouseOrderImport()
const isFileDragActive = ref(false)
const minimumDate = new Date()
minimumDate.setHours(0, 0, 0, 0)

watch(importer.visible, (visible) => {
  if (visible) void importer.open()
})

function open(): void {
  importer.visible.value = true
}

function selectFile(event: Event): void {
  const input = event.target as HTMLInputElement
  void importer.selectFile(input.files?.[0] ?? null)
  input.value = ''
}

function selectDroppedFile(event: DragEvent): void {
  isFileDragActive.value = false
  void importer.selectFile(event.dataTransfer?.files[0] ?? null)
}

async function createOrder(): Promise<void> {
  await importer.create()
  if (!importer.visible.value) emit('created')
}
</script>

<template>
  <Button type="button" label="Dodaj zamówienie" @click="open">
    <Plus :size="18" />
  </Button>
  <Dialog
    v-model:visible="importer.visible.value"
    modal
    header="Dodaj zamówienie"
    :style="{ width: 'min(1040px, calc(100vw - 32px))' }"
  >
    <div class="warehouse-import-dialog">
      <p class="warehouse-import-dialog__intro">
        Wypełnij dane i kliknij „Sprawdź”. Dopiero poprawna walidacja serwera odblokuje
        utworzenie zamówienia.
      </p>
      <div v-if="importer.isLoading.value" class="warehouse-import-dialog__loading">
        Ładuję dane formularza…
      </div>
      <template v-else>
        <section class="warehouse-import-dialog__section">
          <h3>Podstawowe dane</h3>
          <div class="warehouse-import-dialog__grid">
            <label>
              <span>Typ zamówienia</span>
              <Select
                :model-value="importer.orderType.value"
                :options="importer.orderTypeOptions"
                option-label="label"
                option-value="value"
                @update:model-value="importer.changeOrderType"
              />
            </label>
            <label v-if="!importer.isInternalOrder.value">
              <span>Kontrahent</span>
              <Select
                v-model="importer.selectedContractorId.value"
                :options="importer.contractors.value"
                option-label="name"
                option-value="id"
                filter
                placeholder="Wybierz kontrahenta"
                @update:model-value="importer.clearValidation"
              />
            </label>
            <label>
              <span>Termin realizacji</span>
              <DatePicker
                v-model="importer.dateTo.value"
                :min-date="minimumDate"
                date-format="dd.mm.yy"
                show-icon
                icon-display="input"
                placeholder="Wybierz termin"
                @update:model-value="importer.clearValidation"
              />
            </label>
          </div>
          <aside v-if="!importer.isInternalOrder.value" class="warehouse-import-dialog__new-contractor">
            <div>
              <strong>Nie ma kontrahenta na liście?</strong>
              <span>Dodaj go bez wychodzenia z formularza zamówienia.</span>
            </div>
            <Button
              type="button"
              severity="secondary"
              outlined
              @click="importer.openContractorDialog"
              ><Plus :size="16" /> Utwórz kontrahenta</Button
            >
          </aside>
        </section>

        <section v-if="!importer.isManualOrder.value" class="warehouse-import-dialog__section">
          <h3>Plik XLSX</h3>
          <label
            class="warehouse-import-dialog__file-drop"
            :class="{ 'is-drag-active': isFileDragActive }"
            @dragenter.prevent="isFileDragActive = true"
            @dragover.prevent
            @dragleave.prevent="isFileDragActive = false"
            @drop.prevent="selectDroppedFile"
          >
            <input type="file" accept=".xlsx,.xls" @change="selectFile">
            <FileSpreadsheet :size="22" />
            <span>
              <strong>{{ importer.file.value ? importer.fileName.value : 'Przeciągnij plik XLSX lub XLS tutaj' }}</strong>
              <small>{{ importer.file.value ? 'Kliknij, aby wybrać inny plik.' : 'lub kliknij, aby wybrać plik (maksymalnie 10 MB).' }}</small>
            </span>
          </label>
          <Message v-if="importer.fileReadError.value" severity="error" :closable="false">
            {{ importer.fileReadError.value }}
          </Message>
          <template v-if="importer.currentSheet.value">
            <div class="warehouse-import-dialog__mapping-controls">
              <div class="warehouse-import-dialog__mapping-header">
                <div>
                  <strong>Mapowanie kolumn</strong>
                  <p>Rozpoznane pola są ustawiane automatycznie. Możesz je zmienić przed sprawdzeniem pliku.</p>
                </div>
                <label class="warehouse-import-dialog__checkbox">
                  <Checkbox
                    :model-value="importer.firstRowIsHeader.value"
                    binary
                    @update:model-value="importer.setFirstRowIsHeader"
                  />
                  Pierwszy wiersz to nagłówek
                </label>
              </div>
              <div class="warehouse-import-dialog__mapping-source">
                <label>
                  <span>Arkusz z pozycjami</span>
                  <Select
                    :model-value="importer.selectedSheetIndex.value"
                    :options="importer.sheetOptions.value"
                    option-label="label"
                    option-value="value"
                    @update:model-value="importer.selectSheet"
                  />
                </label>
              </div>
              <div class="warehouse-import-dialog__mapping-fields">
                <label>
                  <span>SKU / BOM / kod</span>
                  <Select
                    v-model="importer.mapping.value.skuColumn"
                    :options="importer.columnOptions.value"
                    option-label="label"
                    option-value="value"
                    @change="importer.clearValidation"
                  />
                </label>
                <label>
                  <span>Ilość</span>
                  <Select
                    v-model="importer.mapping.value.quantityColumn"
                    :options="importer.columnOptions.value"
                    option-label="label"
                    option-value="value"
                    @change="importer.clearValidation"
                  />
                </label>
                <label>
                  <span>Dział dla nowych produktów</span>
                  <Select
                    v-model="importer.mapping.value.departmentColumn"
                    :options="importer.columnOptions.value"
                    option-label="label"
                    option-value="value"
                    show-clear
                    @change="importer.clearValidation"
                  />
                </label>
                <label>
                  <span>Nazwa / model dla nowych produktów</span>
                  <Select
                    v-model="importer.mapping.value.modelColumn"
                    :options="importer.columnOptions.value"
                    option-label="label"
                    option-value="value"
                    show-clear
                    @change="importer.clearValidation"
                  />
                </label>
              </div>
            </div>
            <div class="warehouse-import-dialog__preview">
              <FileSpreadsheet :size="18" /> <strong>Podgląd pierwszych wierszy</strong>
              <table>
                <tbody>
                  <tr v-for="(row, rowIndex) in importer.previewRows.value" :key="rowIndex">
                    <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </section>

        <section v-else class="warehouse-import-dialog__section">
          <div class="warehouse-import-dialog__section-heading">
            <div>
              <h3>
                {{ importer.isInternalOrder.value ? 'Pozycje zamówienia wewnętrznego' : 'Pozycje małego zamówienia' }}
              </h3>
              <p v-if="importer.isInternalOrder.value">
                Wpisz SKU i ilość. Po sprawdzeniu i utworzeniu zamówienie od razu trafi do odpowiednich działów.
              </p>
              <p v-else>Wpisz SKU i ilość. Dane przejdą tę samą walidację serwera co import XLSX.</p>
            </div>
            <Button type="button" severity="secondary" outlined @click="importer.addManualItem"
              ><Plus :size="16" /> Dodaj pozycję</Button
            >
          </div>
          <div class="warehouse-import-dialog__manual-table">
            <table>
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Ilość</th>
                  <th aria-label="Usuń" />
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in importer.manualItems.value" :key="index">
                  <td>
                    <InputText
                      v-model="item.skuCode"
                      placeholder="SKU"
                      @input="importer.clearValidation"
                    />
                  </td>
                  <td>
                    <InputText
                      v-model="item.quantity"
                      inputmode="numeric"
                      placeholder="Ilość"
                      @input="importer.clearValidation"
                    />
                  </td>
                  <td>
                    <Button
                      type="button"
                      severity="secondary"
                      text
                      rounded
                      aria-label="Usuń pozycję"
                      @click="importer.removeManualItem(index)"
                      ><Trash2 :size="16"
                    /></Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <Message
          v-if="importer.validation.value"
          :severity="importer.validation.value.valid ? 'success' : 'error'"
          :closable="false"
        >
          <template v-if="importer.validation.value.valid"
            >Sprawdzono {{ importer.validation.value.itemsCount }} pozycji. Rozpoznano
            {{ importer.validation.value.resolvedItemsCount }}, a
            {{ importer.validation.value.newProducts.length }} produktów zostanie
            utworzonych.</template
          >
          <ul v-else>
            <li v-for="(issue, index) in importer.validation.value.issues" :key="index">
              {{ issue.row ? `Wiersz ${issue.row}: ` : '' }}{{ issue.message }}
            </li>
          </ul>
        </Message>
        <footer class="warehouse-import-dialog__actions">
          <Button type="button" severity="secondary" text label="Anuluj" @click="importer.close" />
          <Button
            type="button"
            severity="secondary"
            outlined
            class="warehouse-import-dialog__validate-button"
            :disabled="!importer.canValidate.value"
            :loading="importer.isValidating.value"
            @click="importer.validate"
            ><WandSparkles :size="17" /> {{ importer.isManualOrder.value ? 'Sprawdź pozycje' : 'Sprawdź plik' }}</Button
          >
          <Button
            type="button"
            :disabled="!importer.canCreate.value"
            :loading="importer.isCreating.value"
            @click="createOrder"
            ><Upload :size="17" /> Utwórz zamówienie</Button
          >
        </footer>
      </template>
    </div>
  </Dialog>
  <ContractorFormDialog
    v-model:visible="importer.contractorDialogVisible.value"
    :contractor="null"
    :courier-options="importer.courierOptions.value"
    :saving="importer.isAddingContractor.value"
    require-address
    @save="importer.addContractor"
  />
</template>

<style scoped>
.warehouse-import-dialog {
  display: grid;
  gap: 16px;
  padding-bottom: 2px;
}
.warehouse-import-dialog__intro {
  margin: 0;
  padding: 13px 15px;
  border: 1px solid color-mix(in srgb, var(--app-primary) 16%, var(--app-border));
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--app-primary) 5%, var(--color-white));
  color: var(--app-text-soft);
  font-weight: 650;
  line-height: 1.5;
}
.warehouse-import-dialog__section {
  display: grid;
  gap: 14px;
  padding: 18px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--color-white);
  box-shadow: 0 7px 18px rgba(15, 23, 42, 0.035);
}
.warehouse-import-dialog h3 {
  margin: 0;
  color: var(--app-text);
  font-size: 1.02rem;
  font-weight: 900;
}
.warehouse-import-dialog__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-import-dialog__mapping-controls {
  display: grid;
  gap: 14px;
  padding: 16px;
  border: 1px solid color-mix(in srgb, var(--app-primary) 16%, var(--app-border));
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--app-primary) 4%, var(--color-white));
}
.warehouse-import-dialog__mapping-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.warehouse-import-dialog__mapping-header > div {
  display: grid;
  gap: 3px;
}
.warehouse-import-dialog__mapping-header strong {
  color: var(--app-text);
  font-size: 0.92rem;
  font-weight: 850;
}
.warehouse-import-dialog__mapping-header p {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 650;
}
.warehouse-import-dialog__mapping-source {
  display: grid;
  grid-template-columns: minmax(220px, 360px);
  align-items: end;
  gap: 12px;
  padding-bottom: 14px;
  border-bottom: 1px solid color-mix(in srgb, var(--app-primary) 13%, var(--app-border));
}
.warehouse-import-dialog__mapping-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-import-dialog__section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.warehouse-import-dialog__section-heading p {
  margin: 4px 0 0;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 600;
}
.warehouse-import-dialog__manual-table {
  overflow-x: auto;
}
.warehouse-import-dialog__manual-table table {
  width: 100%;
  border-collapse: collapse;
}
.warehouse-import-dialog__manual-table th,
.warehouse-import-dialog__manual-table td {
  padding: 8px;
  border-bottom: 1px solid var(--app-border);
  text-align: left;
}
.warehouse-import-dialog__manual-table th:last-child,
.warehouse-import-dialog__manual-table td:last-child {
  width: 52px;
  text-align: center;
}
.warehouse-import-dialog__manual-table :deep(.p-inputtext) {
  width: 100%;
}
.warehouse-import-dialog label {
  display: grid;
  gap: 6px;
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 750;
}
.warehouse-import-dialog__new-contractor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.84rem;
}
.warehouse-import-dialog__new-contractor div {
  display: grid;
  gap: 3px;
}
.warehouse-import-dialog__new-contractor strong {
  color: var(--app-text);
}
.warehouse-import-dialog__new-contractor span {
  font-size: 0.78rem;
}
.warehouse-import-dialog__checkbox {
  display: flex !important;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}
.warehouse-import-dialog__preview {
  overflow: auto;
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
  color: var(--app-text-soft);
  font-size: 0.8rem;
}
.warehouse-import-dialog__file-drop {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  min-height: 76px;
  padding: 14px;
  border: 1px dashed var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 650;
  cursor: pointer;
  transition: border-color .15s ease, background-color .15s ease;
}
.warehouse-import-dialog__file-drop:hover,
.warehouse-import-dialog__file-drop.is-drag-active {
  border-color: var(--app-primary);
  background: color-mix(in srgb, var(--app-primary) 7%, var(--color-white));
}
.warehouse-import-dialog__file-drop input {
  display: none;
}
.warehouse-import-dialog__file-drop span {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.warehouse-import-dialog__file-drop strong {
  overflow: hidden;
  color: var(--app-text-soft);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-import-dialog__file-drop small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 600;
}
.warehouse-import-dialog__preview strong {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}
.warehouse-import-dialog__preview table {
  width: 100%;
  border-collapse: collapse;
}
.warehouse-import-dialog__preview td {
  min-width: 120px;
  padding: 7px 9px;
  border: 1px solid var(--app-border);
  white-space: nowrap;
}
.warehouse-import-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding-top: 4px;
}
.warehouse-import-dialog__validate-button {
  min-width: 168px;
  font-weight: 850;
  transition: background-color .15s ease, border-color .15s ease, color .15s ease, box-shadow .15s ease;
}
.warehouse-import-dialog__validate-button:not(:disabled) {
  border-color: var(--app-primary) !important;
  background: var(--app-primary) !important;
  box-shadow: 0 5px 14px color-mix(in srgb, var(--app-primary) 28%, transparent);
  color: var(--color-white) !important;
}
.warehouse-import-dialog__validate-button:disabled {
  border-color: #cbd5e1 !important;
  background: var(--app-border) !important;
  color: var(--app-default-entity-color) !important;
  cursor: not-allowed;
  opacity: 1 !important;
}
.warehouse-import-dialog__loading {
  padding: 36px;
  color: var(--app-text-muted);
  text-align: center;
}
@media (max-width: 760px) {
  .warehouse-import-dialog__grid,
  .warehouse-import-dialog__mapping-fields {
    grid-template-columns: 1fr;
  }
  .warehouse-import-dialog__mapping-header,
  .warehouse-import-dialog__mapping-source {
    align-items: stretch;
    flex-direction: column;
    grid-template-columns: 1fr;
  }
  .warehouse-import-dialog__checkbox {
    white-space: normal;
  }
  .warehouse-import-dialog__actions {
    flex-wrap: wrap;
  }
}
</style>
