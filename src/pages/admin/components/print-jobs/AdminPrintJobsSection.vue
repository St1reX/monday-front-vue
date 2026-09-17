<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import {
  CheckCircle2,
  Clipboard,
  Download,
  FileText,
  LoaderCircle,
  Package,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Warehouse,
} from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import FileUpload, {
  type FileUploadRemoveEvent,
  type FileUploadSelectEvent,
} from 'primevue/fileupload'
import InputNumber from 'primevue/inputnumber'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import ToggleSwitch from 'primevue/toggleswitch'

import { useAppToast } from '@/composables/useAppToast'
import { useAnimatedNumber } from '@/composables/useAnimatedNumber'
import type { PrintJob } from '@/types/print-jobs/responses/printJobs.response.types'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { useAdminPrintJobs } from './composables/useAdminPrintJobs'

const toast = useAppToast()
const {
  activeSource,
  changePage,
  clientDialogVisible,
  clientForm,
  clientSourceOptions,
  completedTodayCount,
  confirmDeleteClient,
  getClientSource,
  inProgressCount,
  isLoading,
  isSaving,
  jobDialogVisible,
  jobForm,
  jobs,
  loadData,
  openClientDialog,
  openJobDialog,
  page,
  pageSize,
  pendingCount,
  saveClient,
  saveJob,
  selectedClientId,
  selectedSourceClients,
  setJobStatus,
  sourceClients,
  sourceOptions,
  statuses,
  switchSource,
  totalRecords,
} = useAdminPrintJobs()

const printFileUpload = ref<InstanceType<typeof FileUpload> | null>(null)
const animatedPendingCount = useAnimatedNumber(pendingCount)
const animatedInProgressCount = useAnimatedNumber(inProgressCount)
const animatedCompletedTodayCount = useAnimatedNumber(completedTodayCount)
const animatedSourceClientsCount = useAnimatedNumber(computed(() => sourceClients.value.length))

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pl-PL', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(value),
  )
}

function getStatusSeverity(job: PrintJob): 'warn' | 'info' | 'success' | 'danger' | undefined {
  const severityByCode = {
    PENDING: 'warn',
    CLAIMED: 'info',
    COMPLETED: 'success',
    FAILED: 'danger',
  } as const
  return severityByCode[job.status.code as keyof typeof severityByCode]
}

async function copyApiKey(apiKey: string): Promise<void> {
  await navigator.clipboard.writeText(apiKey)
  toast.success('Skopiowano klucz API')
}

function selectFile(event: FileUploadSelectEvent): void {
  jobForm.value.file = event.files[0] ?? null
}

function removeFile(event: FileUploadRemoveEvent): void {
  jobForm.value.file = event.files[0] ?? null
}

function resetFileSelection(): void {
  jobForm.value.file = null
}

function closeJobDialog(): void {
  jobDialogVisible.value = false
  jobForm.value.file = null
  void nextTick(() => printFileUpload.value?.clear())
}
</script>

