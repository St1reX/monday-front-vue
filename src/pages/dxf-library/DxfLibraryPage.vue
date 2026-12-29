<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { DraftingCompass, Folder, FolderOpen, RefreshCw, Search, X } from '@lucide/vue'
import Breadcrumb from 'primevue/breadcrumb'
import Button from 'primevue/button'
import IconField from 'primevue/iconfield'
import InputIcon from 'primevue/inputicon'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Paginator, { type PageState } from 'primevue/paginator'
import ProgressBar from 'primevue/progressbar'

import { dxfLibraryApiClient } from '@/api/dxf-library/DxfLibraryApiClient'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import type {
  DxfLibraryEntry,
  DxfLibraryFile,
  DxfLibraryFolder,
} from '@/types/dxf-library/responses/dxfLibrary.response.types'
import { normalizeSearchText } from '@/utils/formatting/stringUtils'
import DxfFileGrid from './components/DxfFileGrid.vue'

const route = useRoute()
const entries = shallowRef<DxfLibraryEntry[]>([])
const loading = ref(true)
const loadFailed = ref(false)
const search = ref('')
const filter = ref('')
const first = ref(0)
const defaultPageSize = 12
const rows = ref(defaultPageSize)
const filesHeading = useTemplateRef('filesHeading')
const folderPath = computed(() =>
  typeof route.query.folder === 'string' ? route.query.folder : '',
)
const breadcrumbs = computed(() => {
  const parts = folderPath.value.split('/').filter(Boolean)
  return parts.map((label, index) => ({ label, path: parts.slice(0, index + 1).join('/') }))
})

const currentEntries = computed(() => {
  let children = entries.value
  for (const { path } of breadcrumbs.value) {
    const folder = children.find((entry) => entry.path === path)
    if (folder?.type !== 'folder') return null
    children = folder.children
  }
  return children
})

function normalizeName(name: string) {
  return normalizeSearchText(name).replaceAll('ł', 'l')
}

const contents = computed(() => {
  const folders: { folder: DxfLibraryFolder; count: number }[] = []
  const files: DxfLibraryFile[] = []
  const terms = filter.value.split(/\s+/)

  // Bez filtra pokazujemy pliki z bieżącego katalogu. Wyszukiwanie obejmuje też podkatalogi.
  function collect(items: DxfLibraryEntry[], nested: boolean): number {
    let count = 0
    for (const entry of items) {
      if (entry.type === 'folder') {
        const matches = collect(entry.children, true)
        count += matches
        if (!nested && (!filter.value || matches)) folders.push({ folder: entry, count: matches })
      } else {
        if (filter.value) {
          const name = normalizeName(entry.name)
          if (!terms.every((term) => name.includes(term))) continue
        }
        count++
        if (!nested || filter.value) files.push(entry)
      }
    }
    return count
  }

  collect(currentEntries.value ?? [], false)
  return { folders, files }
})

const pageFiles = computed(() => contents.value.files.slice(first.value, first.value + rows.value))

watch(search, (value, _, onCleanup) => {
  const timer = window.setTimeout(() => {
    filter.value = normalizeName(value)
  }, 250)
  onCleanup(() => window.clearTimeout(timer))
})
watch([folderPath, filter], () => {
  first.value = 0
})
watch(folderPath, () => window.scrollTo({ top: 0 }))

function changePage(page: PageState) {
  first.value = page.first
  rows.value = page.rows
  filesHeading.value?.scrollIntoView({ block: 'nearest' })
}

async function loadLibrary() {
  loading.value = true
  loadFailed.value = false
  try {
    entries.value = await dxfLibraryApiClient.getLibrary()
    const lastIndex = Math.max(0, contents.value.files.length - 1)
    first.value = Math.min(first.value, Math.floor(lastIndex / rows.value) * rows.value)
  } catch {
    loadFailed.value = true
  } finally {
    loading.value = false
  }
}

onMounted(loadLibrary)
</script>

