<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { Download, Expand, Link2, Minus, Plus } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'

import { useRequireAccess } from '@/composables/auth/useRequireAccess'
import { dxfLibraryAccess } from '@/constants/access'
import type { DxfLibraryFile } from '@/types/dxf-library/responses/dxfLibrary.response.types'
import { useDxfPreviews } from '../composables/useDxfPreviews'
import DxfAssignmentDialog from './DxfAssignmentDialog.vue'
import DxfPreview from './DxfPreview.vue'

const props = defineProps<{ files: DxfLibraryFile[]; showPath: boolean }>()
const emit = defineEmits<{ refresh: [] }>()
const { canAccess } = useRequireAccess()
const canAssign = computed(() => canAccess(dxfLibraryAccess.assign))
const { drawings, download } = useDxfPreviews(() => props.files)
const selected = ref<DxfLibraryFile | null>(null)
const assignmentFile = ref<DxfLibraryFile | null>(null)
const zoom = ref(1)
const viewport = useTemplateRef('viewport')

watch(
  () => props.files,
  () => {
    selected.value = null
    assignmentFile.value = null
  },
)

function openPreview(file: DxfLibraryFile) {
  zoom.value = 1
  selected.value = file
}

function folderName(file: DxfLibraryFile) {
  return file.path.split('/').slice(0, -1).join(' / ') || 'Biblioteka DXF'
}

async function changeZoom(value: number) {
  const element = viewport.value
  if (!element) return

  const centerX = (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth
  const centerY = (element.scrollTop + element.clientHeight / 2) / element.scrollHeight
  zoom.value = value
  await nextTick()
  element.scrollLeft = centerX * element.scrollWidth - element.clientWidth / 2
  element.scrollTop = centerY * element.scrollHeight - element.clientHeight / 2
}
</script>

<template>
  <div class="dxf-files" :class="{ 'dxf-files--assignable': canAssign }">
    <article v-for="file in files" :key="file.path" class="dxf-file">
      <button type="button" class="dxf-file__open" :title="file.path" @click="openPreview(file)">
        <DxfPreview class="dxf-file__drawing" :drawing="drawings.get(file.path)" />
        <span class="dxf-file__name">{{ file.name }}</span>
        <span v-if="showPath" class="dxf-file__path">{{ folderName(file) }}</span>
      </button>
      <div class="dxf-file__actions">
        <Button
          v-if="canAssign"
          text
          rounded
          :aria-label="'Przypisz do produktu ' + file.name"
          title="Przypisz do produktu"
          @click="assignmentFile = file"
        >
          <Link2 :size="18" />
        </Button>
        <Button
          severity="secondary"
          text
          rounded
          :aria-label="'Pobierz ' + file.name"
          title="Pobierz DXF"
          @click="download(file)"
        >
          <Download :size="17" />
        </Button>
      </div>
    </article>
  </div>

  <Dialog
    :visible="!!selected && !assignmentFile"
    modal
    maximizable
    :draggable="false"
    header="Podgląd DXF"
    :style="{ width: 'min(1100px, calc(100vw - 24px))' }"
    :content-style="{ display: 'flex', flexDirection: 'column', minHeight: 0 }"
    @update:visible="selected = null"
  >
    <template v-if="selected">
      <div class="dxf-dialog__info">
        <strong>{{ selected.name }}</strong>
        <small>{{ folderName(selected) }}</small>
      </div>
      <div ref="viewport" class="dxf-dialog__viewport">
        <DxfPreview
          :drawing="drawings.get(selected.path)"
          :style="{ width: zoom * 100 + '%', height: zoom * 100 + '%' }"
        />
      </div>
    </template>
    <template #footer>
      <div v-if="selected" class="dxf-dialog__actions">
        <div v-if="drawings.get(selected.path)" class="dxf-dialog__zoom">
          <Button
            outlined
            severity="secondary"
            :disabled="zoom === 1"
            aria-label="Pomniejsz"
            @click="changeZoom(zoom / 2)"
          >
            <Minus :size="16" />
          </Button>
          <Button
            text
            severity="secondary"
            title="Dopasuj do okna"
            aria-label="Dopasuj do okna"
            @click="zoom = 1"
          >
            <Expand :size="16" />{{ zoom * 100 }}%
          </Button>
          <Button
            outlined
            severity="secondary"
            :disabled="zoom >= 8"
            aria-label="Powiększ"
            @click="changeZoom(zoom * 2)"
          >
            <Plus :size="16" />
          </Button>
        </div>
        <div class="dxf-dialog__buttons">
          <Button label="Pobierz DXF" severity="secondary" outlined @click="download(selected)">
            <template #icon><Download :size="16" /></template>
          </Button>
          <Button v-if="canAssign" label="Przypisz do produktu" @click="assignmentFile = selected">
            <template #icon><Link2 :size="16" /></template>
          </Button>
        </div>
      </div>
    </template>
  </Dialog>

  <DxfAssignmentDialog
    v-if="assignmentFile && canAssign"
    :file="assignmentFile"
    :drawing="drawings.get(assignmentFile.path)"
    @close="assignmentFile = null"
    @refresh="emit('refresh')"
  />
</template>

<style scoped>
.dxf-files {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(285px, 100%), 1fr));
  gap: 16px;
}
.dxf-file {
  --drawing-height: 180px;
  position: relative;
  overflow: hidden;
  border-radius: var(--app-radius-lg);
  border: 1px solid var(--app-border);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-sm);
  transition:
    border-color 0.18s,
    box-shadow 0.18s;
}
.dxf-file:hover,
.dxf-file:focus-within {
  border-color: var(--app-primary);
  box-shadow: var(--app-shadow-md);
}
.dxf-file__open {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  width: 100%;
  height: 100%;
  min-height: calc(var(--drawing-height) + 56px);
  padding: 0 0 14px;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  color: var(--app-text);
}
.dxf-file .dxf-file__drawing {
  height: var(--drawing-height);
  flex: none;
  padding: 12px;
  border-bottom: 1px solid var(--app-border);
}
.dxf-file__name,
.dxf-file__path {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  overflow-wrap: anywhere;
  margin: 14px 52px 0 14px;
  line-height: 1.45;
  font-size: 0.9rem;
  font-weight: 750;
}
.dxf-file__path {
  margin-top: 5px;
  font-size: 0.78rem;
  color: var(--app-text-muted);
  font-weight: 500;
}
.dxf-files--assignable .dxf-file__name,
.dxf-files--assignable .dxf-file__path {
  margin-right: 96px;
}
.dxf-file__actions {
  display: flex;
  position: absolute;
  right: 8px;
  top: calc(var(--drawing-height) + 8px);
}
.dxf-dialog__info {
  display: grid;
  gap: 6px;
  overflow-wrap: anywhere;
  margin-bottom: 14px;
}
.dxf-dialog__info small {
  color: var(--app-text-muted);
}
.dxf-dialog__viewport {
  flex: 1 1 auto;
  height: min(58vh, 640px);
  min-height: 140px;
  overflow: auto;
  border-radius: var(--app-radius);
  border: 1px solid var(--app-border);
}
.dxf-dialog__zoom,
.dxf-dialog__buttons,
.dxf-dialog__actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.dxf-dialog__actions {
  width: 100%;
  justify-content: space-between;
}
</style>
