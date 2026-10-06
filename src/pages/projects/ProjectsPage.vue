<script setup lang="ts">
import { ClipboardList, FolderKanban, MessageCircle, Plus, Search, Users } from '@lucide/vue'
import Button from 'primevue/button'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import ProjectCard from './components/ProjectCard.vue'
import ProjectDetail from './components/ProjectDetail.vue'
import ProjectDialog from './components/ProjectDialog.vue'
import ProjectStatusSidebar from './components/ProjectStatusSidebar.vue'
import { useProjectsPage } from './composables/useProjectsPage'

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
    <section class="projects-page__heading">
      <span class="projects-page__title-mark">
        <FolderKanban :size="23" />
      </span>
      <div>
        <Tag value="Projekty" />
        <h1>Projekty</h1>
        <p>Planowanie, przypisania, statusy i komentarze w jednym widoku roboczym.</p>
      </div>
    </section>

    <section class="projects-page__summary" aria-label="Podsumowanie projektów">
      <div>
        <ClipboardList :size="19" />
        <span>Otwarte</span>
        <strong>{{ openProjectsCount }}</strong>
      </div>
      <div>
        <MessageCircle :size="19" />
        <span>Komentarze</span>
        <strong>{{ commentsCount }}</strong>
      </div>
      <div>
        <Users :size="19" />
        <span>Użytkownicy</span>
        <strong>{{ users.length }}</strong>
      </div>
    </section>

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

.projects-page__heading {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.projects-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.projects-page__heading h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.projects-page__heading p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.projects-page__summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.projects-page__summary div {
  min-height: 92px;
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  column-gap: 10px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.projects-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.projects-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}

.projects-page__toolbar {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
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
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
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
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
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
  .projects-page__workspace,
  .projects-page__summary {
    grid-template-columns: 1fr;
  }

  .projects-page__toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .projects-page__heading {
    align-items: flex-start;
  }

  .projects-page__title-mark {
    width: 46px;
    height: 46px;
  }
}
</style>
