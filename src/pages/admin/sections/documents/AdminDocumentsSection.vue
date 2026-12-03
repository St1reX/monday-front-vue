<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Clock,
  Eye,
  FileText,
  Receipt,
  RefreshCw,
} from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable, { type DataTablePageEvent } from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import Tag from 'primevue/tag'

import {
  pwpStates,
  pwpStateLabels,
  pwpStateSeverities,
  pwpKindLabels,
  pwpKinds,
  type PwpState,
} from '@/constants/documents/pwp.const'
import { documentsApiClient } from '@/api/documents/DocumentsApiClient'
import { accessLevels } from '@/constants/accessLevels'
import { modules } from '@/constants/modules'
import { useAuthStore } from '@/stores/auth.store'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import type { PwpDocument, PwpDocumentDetails } from '@/types/documents/responses/pwp.response.types'
import { formatDateTime } from '@/utils/date/formatDate'

const authStore = useAuthStore()
const canReadPwp = computed(() => authStore.hasModuleAccess(modules.products, accessLevels.read))
const showPwp = ref(false)
const documents = ref<PwpDocument[]>([])
const page = ref(1)
const pageSize = ref(25)
const total = ref(0)
const loading = ref(false)
const loadError = ref('')
const detailsVisible = ref(false)
const selectedDocument = ref<PwpDocumentDetails | null>(null)
const detailsLoading = ref(false)
const detailsError = ref('')
let detailsRequest = 0

const inProgressCount = computed(
  () =>
    documents.value.filter(
      ({ state }) =>
        state === pwpStates.Queued ||
        state === pwpStates.Validating ||
        state === pwpStates.CreatingPwp,
    ).length,
)
const completedCount = computed(
  () => documents.value.filter(({ state }) => state === pwpStates.Completed).length,
)
const attentionCount = computed(
  () =>
    documents.value.filter(
      ({ state }) => state === pwpStates.Failed || state === pwpStates.NeedsReconciliation,
    ).length,
)
const animatedTotal = useAnimatedNumber(total)
const animatedInProgressCount = useAnimatedNumber(inProgressCount)
const animatedCompletedCount = useAnimatedNumber(completedCount)
const animatedAttentionCount = useAnimatedNumber(attentionCount)

async function loadDocuments(): Promise<void> {
  if (loading.value || !canReadPwp.value) return
  loading.value = true
  loadError.value = ''
  try {
    const result = await documentsApiClient.getPwpDocuments({
      page: page.value,
      pageSize: pageSize.value,
    })
    documents.value = result.items
    total.value = result.total
  } catch (error) {
    documents.value = []
    loadError.value = error instanceof Error ? error.message : 'Nie udało się pobrać PWP.'
  } finally {
    loading.value = false
  }
}

function openPwp(): void {
  if (!canReadPwp.value) return
  showPwp.value = true
  void loadDocuments()
}

function changePage(event: DataTablePageEvent): void {
  if (loading.value) return
  page.value = event.page + 1
  pageSize.value = event.rows
  void loadDocuments()
}

async function openDetails(operationId: string): Promise<void> {
  const request = ++detailsRequest
  detailsVisible.value = true
  selectedDocument.value = null
  detailsLoading.value = true
  detailsError.value = ''
  try {
    const document = await documentsApiClient.getPwpDocument(operationId)
    if (request === detailsRequest) selectedDocument.value = document
  } catch (error) {
    if (request === detailsRequest) {
      detailsError.value =
        error instanceof Error ? error.message : 'Nie udało się pobrać szczegółów PWP.'
    }
  } finally {
    if (request === detailsRequest) detailsLoading.value = false
  }
}
</script>

