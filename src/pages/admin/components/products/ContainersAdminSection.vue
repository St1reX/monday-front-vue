<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Boxes, Pencil, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'

import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import AdminSectionHeader from '@/pages/admin/components/shared/AdminSectionHeader.vue'
import type { Container } from '@/types/products/responses/products.response.types'

const toast = useAppToast()
const confirm = useAppConfirm()
const containers = ref<Container[]>([])
const isLoading = ref(false)
const isSaving = ref(false)
const dialogVisible = ref(false)
const editedContainer = ref<Container | null>(null)
const name = ref('')

const dialogTitle = computed(() => (editedContainer.value ? 'Edytuj jednostkę' : 'Nowa jednostka'))
const submitLabel = computed(() => (editedContainer.value ? 'Zapisz zmiany' : 'Dodaj jednostkę'))
const canSave = computed(() => name.value.trim().length > 0 && !isSaving.value)

onMounted(() => {
  void loadContainers()
})

async function loadContainers(): Promise<void> {
  isLoading.value = true

  try {
    containers.value = await productsApiClient.getContainers()
  } finally {
    isLoading.value = false
  }
}

function openCreateDialog(): void {
  editedContainer.value = null
  name.value = ''
  dialogVisible.value = true
}

function openEditDialog(container: Container): void {
  editedContainer.value = container
  name.value = container.name
  dialogVisible.value = true
}

async function saveContainer(): Promise<void> {
  const trimmedName = name.value.trim()
  if (!trimmedName || isSaving.value) return

  isSaving.value = true

  try {
    if (editedContainer.value) {
      await productsApiClient.patchContainer(editedContainer.value.id, { name: trimmedName })
      toast.success('Jednostka zapisana', trimmedName)
    } else {
      await productsApiClient.createContainer({ name: trimmedName })
      toast.success('Jednostka dodana', trimmedName)
    }

    dialogVisible.value = false
    await loadContainers()
  } finally {
    isSaving.value = false
  }
}

function confirmDeleteContainer(container: Container): void {
  const usageNote = container.productsCount > 0
    ? ` Zostanie również usunięte mapowanie z ${container.productsCount} ${container.productsCount === 1 ? 'produktu' : 'produktów'}.`
    : ''

  confirm.require({
    header: 'Usunąć jednostkę?',
    message: `Czy na pewno chcesz usunąć „${container.name}”?${usageNote}`,
    acceptLabel: 'Usuń',
    accept: async () => {
      await productsApiClient.deleteContainer(container.id)
      toast.success('Jednostka usunięta', container.name)
      await loadContainers()
    },
  })
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}
</script>

<template>
  <main class="containers-admin">
    <AdminSectionHeader
      eyebrow="Katalog"
      title="Jednostki pomocnicze"
      description="Zarządzaj jednostkami używanymi do przeliczania liczby sztuk produktu."
    >
      <template #actions>
        <div class="containers-admin__actions">
          <Button type="button" label="Odśwież" severity="secondary" outlined :loading="isLoading" @click="loadContainers">
            <template #icon><RefreshCw :size="16" /></template>
          </Button>
          <Button type="button" label="Dodaj jednostkę" @click="openCreateDialog">
            <template #icon><Plus :size="16" /></template>
          </Button>
        </div>
      </template>
    </AdminSectionHeader>

    <section class="containers-table-card">
      <DataTable :value="containers" :loading="isLoading" data-key="id" class="containers-table">
        <template #empty>
          <div class="containers-table__empty">
            <Boxes :size="28" />
            <span>Brak jednostek pomocniczych.</span>
          </div>
        </template>

        <Column field="name" header="Nazwa">
          <template #body="{ data }">
            <div class="container-name">
              <span class="container-name__icon"><Boxes :size="16" /></span>
              <strong>{{ data.name }}</strong>
            </div>
          </template>
        </Column>
        <Column header="Przypisania">
          <template #body="{ data }">
            {{ data.productsCount }}
          </template>
        </Column>
        <Column header="Aktualizacja">
          <template #body="{ data }">
            {{ formatDate(data.updatedAt) }}
          </template>
        </Column>
        <Column header="Akcje" header-class="containers-table__actions" body-class="containers-table__actions">
          <template #body="{ data }">
            <div class="container-actions">
              <Button type="button" severity="secondary" text rounded aria-label="Edytuj jednostkę" title="Edytuj" @click="openEditDialog(data)">
                <template #icon><Pencil :size="16" /></template>
              </Button>
              <Button type="button" severity="danger" text rounded aria-label="Usuń jednostkę" title="Usuń" @click="confirmDeleteContainer(data)">
                <template #icon><Trash2 :size="16" /></template>
              </Button>
            </div>
          </template>
        </Column>
      </DataTable>
    </section>

    <Dialog v-model:visible="dialogVisible" modal :header="dialogTitle" :style="{ width: 'min(460px, calc(100vw - 32px))' }">
      <form class="container-form" @submit.prevent="saveContainer">
        <label>
          <span>Nazwa jednostki</span>
          <InputText v-model="name" autofocus placeholder="np. Paleta" />
        </label>
        <div class="container-form__actions">
          <Button type="button" label="Anuluj" severity="secondary" outlined @click="dialogVisible = false" />
          <Button type="submit" :label="submitLabel" :disabled="!canSave" :loading="isSaving" />
        </div>
      </form>
    </Dialog>
  </main>
</template>

<style scoped>
.containers-admin { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: #f6f8fb; }
.containers-admin__actions, .container-actions, .container-form__actions { display: flex; align-items: center; gap: 10px; }
.containers-table-card { overflow: hidden; border: 1px solid #e4e9f2; border-radius: 10px; background: #fff; }
.containers-table :deep(th), .containers-table :deep(td) { padding: 15px 18px; }
.container-name { display: flex; align-items: center; gap: 10px; color: #24324a; }
.container-name__icon { display: grid; width: 32px; height: 32px; place-items: center; border-radius: 8px; background: #edf2ff; color: var(--app-primary); }
.container-actions { justify-content: flex-end; }
.containers-table :deep(.containers-table__actions) { text-align: right; }
.containers-table__empty { min-height: 180px; display: grid; place-items: center; align-content: center; gap: 10px; color: #8290a4; }
.container-form { display: grid; gap: 22px; }
.container-form label { display: grid; gap: 7px; color: #475569; font-size: 0.82rem; font-weight: 700; }
.container-form :deep(.p-inputtext) { width: 100%; }
.container-form__actions { justify-content: flex-end; }
@media (max-width: 700px) { .containers-admin { padding: 18px; } .containers-admin__actions { width: 100%; } .containers-admin__actions :deep(.p-button) { flex: 1; } }
</style>
