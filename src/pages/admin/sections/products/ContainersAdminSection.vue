<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Boxes, Pencil, Plus, RefreshCw, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'

import { productsApiClient } from '@/api/products/ProductsApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { formatDate } from '@/utils/date/formatDate'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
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
      <div v-if="isLoading" class="containers-table__state">Ładowanie jednostek…</div>
      <div v-else-if="containers.length === 0" class="containers-table__state">
        <Boxes :size="28" />
        <strong>Brak jednostek pomocniczych.</strong>
      </div>
      <div v-else class="containers-table-wrap">
        <table class="containers-table">
          <thead>
            <tr>
              <th>Nazwa</th>
              <th>Przypisania</th>
              <th>Aktualizacja</th>
              <th class="containers-table__actions">Akcje</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="container in containers" :key="container.id">
              <td>
                <div class="container-name">
                  <span class="container-name__icon"><Boxes :size="16" /></span>
                  <strong>{{ container.name }}</strong>
                </div>
              </td>
              <td>{{ container.productsCount }}</td>
              <td>{{ formatDate(container.updatedAt) }}</td>
              <td class="containers-table__actions">
                <div class="container-actions">
                  <Button type="button" severity="secondary" text rounded aria-label="Edytuj jednostkę" title="Edytuj" @click="openEditDialog(container)">
                    <template #icon><Pencil :size="16" /></template>
                  </Button>
                  <Button type="button" severity="danger" text rounded aria-label="Usuń jednostkę" title="Usuń" @click="confirmDeleteContainer(container)">
                    <template #icon><Trash2 :size="16" /></template>
                  </Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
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
.containers-admin { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: var(--app-bg); }
.containers-admin__actions, .container-actions, .container-form__actions { display: flex; align-items: center; gap: 10px; }
.containers-table-card { overflow: hidden; border: 1px solid var(--app-border); border-radius: var(--app-radius-md); background: var(--app-surface); }
.containers-table-wrap { overflow: auto; }
.containers-table { width: 100%; min-width: 640px; border-collapse: collapse; }
.containers-table th { padding: 12px 16px; color: var(--app-text-muted); font-size: .7rem; font-weight: 800; letter-spacing: .025em; text-align: left; text-transform: uppercase; }
.containers-table td { padding: 14px 16px; border-top: 1px solid var(--app-border); color: var(--app-text-soft); font-size: .82rem; font-weight: 600; white-space: nowrap; }
.containers-table td > strong { color: var(--app-text-heading); }
.container-name { display: flex; align-items: center; gap: 10px; color: var(--app-text-heading); }
.container-name__icon { display: grid; width: 32px; height: 32px; place-items: center; border-radius: var(--app-radius-md); background: var(--app-primary-bg); color: var(--app-primary); }
.container-actions { justify-content: flex-end; }
.containers-table__actions { width: 1%; text-align: right !important; white-space: nowrap; }
.containers-table__state { min-height: 220px; display: grid; place-content: center; gap: 9px; color: var(--app-text-muted); font-size: .85rem; text-align: center; }
.containers-table__state svg { justify-self: center; }
.containers-table__state strong { color: var(--app-text-soft); }
.container-form { display: grid; gap: 22px; }
.container-form label { display: grid; gap: 7px; color: var(--app-text-soft); font-size: 0.82rem; font-weight: 700; }
.container-form :deep(.p-inputtext) { width: 100%; }
.container-form__actions { justify-content: flex-end; }
@media (max-width: 700px) { .containers-admin { padding: 18px; } .containers-admin__actions { width: 100%; } .containers-admin__actions :deep(.p-button) { flex: 1; } }
</style>
