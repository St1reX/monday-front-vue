<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import {
  CalendarClock,
  Check,
  ImagePlus,
  MessageCircle,
  Pencil,
  Send,
  Trash2,
  UserRound,
  X,
} from '@lucide/vue'
import Button from 'primevue/button'
import Galleria from 'primevue/galleria'
import Message from 'primevue/message'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'

import AppImage from '@/components/common/AppImage.vue'
import type {
  ProjectComment,
  ProjectStatus,
  Project,
} from '@/types/projects/responses/projects.response.types'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import { getAcronym } from '@/utils/formatting/stringUtils'
import { getStatusStyle, getStatusTone } from '../projectUtils'

const props = defineProps<{
  project: Project | null
  statuses: ProjectStatus[]
  canWrite: boolean
  canManage: boolean
  currentUserId?: number
  isSaving: boolean
  isCommentSaving: boolean
}>()

const emit = defineEmits<{
  edit: [project: Project]
  delete: [project: Project]
  statusChange: [project: Project, status: string]
  addComment: [project: Project, comment: string, image: File | null]
  deleteComment: [project: Project, comment: ProjectComment]
}>()

const comment = ref('')
const image = ref<File | null>(null)
const imagePreviewUrl = ref<string | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const galleryVisible = ref(false)
const galleryActiveIndex = ref(0)

const selectedStatus = computed({
  get: () => props.project?.status.code ?? null,
  set: (status) => {
    if (!props.project || !status || status === props.project.status.code) {
      return
    }

    emit('statusChange', props.project, status)
  },
})

function submitComment(): void {
  if (!props.project || !comment.value.trim()) {
    return
  }

  emit('addComment', props.project, comment.value, image.value)
  comment.value = ''
  clearImage()
}

function selectImage(event: Event): void {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0] ?? null

  image.value = file
  imagePreviewUrl.value = file ? URL.createObjectURL(file) : null
}