<template>
  <main class="documents-admin">
    <AdminSectionHeader
      eyebrow="Operacje"
      :title="showPwp ? 'Dokumenty PWP' : 'Dokumenty'"
      :description="
        showPwp
          ? 'Lista PWP i szczegóły ich realizacji.'
          : 'Wybierz rodzaj dokumentów, które chcesz przeglądać.'
      "
    >
      <template v-if="showPwp" #actions>
        <div class="documents-admin__actions">
          <Button
            type="button"
            label="Wróć do wyboru"
            severity="secondary"
            outlined
            @click="showPwp = false"
          >
            <template #icon><ArrowLeft :size="16" /></template>
          </Button>
          <Button
            type="button"
            label="Odśwież"
            severity="secondary"
            outlined
            :loading="loading"
            @click="loadDocuments"
          >
            <template #icon><RefreshCw :size="16" /></template>
          </Button>
        </div>
      </template>
      <template v-if="showPwp && !loadError" #metrics>
        <div class="documents-summary" :aria-busy="loading">
          <section class="admin-metrics documents-metrics" aria-label="Podsumowanie PWP">
            <AdminMetricCard class="admin-metrics__accent" :index="0">
              <FileText :size="19" /><span>Wszystkie PWP</span>
              <strong>{{ loading ? '—' : animatedTotal }}</strong>
            </AdminMetricCard>
            <AdminMetricCard :index="1">
              <Clock :size="19" /><span>W toku</span>
              <strong>{{ loading ? '—' : animatedInProgressCount }}</strong>
            </AdminMetricCard>
            <AdminMetricCard :index="2">
              <CheckCircle2 :size="19" /><span>Zakończone</span>
              <strong>{{ loading ? '—' : animatedCompletedCount }}</strong>
            </AdminMetricCard>
            <AdminMetricCard :index="3">
              <CircleAlert :size="19" /><span>Wymagają uwagi</span>
              <strong>{{ loading ? '—' : animatedAttentionCount }}</strong>
            </AdminMetricCard>
          </section>
          <p>
            Wszystkie PWP: łączna liczba dostępnych dokumentów. Liczniki statusów dotyczą bieżącej
            strony tabeli.
          </p>
        </div>
      </template>
    </AdminSectionHeader>

    <section v-if="!showPwp" class="document-picker" aria-label="Rodzaje dokumentów">
      <div class="document-picker__grid">
        <button type="button" class="document-type" :disabled="!canReadPwp" @click="openPwp">
          <span class="document-type__icon"><FileText :size="30" /></span>
          <strong>PWP</strong>
          <span>Przyjęcie wewnętrzne produktów</span>
          <span class="document-type__footer"
            >{{ canReadPwp ? 'Przeglądaj dokumenty' : 'Brak uprawnień do produktów'
            }}<ArrowRight v-if="canReadPwp" :size="16"
          /></span>
        </button>
        <button type="button" class="document-type" disabled>
          <span class="document-type__icon"><FileText :size="30" /></span>
          <strong>FS</strong>
          <span>Faktury sprzedaży</span>
          <span class="document-type__footer">Wkrótce dostępne</span>
        </button>
        <button type="button" class="document-type" disabled>
          <span class="document-type__icon"><Receipt :size="30" /></span>
          <strong>PA</strong>
          <span>Paragony</span>
          <span class="document-type__footer">Wkrótce dostępne</span>
        </button>
      </div>
    </section>

    <section v-else class="documents-list" aria-label="Lista PWP" :aria-busy="loading">
      <Message v-if="loadError" severity="error" :closable="false">{{ loadError }}</Message>
      <DataTable
        v-else
        :value="documents"
        data-key="id"
        :loading="loading"
        lazy
        paginator
        :first="(page - 1) * pageSize"
        :rows="pageSize"
        :rows-per-page-options="[25, 50, 100]"
        :total-records="total"
        scrollable
        @page="changePage"
      >
        <template #empty><div class="documents-empty">Brak dokumentów PWP.</div></template>
        <Column field="id" header="ID" />
        <Column field="operationId" header="Identyfikator operacji" />
        <Column header="Typ operacji">
          <template #body="{ data }">{{ pwpKindLabels[data.kind as PwpDocument['kind']] }}</template>
        </Column>
        <Column header="Status">
          <template #body="{ data }"
            ><Tag
              :value="pwpStateLabels[data.state as PwpState]"
              :severity="pwpStateSeverities[data.state as PwpState]"
          /></template>
        </Column>
        <Column header="Utworzono">
          <template #body="{ data }">{{ formatDateTime(data.createdAt) }}</template>
        </Column>
        <Column header="Zakończono">
          <template #body="{ data }">{{ formatDateTime(data.finishedAt) }}</template>
        </Column>
        <Column header="Podgląd">
          <template #body="{ data }">
            <Button
              type="button"
              severity="secondary"
              text
              rounded
              :aria-label="`Szczegóły PWP ${data.id}`"
              title="Szczegóły PWP"
              @click="openDetails(data.operationId)"
            >
              <template #icon><Eye :size="16" /></template>
            </Button>
          </template>
        </Column>
      </DataTable>
    </section>

    <Dialog
      v-model:visible="detailsVisible"
      header="Szczegóły PWP"
      modal
      :draggable="false"
      :style="{ width: 'min(900px, calc(100vw - 24px))' }"
    >
      <div :aria-busy="detailsLoading">
        <Message v-if="detailsError" severity="error" :closable="false">{{ detailsError }}</Message>
        <div v-else-if="detailsLoading" class="documents-empty">Ładowanie szczegółów…</div>
        <dl v-else-if="selectedDocument" class="document-details">
          <div>
            <dt>ID</dt>
            <dd>{{ selectedDocument.id }}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <Tag
                :value="pwpStateLabels[selectedDocument.state]"
                :severity="pwpStateSeverities[selectedDocument.state]"
              />
            </dd>
          </div>
          <div class="document-details__wide">
            <dt>Identyfikator operacji</dt>
            <dd>{{ selectedDocument.operationId }}</dd>
          </div>
          <div class="document-details__wide">
            <dt>Typ operacji</dt>
            <dd>{{ pwpKindLabels[selectedDocument.kind] }}</dd>
          </div>
          <div>
            <dt>Utworzono</dt>
            <dd>{{ formatDateTime(selectedDocument.createdAt) }}</dd>
          </div>
          <div>
            <dt>Ostatnia aktualizacja</dt>
            <dd>{{ formatDateTime(selectedDocument.updatedAt) }}</dd>
          </div>
          <div>
            <dt>Zakończono</dt>
            <dd>{{ formatDateTime(selectedDocument.finishedAt) }}</dd>
          </div>
          <div class="document-details__wide">
            <dt>Pozycje PWP</dt>
            <dd>
              <DataTable :value="selectedDocument.items" data-key="productId" scrollable>
                <template #empty>Brak zapisanych pozycji dla tego PWP.</template>
                <Column field="skuCode" header="SKU" :body-style="{ whiteSpace: 'nowrap' }" />
                <Column field="model" header="Produkt" />
                <Column
                  field="quantity"
                  :header="selectedDocument.kind === pwpKinds.set ? 'Stan docelowy (szt.)' : 'Ilość (szt.)'"
                />
              </DataTable>
            </dd>
          </div>
        </dl>
      </div>
      <template #footer
        ><Button
          type="button"
          label="Zamknij"
          severity="secondary"
          outlined
          @click="detailsVisible = false"
      /></template>
    </Dialog>
  </main>
