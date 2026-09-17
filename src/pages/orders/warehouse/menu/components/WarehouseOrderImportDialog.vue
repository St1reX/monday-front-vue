<script setup lang="ts">
import { watch } from 'vue'
import { FileSpreadsheet, Plus, Trash2, Upload, WandSparkles } from '@lucide/vue'
import Button from 'primevue/button'
import Checkbox from 'primevue/checkbox'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import FileUpload, { type FileUploadSelectEvent } from 'primevue/fileupload'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'

import ContractorFormDialog from '@/pages/admin/components/contractors/ContractorFormDialog.vue'
import { useWarehouseOrderImport } from '../composables/useWarehouseOrderImport'

const emit = defineEmits<{ created: [] }>()
const importer = useWarehouseOrderImport()
const minimumDate = new Date()
minimumDate.setHours(0, 0, 0, 0)

watch(importer.visible, (visible) => {
  if (visible) void importer.open()
})

function open(): void {
  importer.visible.value = true
}

function selectFile(event: FileUploadSelectEvent): void {
  void importer.selectFile(event.files[0] ?? null)
}

function clearFile(): void {
  void importer.selectFile(null)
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
    header="Dodaj zamówienie z XLSX"
    :style="{ width: 'min(1040px, calc(100vw - 32px))' }"
  >
    <div class="warehouse-import-dialog">
      <p class="warehouse-import-dialog__intro">
        Po wczytaniu pliku kliknij „Sprawdź”. Dopiero poprawna walidacja serwera odblokuje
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
            <label v-if="!importer.isSmallOrder.value">
              <span>Termin</span>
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
          <aside class="warehouse-import-dialog__new-contractor">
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
          <label class="warehouse-import-dialog__small-order">
            <Checkbox
              :model-value="importer.isSmallOrder.value"
              binary
              @update:model-value="importer.setSmallOrder"
            />
            <span
              ><strong>Małe zamówienie pakowane do paczek</strong
              ><small>Pozycje wpisujesz ręcznie. Termin i plik XLSX nie są wymagane.</small></span
            >
          </label>
        </section>

        <section v-if="!importer.isSmallOrder.value" class="warehouse-import-dialog__section">
          <h3>Plik XLSX</h3>
          <FileUpload
            class="warehouse-import-dialog__upload"
            custom-upload
            accept=".xlsx,.xls"
            :file-limit="1"
            :show-upload-button="false"
            :show-cancel-button="false"
            @select="selectFile"
            @remove="clearFile"
            @clear="clearFile"
            ><template #header="{ chooseCallback }"
              ><div class="warehouse-import-dialog__file-picker">
                <Button
                  type="button"
                  label="Wybierz plik XLSX"
                  severity="secondary"
                  outlined
                  @click="chooseCallback"
                />
                <span>{{ importer.fileName.value }}</span>
              </div></template
            ><template #empty
              ><div class="warehouse-import-dialog__file-drop">
                <FileSpreadsheet :size="22" /><span>Plik XLSX lub XLS, maksymalnie 10 MB.</span>
              </div></template
            ></FileUpload
          >
          <Message v-if="importer.fileReadError.value" severity="error" :closable="false">
            {{ importer.fileReadError.value }}
          </Message>
          <template v-if="importer.currentSheet.value">
            <div
              v-if="importer.isMapperVisible.value"
              class="warehouse-import-dialog__mapping-controls"
            >
              <p class="warehouse-import-dialog__mapping-intro">
                Sprawdź mapowanie kolumn. Jest wymagane, gdy plik nie ma rozpoznanych nagłówków albo
                zawiera nowe produkty.
              </p>
              <label
                ><span>Arkusz</span
                ><Select
                  :model-value="importer.selectedSheetIndex.value"
                  :options="importer.sheetOptions.value"
                  option-label="label"
                  option-value="value"
                  @update:model-value="importer.selectSheet"
              /></label>
              <label class="warehouse-import-dialog__checkbox"
                ><Checkbox
                  :model-value="importer.firstRowIsHeader.value"
                  binary
                  @update:model-value="importer.setFirstRowIsHeader"
                />
                Pierwszy wiersz to nagłówek</label
              >
              <label
                ><span>SKU / BOM / kod</span
                ><Select
                  v-model="importer.mapping.value.skuColumn"
                  :options="importer.columnOptions.value"
                  option-label="label"
                  option-value="value"
                  @change="importer.clearValidation"
              /></label>
              <label
                ><span>Ilość</span
                ><Select
                  v-model="importer.mapping.value.quantityColumn"
                  :options="importer.columnOptions.value"
                  option-label="label"
                  option-value="value"
                  @change="importer.clearValidation"
              /></label>
              <label
                ><span>Dział dla nowych produktów</span
                ><Select
                  v-model="importer.mapping.value.departmentColumn"
                  :options="importer.columnOptions.value"
                  option-label="label"
                  option-value="value"
                  show-clear
                  @change="importer.clearValidation"
              /></label>
              <label
                ><span>Nazwa / model dla nowych produktów</span
                ><Select
                  v-model="importer.mapping.value.modelColumn"
                  :options="importer.columnOptions.value"
                  option-label="label"
                  option-value="value"
                  show-clear
                  @change="importer.clearValidation"
              /></label>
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
              <h3>Pozycje małego zamówienia</h3>
              <p>Wpisz SKU i ilość. Dane przejdą tę samą walidację serwera co import XLSX.</p>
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
            ><WandSparkles :size="17" /> {{ importer.isSmallOrder.value ? 'Sprawdź pozycje' : 'Sprawdź plik' }}</Button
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
  border-radius: 10px;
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
  border-radius: 12px;
  background: var(--color-white);
  box-shadow: 0 7px 18px rgba(15, 23, 42, 0.035);
}
.warehouse-import-dialog h3 {
  margin: 0;
  color: var(--app-text);
  font-size: 1.02rem;
  font-weight: 900;
}
.warehouse-import-dialog__grid,
.warehouse-import-dialog__mapping-controls {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.warehouse-import-dialog__small-order {
  display: flex !important;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 10px !important;
  padding: 11px 12px;
  border-radius: 10px;
  background: var(--color-neutral-50);
}
.warehouse-import-dialog__small-order strong,
.warehouse-import-dialog__small-order small {
  display: block;
}
.warehouse-import-dialog__small-order small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-weight: 600;
}
.warehouse-import-dialog__mapping-intro {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 650;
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
  border-radius: 9px;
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
  align-self: end;
  display: flex !important;
  min-height: 38px;
  align-items: center;
  gap: 8px;
}
.warehouse-import-dialog__preview {
  overflow: auto;
  display: grid;
  gap: 8px;
  padding: 12px;
  border-radius: 9px;
  background: var(--color-neutral-50);
  color: var(--app-text-soft);
  font-size: 0.8rem;
}
.warehouse-import-dialog__upload :deep(.p-fileupload-header),
.warehouse-import-dialog__upload :deep(.p-fileupload-content) {
  padding: 0;
  border: 0;
  background: transparent;
}
.warehouse-import-dialog__file-picker {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 42px;
}
.warehouse-import-dialog__file-picker span {
  overflow: hidden;
  color: var(--app-text-muted);
  font-size: 0.83rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-import-dialog__file-drop {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 14px;
  border: 1px dashed var(--app-border);
  border-radius: 9px;
  color: var(--app-text-muted);
  font-size: 0.84rem;
  font-weight: 650;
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
  background: #e2e8f0 !important;
  color: #64748b !important;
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
  .warehouse-import-dialog__mapping-controls {
    grid-template-columns: 1fr;
  }
  .warehouse-import-dialog__actions {
    flex-wrap: wrap;
  }
}
</style>