function clearImage(): void {
  if (imagePreviewUrl.value) {
    URL.revokeObjectURL(imagePreviewUrl.value)
  }

  image.value = null
  imagePreviewUrl.value = null

  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

function canDeleteComment(commentRow: ProjectComment): boolean {
  return props.canWrite && (props.canManage || commentRow.userId === props.currentUserId)
}

const canDeleteProject = computed(() =>
  props.canWrite &&
  Boolean(props.project) &&
  (props.canManage || props.project?.createdBy === props.currentUserId),
)

const galleryImages = computed(() =>
  (props.project?.comments ?? [])
    .filter((commentRow) => commentRow.image)
    .map((commentRow) => ({
      id: commentRow.id,
      src: resolveBackendAssetUrl(commentRow.image) ?? '',
      alt: `Załącznik komentarza ${commentRow.username ?? 'użytkownika'}`,
    }))
    .filter((item) => item.src),
)

function openGallery(commentId: number): void {
  const index = galleryImages.value.findIndex((item) => item.id === commentId)

  galleryActiveIndex.value = Math.max(index, 0)
  galleryVisible.value = true
}
</script>

<template>
  <section class="project-detail">
    <div v-if="!project" class="project-detail__empty">
      <MessageCircle :size="42" />
      <strong>Wybierz projekt</strong>
      <span>Szczegóły, komentarze i przypisania pokażą się w tym panelu.</span>
    </div>

    <template v-else>
      <header class="project-detail__header">
        <div>
          <Tag
            :value="project.status.label"
            :severity="getStatusTone(project.status)"
            :style="getStatusStyle(project.status)"
          />
          <h2>{{ project.title }}</h2>
          <p>{{ project.description || 'Brak opisu.' }}</p>
        </div>

        <div v-if="canWrite" class="project-detail__actions">
          <Button type="button" aria-label="Edytuj" title="Edytuj" text @click="emit('edit', project)">
            <Pencil :size="17" />
          </Button>
          <Button
            v-if="canDeleteProject"
            type="button"
            aria-label="Usuń"
            title="Usuń"
            severity="danger"
            text
            @click="emit('delete', project)"
          >
            <Trash2 :size="17" />
          </Button>
        </div>
      </header>

      <div class="project-detail__meta-grid">
        <div>
          <UserRound :size="17" />
          <span>Autor</span>
          <strong>{{ project.creatorName ?? 'Użytkownik' }}</strong>
        </div>
        <div>
          <CalendarClock :size="17" />
          <span>Aktualizacja</span>
          <strong>{{ formatLocalizedDate(project.updatedAt, 'DD MMM YYYY, HH:mm') }}</strong>
        </div>
      </div>

      <section class="project-detail__section">
        <header>
          <strong>Status</strong>
        </header>
        <Select
          v-model="selectedStatus"
          :options="statuses"
          option-label="label"
          option-value="code"
          :disabled="!canWrite || isSaving"
          fluid
        />
      </section>

      <section class="project-detail__section">
        <header>
          <strong>Przypisani</strong>
          <small>{{ project.assignees.length }}</small>
        </header>
        <div v-if="project.assignees.length" class="project-detail__assignees">
          <span v-for="assignee in project.assignees" :key="assignee.id">
            <AppImage
              class="project-detail__avatar"
              :image-path="assignee.avatar"
              :alt="`Zdjęcie profilowe: ${assignee.username ?? 'Użytkownik'}`"
              :fallback-text="getAcronym(assignee.username)"
              fit="cover"
            />
            {{ assignee.username ?? 'Użytkownik' }}
          </span>
        </div>
        <p v-else class="project-detail__muted">Brak przypisanych osób.</p>
      </section>

      <section class="project-detail__section">
        <header>
          <strong>Komentarze</strong>
          <small>{{ project.comments?.length ?? 0 }}</small>
        </header>

        <div v-if="project.comments?.length" class="project-detail__comments">
          <article
            v-for="commentRow in project.comments"
            :key="commentRow.id"
            class="project-detail__comment"
          >
            <AppImage
              class="project-detail__comment-avatar"
              :image-path="commentRow.avatar"
              :alt="`Zdjęcie profilowe: ${commentRow.username ?? 'Użytkownik'}`"
              :fallback-text="getAcronym(commentRow.username)"
              fit="cover"
            />
            <div class="project-detail__comment-body">
              <div class="project-detail__comment-meta">
                <strong>{{ commentRow.username ?? 'Użytkownik' }}</strong>
                <span>{{ formatLocalizedDate(commentRow.createdAt, 'DD MMM YYYY, HH:mm') }}</span>
                <Button
                  v-if="canDeleteComment(commentRow)"
                  type="button"
                  aria-label="Usuń komentarz"
                  title="Usuń komentarz"
                  severity="danger"
                  text
                  size="small"
                  @click="emit('deleteComment', project, commentRow)"
                >
                  <Trash2 :size="14" />
                </Button>
              </div>
              <p>{{ commentRow.comment }}</p>
              <button
                v-if="commentRow.image"
                type="button"
                class="project-detail__comment-image"
                @click="openGallery(commentRow.id)"
              >
                <AppImage
                  class="project-detail__comment-image-preview"
                  :source="commentRow.image"
                  alt="Załącznik komentarza"
                  fit="cover"
                />
              </button>
            </div>
          </article>
        </div>

        <p v-else class="project-detail__muted">Brak komentarzy.</p>

        <form v-if="canWrite" class="project-detail__comment-form" @submit.prevent="submitComment">
          <Textarea v-model="comment" rows="3" auto-resize placeholder="Dodaj komentarz..." fluid />
          <div v-if="imagePreviewUrl" class="project-detail__image-preview">
            <AppImage
              class="project-detail__image-preview-image"
              :source="imagePreviewUrl"
              alt="Podgląd załącznika"
              fit="cover"
            />
            <Button
              type="button"
              aria-label="Usuń obraz"
              title="Usuń obraz"
              severity="danger"
              text
              @click="clearImage"
            >
              <X :size="16" />
            </Button>
          </div>
          <div class="project-detail__comment-actions">
            <input ref="fileInput" type="file" accept="image/*" hidden @change="selectImage" />
            <Button
              type="button"
              label="Obraz"
              severity="secondary"
              outlined
              @click="fileInput?.click()"
            >
              <template #icon>
                <ImagePlus :size="17" />
              </template>
            </Button>
            <Button type="submit" label="Wyślij" :loading="isCommentSaving">
              <template #icon>
                <Send :size="17" />
              </template>
            </Button>
          </div>
        </form>
      </section>

      <Galleria
        v-model:visible="galleryVisible"
        v-model:active-index="galleryActiveIndex"
        :value="galleryImages"
        full-screen
        circular
        :show-thumbnails="galleryImages.length > 1"
        :show-thumbnail-navigators="false"
        :num-visible="5"
        container-class="project-detail__gallery"
      >
        <template #item="{ item }">
          <AppImage :source="item.src" :alt="item.alt" class="project-detail__gallery-image" fit="contain" />
        </template>
        <template #thumbnail="{ item }">
          <AppImage :source="item.src" :alt="item.alt" class="project-detail__gallery-thumbnail" fit="cover" />
        </template>
      </Galleria>
    </template>
  </section>
</template>

<style scoped>
.project-detail {
  min-height: 640px;
  display: grid;
  align-content: start;
  gap: 16px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-white);
  box-shadow: var(--app-shadow-md);
}