<template>
  <div class="dxf-library">
    <AppPageHeader
      eyebrow="Produkty"
      title="Biblioteka DXF"
      description="Przeglądaj i pobieraj rysunki nieprzypisane do produktów."
      :icon="DraftingCompass"
    >
      <template #actions>
        <Button
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="loading"
          @click="loadLibrary"
        >
          <template #icon><RefreshCw :size="16" /></template>
        </Button>
      </template>
    </AppPageHeader>

    <div class="dxf-library__toolbar">
      <Breadcrumb
        :home="{ label: 'Biblioteka DXF', path: '' }"
        :model="breadcrumbs"
        aria-label="Ścieżka katalogu"
      >
        <template #item="{ item, label }">
          <RouterLink
            :to="{ name: 'dxf-library', query: item.path ? { folder: item.path } : {} }"
            :aria-current="item.path === folderPath ? 'page' : undefined"
          >
            <FolderOpen v-if="!item.path" :size="18" />{{ label }}
          </RouterLink>
        </template>
      </Breadcrumb>
      <IconField>
        <InputIcon><Search :size="16" /></InputIcon>
        <InputText
          v-model="search"
          placeholder="Szukaj pliku w tym folderze i podfolderach"
          aria-label="Szukaj po nazwie pliku"
          @keydown.esc="search = ''"
        />
        <Button
          v-if="search"
          text
          rounded
          severity="secondary"
          size="small"
          aria-label="Wyczyść wyszukiwanie"
          @click="search = ''"
          ><X :size="16"
        /></Button>
      </IconField>
    </div>

    <ProgressBar v-if="loading" mode="indeterminate" style="height: 4px" />
    <Message v-else-if="loadFailed" severity="error"
      >Nie udało się wczytać biblioteki. Spróbuj odświeżyć listę.</Message
    >
    <Message v-else-if="!currentEntries" severity="warn"
      >Ten folder już nie istnieje.
      <RouterLink to="/biblioteka-dxf">Wróć do biblioteki</RouterLink></Message
    >
    <template v-else>
      <section v-if="contents.folders.length">
        <h2>
          Foldery <span>{{ contents.folders.length }}</span>
        </h2>
        <div class="dxf-library__folders">
          <RouterLink
            v-for="{ folder, count } in contents.folders"
            :key="folder.path"
            :to="{ name: 'dxf-library', query: { folder: folder.path } }"
          >
            <Folder :size="20" />
            <strong>{{ folder.name }}</strong>
            <span :aria-label="'Liczba plików: ' + count">{{ count }}</span>
          </RouterLink>
        </div>
      </section>
      <section v-if="contents.files.length">
        <div ref="filesHeading" class="dxf-library__files-heading">
          <h2>
            {{ filter ? 'Wyniki wyszukiwania' : 'Pliki DXF' }}
            <span>{{ contents.files.length }}</span>
          </h2>
          <Paginator
            v-if="contents.files.length > defaultPageSize"
            :first="first"
            :rows="rows"
            :total-records="contents.files.length"
            :rows-per-page-options="[defaultPageSize, 24, 48]"
            :page-link-size="3"
            template="PrevPageLink PageLinks NextPageLink RowsPerPageDropdown"
            @page="changePage"
          />
        </div>
        <DxfFileGrid :files="pageFiles" :show-path="!!filter" @refresh="loadLibrary" />
        <Paginator
          v-if="contents.files.length > rows"
          class="dxf-library__pagination"
          :first="first"
          :rows="rows"
          :total-records="contents.files.length"
          :page-link-size="3"
          template="PrevPageLink PageLinks NextPageLink"
          @page="changePage"
        />
      </section>
      <Message v-else-if="!contents.folders.length" severity="secondary">
        {{ filter ? 'Nie znaleziono plików o podanej nazwie.' : 'Ten folder jest pusty.' }}
      </Message>
    </template>
  </div>
</template>

<style scoped>
.dxf-library {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 18px;
}
.dxf-library__toolbar,
.dxf-library__files-heading,
h2,
a {
  display: flex;
  align-items: center;
  gap: 10px;
}
.dxf-library__toolbar,
.dxf-library__files-heading {
  justify-content: space-between;
  flex-wrap: wrap;
}
.dxf-library__toolbar,
.dxf-library__folders a {
  padding: 14px 16px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  box-shadow: var(--app-shadow-sm);
}
.p-breadcrumb,
.p-paginator {
  padding: 0;
  background: transparent;
  max-width: 100%;
}
.p-breadcrumb :deep(ol) {
  flex-wrap: wrap;
}
a {
  text-decoration: none;
  color: var(--app-primary);
  font-size: 0.9rem;
  font-weight: 750;
  overflow-wrap: anywhere;
}
a[aria-current],
strong {
  color: var(--app-text);
}
.p-iconfield {
  width: min(100%, 390px);
}
.p-inputtext {
  width: 100%;
  padding-right: 38px;
}
.p-iconfield .p-button {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
}
h2 {
  margin: 0;
  font-size: 1.05rem;
  color: var(--app-text-heading);
  font-weight: 850;
}
h2 span,
.dxf-library__folders span {
  padding: 3px 9px;
  border-radius: var(--app-radius-pill);
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.8rem;
}
.dxf-library__folders {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(255px, 100%), 1fr));
  gap: 10px;
}
.dxf-library__folders span {
  flex-shrink: 0;
  margin-left: auto;
  white-space: nowrap;
}
.dxf-library__folders svg {
  flex: none;
}
.dxf-library__folders a:hover {
  background: var(--app-surface-tinted);
  border-color: var(--app-primary);
}
.dxf-library__files-heading {
  margin-bottom: 12px;
  scroll-margin-top: 110px;
}
.dxf-library__pagination {
  margin-top: 16px;
}
@media (max-width: 720px) {
  .p-iconfield {
    width: 100%;
  }
}
</style>