</template>

<style scoped>
@import '../shared/adminMetrics.css';

.documents-metrics {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.documents-summary > p {
  margin: 10px 0 0;
  color: var(--app-text-muted);
  font-size: 0.78rem;
}
.documents-admin {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}
.documents-admin__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.document-picker {
  flex: 1;
  display: grid;
  place-items: center;
  padding: 28px 0;
}
.document-picker__grid {
  width: min(100%, 960px);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}
.document-type {
  min-height: 270px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 28px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
  color: var(--app-text-muted);
  font: inherit;
  font-size: 0.85rem;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.16s,
    background 0.16s,
    box-shadow 0.16s;
}
.document-type:not(:disabled):hover {
  border-color: var(--app-primary);
  background: var(--app-primary-bg);
  box-shadow: 0 6px 24px color-mix(in srgb, var(--app-primary) 12%, transparent);
}
.document-type:focus-visible {
  outline: 2px solid var(--app-primary);
  outline-offset: 4px;
}
.document-type:disabled {
  opacity: var(--app-opacity-disabled);
  cursor: not-allowed;
}
.document-type__icon {
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  border-radius: var(--app-radius-md);
  color: var(--app-primary);
  background: var(--app-primary-bg);
}
.document-type:disabled .document-type__icon {
  color: var(--app-text-muted);
  background: var(--app-surface-muted);
}
.document-type strong {
  color: var(--app-text-heading);
  font-size: 1.65rem;
}
.document-type__footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 16px;
  color: var(--app-primary);
  font-size: 0.8rem;
  font-weight: 650;
}
.document-type:disabled .document-type__footer {
  color: var(--app-text-muted);
}
.documents-list {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.documents-empty {
  padding: 50px 20px;
  color: var(--app-text-muted);
  text-align: center;
}
.document-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
}
.document-details > div {
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface-soft);
}
.document-details dt {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 700;
}
.document-details dd {
  margin: 6px 0 0;
  color: var(--app-text-heading);
  font-size: 0.86rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.document-details__wide {
  grid-column: 1 / -1;
}
@media (max-width: 760px) {
  .documents-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .documents-admin {
    padding: 18px;
  }
  .document-picker__grid {
    grid-template-columns: 1fr;
  }
  .document-type {
    min-height: 220px;
  }
}
@media (max-width: 480px) {
  .documents-metrics {
    grid-template-columns: 1fr;
  }
  .document-details {
    grid-template-columns: 1fr;
  }
}
</style>