<template>
  <main class="print-jobs-admin">
    <header class="print-jobs-admin__header">
      <div>
        <p>Operacje</p>
        <h1>Kolejka druku</h1>
        <span>{{
          activeSource === 'department'
            ? 'Zadania i klienci przypisani do produkcji.'
            : 'Zadania i klienci przypisani do magazynów.'
        }}</span>
      </div>
      <div class="print-jobs-admin__header-actions">
        <Button
          type="button"
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="loadData"
        >
          <template #icon><RefreshCw :size="16" /></template>
        </Button>
        <Button type="button" label="Dodaj zadanie" @click="openJobDialog">
          <template #icon><Plus :size="16" /></template>
        </Button>
      </div>
    </header>

    <section class="print-jobs-metrics" aria-label="Podsumowanie kolejki druku">
      <article>
        <Printer :size="19" /><span>W kolejce</span><strong>{{ animatedPendingCount }}</strong>
      </article>
      <article>
        <LoaderCircle :size="19" /><span>W trakcie</span
        ><strong>{{ animatedInProgressCount }}</strong>
      </article>
      <article>
        <CheckCircle2 :size="19" /><span>Ukończone dziś</span
        ><strong>{{ animatedCompletedTodayCount }}</strong>
      </article>
      <article class="print-jobs-metrics__accent">
        <Warehouse :size="19" /><span>Klienci druku</span
        ><strong>{{ animatedSourceClientsCount }}</strong>
      </article>
    </section>

    <section class="print-jobs-workspace">
      <aside class="print-clients-panel">
        <div class="print-clients-panel__heading">
          <div>
            <h2>Klienci druku</h2>
          </div>
          <Button
            type="button"
            text
            rounded
            aria-label="Dodaj klienta"
            title="Dodaj klienta"
            @click="openClientDialog"
          >
            <template #icon><Plus :size="18" /></template>
          </Button>
        </div>
        <p class="print-clients-panel__hint">
          Widok obejmuje wyłącznie klientów dla
          {{ activeSource === 'department' ? 'produkcji' : 'magazynów' }}.
        </p>
        <div v-if="sourceClients.length" class="print-clients-list">
          <article v-for="client in sourceClients" :key="client.id" class="print-client-card">
            <div class="print-client-card__top">
              <span class="print-client-card__source">{{
                activeSource === 'department' ? 'Produkcja' : 'Magazyn'
              }}</span
              ><Button
                type="button"
                severity="danger"
                text
                rounded
                aria-label="Usuń klienta"
                @click="confirmDeleteClient(client)"
                ><template #icon><Trash2 :size="15" /></template
              ></Button>
            </div>
            <strong>{{ client.name }}</strong
            ><span>{{ getClientSource(client) }}</span>
            <div class="print-client-card__counts">
              <Tag :value="`${client.pendingCount} oczekuje`" severity="warn" />
              <Tag :value="`${client.claimedCount} w trakcie`" severity="info" />
            </div>
            <button
              type="button"
              class="print-client-card__key"
              title="Kopiuj klucz API"
              @click="copyApiKey(client.apiKey)"
            >
              <code>{{ client.apiKey }}</code
              ><Clipboard :size="14" />
            </button>
          </article>
        </div>
        <div v-else-if="!isLoading" class="print-clients-panel__empty">
          <Printer :size="25" /><span>Brak klientów druku.</span
          ><Button
            type="button"
            label="Dodaj pierwszego"
            size="small"
            text
            @click="openClientDialog"
          />
        </div>
      </aside>

      <section class="print-jobs-list-panel">
        <div class="print-jobs-list-panel__toolbar">
          <div>
            <span>Kolejka</span>
            <h2>{{ activeSource === 'department' ? 'Produkcja' : 'Magazyn' }}</h2>
          </div>
          <div class="print-jobs-filters">
            <div class="print-jobs-source-switch" aria-label="Źródło kolejki">
              <button
                type="button"
                :class="{ 'is-active': activeSource === 'department' }"
                @click="switchSource('department')"
              >
                <Package :size="14" />Produkcja
              </button>
              <button
                type="button"
                :class="{ 'is-active': activeSource === 'warehouse' }"
                @click="switchSource('warehouse')"
              >
                <Warehouse :size="14" />Magazyn
              </button>
            </div>
            <Select
              v-model="selectedClientId"
              :options="sourceClients"
              option-label="name"
              option-value="id"
              placeholder="Klient"
              show-clear
            />
          </div>
        </div>
        <DataTable
          :value="jobs"
          data-key="id"
          :loading="isLoading"
          lazy
          paginator
          :first="(page - 1) * pageSize"
          :rows="pageSize"
          :rows-per-page-options="[25, 50, 100]"
          :total-records="totalRecords"
          scrollable
          scroll-height="calc(100vh - 410px)"
          class="print-jobs-table"
          empty-message="Brak zadań spełniających wybrane kryteria."
          @page="changePage"
        >
          <template #empty>
            <div class="print-jobs-table__empty">
              <Printer :size="26" />
              <strong>Brak zadań druku</strong>
              <span>W tym widoku nie ma jeszcze żadnych zadań.</span>
              <Button
                type="button"
                label="Dodaj zadanie"
                size="small"
                text
                @click="openJobDialog"
              />
            </div>
          </template>
          <Column header="Zadanie" style="min-width: 220px"
            ><template #body="{ data }"
              ><div class="print-job-title">
                <FileText :size="16" />
                <div>
                  <strong>{{ data.productName || data.skuCode || 'Plik do druku' }}</strong
                  ><span>{{ data.skuCode || data.filePath || 'Bez SKU' }}</span>
                </div>
              </div></template
            ></Column
          >
          <Column header="Plik" style="min-width: 82px"
            ><template #body="{ data }"
              ><a
                v-if="data.filePath"
                :href="resolveBackendAssetUrl(data.filePath)"
                target="_blank"
                rel="noopener"
                class="print-job-file"
                title="Pobierz plik"
                ><Download :size="17" /></a
              ><Tag
                v-else
                value="Brak pliku"
                severity="secondary"
                class="print-job-no-file" /></template
          ></Column>
          <Column header="Klient" style="min-width: 130px"
            ><template #body="{ data }"
              ><span class="print-job-muted">{{ data.printClientName || '—' }}</span></template
            ></Column
          >
          <Column header="Parametry" style="min-width: 110px"
            ><template #body="{ data }"
              ><div class="print-job-parameters">
                <span>{{ data.quantity || 1 }} szt.</span
                ><span>{{ data.printSize.toUpperCase() }}{{ data.isColor ? ' · kolor' : '' }}</span>
              </div></template
            ></Column
          >
          <Column header="Status" style="min-width: 145px"
            ><template #body="{ data }"
              ><Tag :value="data.status.label" :severity="getStatusSeverity(data)" /></template
          ></Column>
          <Column header="Utworzono" style="min-width: 135px"
            ><template #body="{ data }"
              ><span class="print-job-muted">{{ formatDate(data.createdAt) }}</span></template
            ></Column
          >
          <Column header="Akcje" frozen align-frozen="right" style="min-width: 105px"
            ><template #body="{ data }"
              ><Select
                :model-value="data.status.code"
                :options="statuses"
                option-label="label"
                option-value="code"
                class="print-job-status-select"
                @update:model-value="setJobStatus(data, $event)" /></template
          ></Column>
        </DataTable>
      </section>
    </section>

    <Dialog
      v-model:visible="clientDialogVisible"
      modal
      :draggable="false"
      header="Dodaj klienta druku"
      class="print-jobs-dialog"
    >
      <form class="print-jobs-form" @submit.prevent="saveClient">
        <p>Wybierz pojedyncze źródło, które będzie obsługiwane przez klienta.</p>
        <label
          ><span>Źródło</span
          ><InputText
            :model-value="activeSource === 'department' ? 'Produkcja' : 'Magazyn'"
            disabled
            fluid
        /></label>
        <label
          ><span>{{ activeSource === 'department' ? 'Dział' : 'Magazyn' }}</span
          ><Select
            v-model="clientForm.sourceId"
            :options="clientSourceOptions"
            option-label="label"
            option-value="value"
            placeholder="Wybierz źródło"
            filter
            fluid
        /></label>
        <label
          ><span>Nazwa klienta</span
          ><InputText v-model="clientForm.name" placeholder="np. Druk etykiet magazyn" fluid
        /></label>
        <div class="print-jobs-form__actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="clientDialogVisible = false"
          /><Button type="submit" label="Dodaj klienta" :loading="isSaving" />
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="jobDialogVisible"
      modal
      :draggable="false"
      header="Dodaj zadanie druku"
      class="print-jobs-dialog"
      :style="{ width: 'min(760px, calc(100vw - 32px))' }"
      @hide="closeJobDialog"
    >
      <form class="print-jobs-form" @submit.prevent="saveJob">
        <section class="print-jobs-form__section">
          <div class="print-jobs-form__heading">
            <Printer :size="18" />
            <div>
              <h3>Cel wydruku</h3>
              <p>Wybierz konkretne źródło i klienta, który odbierze zadanie.</p>
            </div>
          </div>
          <div class="print-jobs-form__two-columns">
            <label
              ><span>Źródło</span
              ><InputText
                :model-value="activeSource === 'department' ? 'Produkcja' : 'Magazyn'"
                disabled
                fluid /></label
            ><label
              ><span>{{ activeSource === 'department' ? 'Dział' : 'Magazyn' }}</span
              ><Select
                v-model="jobForm.sourceId"
                :options="sourceOptions"
                option-label="label"
                option-value="value"
                placeholder="Wybierz źródło"
                filter
                fluid
            /></label>
          </div>
          <label
            ><span>Klient druku</span
            ><Select
              v-model="jobForm.clientId"
              :options="selectedSourceClients"
              option-label="name"
              option-value="id"
              placeholder="Wybierz klienta"
              :disabled="!jobForm.sourceId"
              fluid
          /></label>
        </section>
        <section class="print-jobs-form__section">
          <div class="print-jobs-form__heading">
            <FileText :size="18" />
            <div>
              <h3>Zawartość zadania</h3>
              <p>Podaj SKU lub dołącz gotowy plik do wydrukowania.</p>
            </div>
          </div>
          <div class="print-jobs-form__two-columns">
            <label
              ><span>SKU</span
              ><InputText
                v-model="jobForm.skuCode"
                placeholder="Opcjonalnie przy pliku"
                fluid /></label
            ><label
              ><span>Nazwa</span
              ><InputText v-model="jobForm.productName" placeholder="Nazwa wydruku" fluid
            /></label>
          </div>
          <div class="print-jobs-form__two-columns">
            <label
              ><span>Ilość</span
              ><InputNumber
                v-model="jobForm.quantity"
                :min="1"
                :use-grouping="false"
                fluid /></label
            ><label
              ><span>Wielkość</span
              ><Select
                v-model="jobForm.printSize"
                :options="[
                  { label: 'Mały', value: 'small' },
                  { label: 'Średni', value: 'medium' },
                  { label: 'Duży', value: 'large' },
                ]"
                option-label="label"
                option-value="value"
                fluid
            /></label>
          </div>
          <label class="print-jobs-form__toggle"
            ><span>Druk kolorowy</span><ToggleSwitch v-model="jobForm.isColor" /></label
          ><FileUpload
            ref="printFileUpload"
            class="print-job-upload"
            custom-upload
            accept=".pdf,.png,.jpg,.jpeg"
            :file-limit="1"
            :show-upload-button="false"
            :show-cancel-button="false"
            @select="selectFile"
            @remove="removeFile"
            @clear="resetFileSelection"
            ><template #header="{ chooseCallback }"
              ><div class="print-job-upload__picker">
                <Button
                  type="button"
                  label="Wybierz plik"
                  severity="secondary"
                  outlined
                  @click="chooseCallback"
                /><span>{{
                  jobForm.file?.name || 'Nie wybrano pliku — wymagane jest wtedy SKU.'
                }}</span>
              </div></template
            ><template #empty
          /></FileUpload>
        </section>
        <div class="print-jobs-form__actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="closeJobDialog"
          /><Button type="submit" label="Dodaj do kolejki" :loading="isSaving" />
        </div>
      </form>
    </Dialog>
  </main>