.project-detail__empty {
  min-height: 520px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 8px;
  color: var(--app-text-muted);
  text-align: center;
}

.project-detail__empty strong {
  color: var(--app-text);
  font-size: 1.1rem;
  font-weight: 950;
}

.project-detail__empty span {
  max-width: 320px;
  font-size: 0.9rem;
  font-weight: 650;
  line-height: 1.5;
}

.project-detail__header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
}

.project-detail__header > div:first-child {
  min-width: 0;
}

.project-detail__header h2 {
  margin: 10px 0 0;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
  line-height: 1.2;
  overflow-wrap: anywhere;
}

.project-detail__header p {
  margin: 8px 0 0;
  color: var(--app-text-soft);
  font-size: 0.95rem;
  font-weight: 650;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.project-detail__actions,
.project-detail__assignees,
.project-detail__comment-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.project-detail__meta-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.project-detail__meta-grid div {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 9px;
  row-gap: 3px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
}

.project-detail__meta-grid span {
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 850;
  text-transform: uppercase;
}

.project-detail__meta-grid strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 0.88rem;
  font-weight: 900;
}

.project-detail__section {
  display: grid;
  gap: 10px;
}

.project-detail__section > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.project-detail__section > header strong {
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 950;
}

.project-detail__section > header small {
  min-width: 26px;
  height: 23px;
  display: inline-grid;
  place-items: center;
  border-radius: var(--app-radius-pill);
  background: var(--color-neutral-100);
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
}

.project-detail__assignees span {
  min-height: 34px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 9px 4px 4px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.project-detail__avatar,
.project-detail__comment-avatar {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}

.project-detail__comments {
  display: grid;
  gap: 10px;
}

.project-detail__comment {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 10px;
}

.project-detail__comment-body {
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
}

.project-detail__comment-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 750;
}

.project-detail__comment-meta strong {
  color: var(--app-text);
  font-weight: 900;
}

.project-detail__comment-meta :deep(.p-button) {
  margin-left: auto;
}

.project-detail__comment-body p {
  margin: 6px 0 0;
  color: var(--app-text-soft);
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.project-detail__comment-image {
  width: fit-content;
  display: block;
  margin-top: 10px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: zoom-in;
}

.project-detail__comment-image-preview,
.project-detail__image-preview-image {
  max-width: 220px;
  max-height: 160px;
  display: block;
  border-radius: var(--app-radius-md);
  object-fit: cover;
}

.project-detail__gallery-image {
  max-width: min(92vw, 1100px);
  max-height: 78vh;
  display: block;
  object-fit: contain;
}

.project-detail__gallery-thumbnail {
  width: 72px;
  height: 52px;
  display: block;
  border-radius: var(--app-radius-sm);
  object-fit: cover;
}

.project-detail__muted {
  margin: 0;
  padding: 12px;
  border: 1px dashed color-mix(in srgb, var(--color-neutral-500) 24%, transparent);
  border-radius: var(--app-radius-md);
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
  text-align: center;
}

.project-detail__comment-form {
  display: grid;
  gap: 9px;
}

.project-detail__image-preview {
  width: fit-content;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--color-neutral-50);
}

.project-detail__comment-actions {
  justify-content: flex-end;
}

@media (max-width: 640px) {
  .project-detail__header,
  .project-detail__meta-grid {
    grid-template-columns: 1fr;
  }
}
</style>
