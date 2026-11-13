<script setup lang="ts">
import { ClipboardList, FolderKanban, MessageCircle, Plus, Search, Users } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'

import ProjectCard from './components/ProjectCard.vue'
import ProjectDetail from './components/ProjectDetail.vue'
import ProjectDialog from './components/ProjectDialog.vue'
import ProjectStatusSidebar from './components/ProjectStatusSidebar.vue'
import { useProjectsPage } from './composables/useProjectsPage'
import AppPageHeader from '@/components/layout/AppPageHeader.vue'
import AppStatistics from '@/components/layout/AppStatistics.vue'

const {
  addComment,
  authStore,
  canManageEditedProject,
  canManageProjects,
  canWriteProjects,
  changeProjectStatus,
  commentsCount,
  confirmDeleteComment,
  confirmDeleteProject,
  editedProject,
  filteredProjects,
  formError,
  isPageLoadingVisible,
  isProjectLoadingVisible,
  isSavingComment,
  isSavingProject,
  openCreateDialog,
  openEditDialog,
  openProjectsCount,
  projectDialogVisible,
  projects,
  saveProject,
  search,
  selectedProject,
  selectedStatus,
  selectProject,
  statuses,
  unreadCounts,
  users,
} = useProjectsPage()
</script>

<template>
  <main class="projects-page">
    <AppPageHeader
      eyebrow="Projekty"
      title="Projekty"
      description="Planowanie, przypisania, statusy i komentarze w jednym widoku roboczym."
      :icon="FolderKanban"
    />

    <AppStatistics
      aria-label="Podsumowanie projektów"
      :items="[
        { icon: ClipboardList, label: 'Otwarte', value: openProjectsCount },
        { icon: MessageCircle, label: 'Komentarze', value: commentsCount },
        { icon: Users, label: 'Użytkownicy', value: users.length },
      ]"
    />

    <section class="projects-page__toolbar">
      <div class="projects-page__search">
        <Search :size="18" />
        <InputText v-model="search" placeholder="Szukaj po tytule, opisie lub autorze" fluid />
      </div>

      <div class="projects-page__toolbar-actions">
        <Button
          v-if="canWriteProjects"
          type="button"
          label="Nowy projekt"
          @click="openCreateDialog"
        >
          <template #icon>
            <Plus :size="17" />
          </template>
        </Button>
      </div>
    </section>

    <section class="projects-page__workspace">
      <ProjectStatusSidebar
        :statuses="statuses"
        :projects="projects"
        :selected-status="selectedStatus"
        :unread-counts="unreadCounts"
        @select="selectedStatus = $event"
      />

      <section class="projects-page__list">
        <header class="projects-page__list-header">
          <div>
            <FolderKanban :size="18" />
            <strong>Projekty</strong>
          </div>
          <small>{{ filteredProjects.length }} pozycji</small>
        </header>

        <div v-if="isPageLoadingVisible" class="projects-page__loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie projektów" />
        </div>

        <Message v-else-if="!filteredProjects.length" severity="info">
          Brak projektów dla wybranych filtrów.
        </Message>

        <div v-else class="projects-page__projects">
          <ProjectCard
            v-for="project in filteredProjects"
            :key="project.id"
            :project="project"
            :is-selected="selectedProject?.id === project.id"
            :unread-count="unreadCounts[project.id] ?? 0"
            @select="selectProject"
          />
        </div>
      </section>

      <div class="projects-page__detail-shell">
        <div v-if="isProjectLoadingVisible" class="projects-page__detail-loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie projektu" />
        </div>
        <ProjectDetail
          v-else
          :project="selectedProject"
          :statuses="statuses"
          :can-write="canWriteProjects"
          :can-manage="canManageProjects"
          :current-user-id="authStore.user?.id"
          :is-saving="isSavingProject"
          :is-comment-saving="isSavingComment"
          @edit="openEditDialog"
          @delete="confirmDeleteProject"
          @status-change="changeProjectStatus"
          @add-comment="addComment"
          @delete-comment="confirmDeleteComment"
        />
      </div>
    </section>

    <ProjectDialog
      v-model:visible="projectDialogVisible"
      :project="editedProject"
      :statuses="statuses"
      :users="users"
      :can-manage-assignments="canManageEditedProject"
      :error="formError"
      :is-saving="isSavingProject"
      @submit="saveProject"
    />
  </main>
</template>

<style scoped>
.projects-page {
  display: grid;
  gap: 22px;
}

.projects-page__toolbar {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  box-shadow: var(--app-shadow-md);
}

.projects-page__search {
  min-width: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 9px;
  color: var(--app-text-muted);
}

.projects-page__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.projects-page__workspace {
  display: grid;
  grid-template-columns: minmax(220px, 280px) minmax(320px, 0.95fr) minmax(360px, 1.25fr);
  gap: 14px;
  align-items: start;
}

.projects-page__list {
  display: grid;
  align-content: start;
  gap: 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 74%, transparent);
  box-shadow: var(--app-shadow-md);
}

.projects-page__list-header,
.projects-page__list-header div {
  display: flex;
  align-items: center;
}

.projects-page__list-header {
  justify-content: space-between;
  gap: 12px;
}

.projects-page__list-header div {
  gap: 8px;
  color: var(--app-text);
}

.projects-page__list-header strong {
  font-size: 1rem;
  font-weight: 950;
}

.projects-page__list-header small {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 800;
}

.projects-page__projects {
  max-height: 760px;
  display: grid;
  gap: 10px;
  overflow: auto;
  padding-right: 2px;
}

.projects-page__loading,
.projects-page__detail-loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: color-mix(in srgb, var(--color-white) 74%, transparent);
}

.projects-page__detail-shell {
  position: sticky;
  top: 110px;
}

@media (max-width: 1220px) {
  .projects-page__workspace {
    grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);
  }

  .projects-page__detail-shell {
    position: static;
    grid-column: 1 / -1;
  }
}

@media (max-width: 900px) {
  .projects-page__toolbar,
  .projects-page__workspace {
    grid-template-columns: 1fr;
  }

  .projects-page__toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
}
</style>