</template>

<style scoped>
.print-jobs-admin {
  min-width: 0;
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: #f6f8fb;
}
.print-jobs-admin__header,
.print-jobs-admin__header-actions,
.print-jobs-list-panel__toolbar,
.print-clients-panel__heading,
.print-jobs-filters,
.print-jobs-form__actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.print-jobs-admin__header,
.print-jobs-list-panel__toolbar,
.print-clients-panel__heading {
  justify-content: space-between;
}
.print-jobs-admin__header {
  align-items: flex-end;
}
.print-jobs-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.print-jobs-list-panel__toolbar span,
.print-clients-panel__heading span {
  margin: 0 0 4px;
  color: #6c7a91;
  font-size: 0.78rem;
  font-weight: 800;
}
.print-jobs-admin h1 {
  margin: 0;
  color: #13213a;
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}
.print-jobs-admin__header > div > span {
  display: block;
  margin-top: 7px;
  color: #68778f;
  font-size: 0.9rem;
}
.print-jobs-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.print-jobs-metrics article {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 10px;
  align-content: center;
  padding: 15px;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: #fff;
}
.print-jobs-metrics svg {
  grid-row: span 2;
  color: var(--app-primary);
}
.print-jobs-metrics span {
  color: #68778f;
  font-size: 0.78rem;
  font-weight: 700;
}
.print-jobs-metrics strong {
  color: #18243a;
  font-size: 1.45rem;
}
.print-jobs-metrics__accent {
  border: 0 !important;
  background: linear-gradient(135deg, #172b85, #4356bd) !important;
}
.print-jobs-metrics__accent svg,
.print-jobs-metrics__accent span,
.print-jobs-metrics__accent strong {
  color: #fff;
}
.print-jobs-metrics__accent span {
  color: rgba(255, 255, 255, 0.7);
}
.print-jobs-workspace {
  display: grid;
  grid-template-columns: minmax(255px, 0.55fr) minmax(0, 1.45fr);
  gap: 18px;
}
.print-clients-panel,
.print-jobs-list-panel {
  min-width: 0;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: #fff;
}
.print-clients-panel {
  padding: 16px;
}
.print-clients-panel h2,
.print-jobs-list-panel h2 {
  margin: 0;
  color: #1c2941;
  font-size: 1.05rem;
}
.print-clients-panel__hint {
  margin: 12px 0;
  color: #7a899e;
  font-size: 0.78rem;
  line-height: 1.45;
}
.print-clients-list {
  display: grid;
  gap: 10px;
}
.print-client-card {
  display: grid;
  gap: 5px;
  padding: 12px;
  border: 1px solid #e6ebf3;
  border-radius: 8px;
  background: #fbfcfe;
}
.print-client-card__top {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.print-client-card__top :deep(.p-button) {
  width: 28px;
  height: 28px;
}
.print-client-card__source {
  color: var(--app-primary);
  font-size: 0.7rem;
  font-weight: 800;
  text-transform: uppercase;
}
.print-client-card strong {
  color: #25334b;
  font-size: 0.87rem;
}
.print-client-card > span {
  color: #78869a;
  font-size: 0.78rem;
}
.print-client-card__counts {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
}
.print-client-card__counts :deep(.p-tag) {
  font-size: 0.67rem;
  font-weight: 750;
}
.print-client-card__key {
  min-width: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  padding: 7px;
  border: 0;
  border-radius: 5px;
  background: #edf1f8;
  color: #60708a;
  cursor: pointer;
}
.print-client-card__key code {
  overflow: hidden;
  font-size: 0.68rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.print-clients-panel__empty {
  min-height: 250px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 9px;
  color: #8190a5;
  font-size: 0.82rem;
}
.print-jobs-list-panel {
  overflow: hidden;
}
.print-jobs-list-panel__toolbar {
  padding: 16px;
  border-bottom: 1px solid #e8ecf3;
}
.print-jobs-filters {
  justify-content: flex-end;
}
.print-jobs-filters :deep(.p-select) {
  width: 155px;
}
.print-jobs-table {
  font-size: 0.84rem;
}
.print-jobs-table__empty {
  min-height: 280px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: #7a899e;
  font-size: 0.82rem;
}
.print-jobs-table__empty svg {
  color: #9aa9bf;
}
.print-jobs-table__empty strong {
  color: #43516a;
  font-size: 0.94rem;
}
.print-job-title {
  display: flex;
  align-items: center;
  gap: 9px;
}
.print-job-title svg {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  color: var(--app-primary);
}
.print-job-title strong,
.print-job-title span {
  display: block;
}
.print-job-title strong {
  color: #26344b;
}
.print-job-title span,
.print-job-muted {
  color: #718096;
  font-size: 0.76rem;
}
.print-job-parameters {
  display: grid;
  gap: 2px;
  color: #65748a;
  font-size: 0.76rem;
}
.print-job-status-select {
  width: 130px;
}
.print-jobs-source-switch {
  display: flex;
  padding: 3px;
  border-radius: 7px;
  background: #edf1f7;
}
.print-jobs-source-switch button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: 5px;
  padding: 7px 10px;
  background: transparent;
  color: #66768d;
  font-size: 0.76rem;
  font-weight: 750;
  cursor: pointer;
}
.print-jobs-source-switch button.is-active {
  background: #fff;
  color: var(--app-primary);
  box-shadow: 0 1px 3px rgba(25, 42, 77, 0.14);
}
.print-job-file {
  width: 31px;
  height: 31px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: #eef2ff;
  color: var(--app-primary);
}
.print-job-file:hover {
  background: #dfe6ff;
}
.print-job-no-file {
  opacity: 0.72;
  font-size: 0.66rem;
  font-weight: 700;
  white-space: nowrap;
}
.print-jobs-form {
  display: grid;
  gap: 22px;
}
.print-jobs-form__section {
  display: grid;
  gap: 15px;
}
.print-jobs-form__heading {
  display: flex;
  align-items: flex-start;
  gap: 11px;
}
.print-jobs-form__heading svg {
  margin-top: 3px;
  color: var(--app-primary);
}
.print-jobs-form__heading h3 {
  margin: 0;
  color: #172033;
  font-size: 1rem;
}
.print-jobs-form__heading p {
  margin: 4px 0 0;
  color: #69778d;
  font-size: 0.84rem;
}
.print-jobs-form label {
  min-width: 0;
  display: grid;
  gap: 7px;
}
.print-jobs-form label > span {
  color: #53637b;
  font-size: 0.78rem;
  font-weight: 800;
}
.print-jobs-form :deep(.p-inputtext),
.print-jobs-form :deep(.p-select),
.print-jobs-form :deep(.p-inputnumber) {
  width: 100%;
}
.print-jobs-form__two-columns {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.print-jobs-form__toggle {
  display: flex !important;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  border: 1px solid #e1e7f0;
  border-radius: 8px;
  background: #f8fafc;
}
.print-jobs-form__actions {
  justify-content: end;
  margin-top: 2px;
}
.print-job-upload {
  border: 1px dashed #cbd7e7;
  border-radius: 8px;
  padding: 13px;
  background: #f8fafc;
}
.print-job-upload :deep(.p-fileupload-header),
.print-job-upload :deep(.p-fileupload-content) {
  padding: 0;
  border: 0;
  background: transparent;
}
.print-job-upload :deep(.p-fileupload-content) {
  overflow: hidden;
}
.print-job-upload :deep(.p-fileupload-file) {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 9px;
  padding: 10px;
  border: 1px solid #dce4ef;
  border-radius: 6px;
  background: #fff;
}
.print-job-upload :deep(.p-fileupload-file-info),
.print-job-upload :deep(.p-fileupload-file-name),
.print-job-upload :deep(.p-fileupload-file-size) {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.print-job-upload__picker {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
}
.print-job-upload__picker span {
  min-width: 0;
  overflow: hidden;
  color: #64748b;
  font-size: 0.8rem;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}
@media (max-width: 1120px) {
  .print-jobs-workspace {
    grid-template-columns: 1fr;
  }
  .print-clients-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .print-jobs-table {
    max-height: 550px;
  }
}
@media (max-width: 760px) {
  .print-jobs-admin {
    padding: 18px;
  }
  .print-jobs-admin__header {
    align-items: stretch;
    flex-direction: column;
  }
  .print-jobs-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .print-jobs-list-panel__toolbar {
    align-items: stretch;
    flex-direction: column;
  }
  .print-jobs-filters {
    display: grid;
    grid-template-columns: 1fr;
  }
  .print-jobs-filters :deep(.p-select) {
    width: 100%;
  }
  .print-clients-list,
  .print-jobs-form__two-columns {
    grid-template-columns: 1fr;
  }
}
</style>
