<script setup lang="ts">
import moment from '@/utils/formatDate'
import { BellRing, Check, CheckCheck, Plus, Users, X } from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'

import { getUserInitial } from '@/utils/stringUtils'
import AnnouncementCard from './components/AnnouncementCard.vue'
import AnnouncementEditor from './components/AnnouncementEditor.vue'
import { useAnnouncementsPage } from './composables/useAnnouncementsPage'

const {
  announcements,
  canManageAnnouncements,
  confirmDeleteAnnouncement,
  form,
  formDialogVisible,
  formError,
  formTitle,
  getTargetAvatar,
  isDeleting,
  isMarkingAllRead,
  isPageLoadingVisible,
  isSaving,
  isStatsLoadingVisible,
  markAllAsRead,
  markAsRead,
  openCreateDialog,
  openEditDialog,
  openStatsDialog,
  pendingCommentIds,
  pendingReactionIds,
  pendingReadIds,
  readStats,
  resetForm,
  saveAnnouncement,
  selectedStatsAnnouncement,
  stats,
  statsDialogVisible,
  submitComment,
  targetSummary,
  targets,
  toggleReaction,
  unreadCount,
} = useAnnouncementsPage()
</script>

<template>
  <main class="announcements-page">
    <section class="announcements-page__heading">
      <span class="announcements-page__title-mark">
        <BellRing :size="23" />
      </span>
      <div>
        <Tag value="Ogłoszenia" />
        <h1>Tablica komunikatów</h1>
        <p>
          Publikuj informacje dla zespołu i domykaj odczyt, reakcje oraz komentarze w jednym widoku.
        </p>
      </div>
    </section>

    <section class="announcements-page__summary" aria-label="Podsumowanie ogłoszeń">
      <div>
        <BellRing :size="19" />
        <span>Nieprzeczytane</span>
        <strong>{{ unreadCount }}</strong>
      </div>
      <div>
        <Users :size="19" />
        <span>Odbiorcy</span>
        <strong>{{ canManageAnnouncements ? targets.length : 'Widoczne' }}</strong>
      </div>
    </section>

    <section class="announcements-page__toolbar">
      <div>
        <strong>Komunikaty</strong>
        <small>{{ announcements.length }} wpisów na tablicy</small>
      </div>

      <div class="announcements-page__toolbar-actions">
        <Button
          type="button"
          label="Oznacz wszystkie"
          severity="secondary"
          outlined
          :disabled="unreadCount === 0"
          :loading="isMarkingAllRead"
          @click="markAllAsRead"
        >
          <template #icon>
            <CheckCheck :size="17" />
          </template>
        </Button>
        <Button
          v-if="canManageAnnouncements"
          type="button"
          label="Nowe ogłoszenie"
          @click="openCreateDialog"
        >
          <template #icon>
            <Plus :size="17" />
          </template>
        </Button>
      </div>
    </section>

    <section class="announcements-page__content">
      <div v-if="isPageLoadingVisible" class="announcements-page__loading">
        <ProgressSpinner
          class="announcements-page__spinner"
          :stroke-width="4"
          aria-label="Ładowanie ogłoszeń"
        />
      </div>

      <Message v-else-if="!announcements.length" severity="info">
        Brak ogłoszeń na tablicy.
      </Message>

      <AnnouncementCard
        v-for="announcement in announcements"
        v-else
        :key="announcement.id"
        :announcement="announcement"
        :can-manage="canManageAnnouncements"
        :is-deleting="isDeleting"
        :pending-read-ids="pendingReadIds"
        :pending-reaction-ids="pendingReactionIds"
        :pending-comment-ids="pendingCommentIds"
        @stats="openStatsDialog"
        @edit="openEditDialog"
        @delete="confirmDeleteAnnouncement"
        @read="markAsRead"
        @reaction="toggleReaction"
        @comment="submitComment"
      />
    </section>

    <Dialog
      v-model:visible="formDialogVisible"
      modal
      :draggable="false"
      :header="formTitle"
      class="announcements-page__dialog"
      @hide="resetForm"
    >
      <form class="announcements-page__form" @submit.prevent="saveAnnouncement">
        <Message v-if="formError" severity="error">
          {{ formError }}
        </Message>

        <label>
          <span>Tytuł</span>
          <InputText v-model="form.title" placeholder="Krótki tytuł komunikatu" fluid />
        </label>

        <label>
          <span>Treść</span>
          <AnnouncementEditor v-model="form.content" />
        </label>

        <label>
          <span>Odbiorcy</span>
          <MultiSelect
            v-model="form.targetUserIds"
            :options="targets"
            option-label="username"
            option-value="id"
            display="chip"
            filter
            fluid
            placeholder="Wszyscy"
          >
            <template #option="{ option }">
              <div class="announcements-page__target-option">
                <Avatar
                  :image="getTargetAvatar(option)"
                  :label="getTargetAvatar(option) ? undefined : getUserInitial(option.username)"
                  shape="square"
                />
                <span>{{ option.username }}</span>
              </div>
            </template>
          </MultiSelect>
          <small>{{ targetSummary }}</small>
        </label>

        <div class="announcements-page__dialog-actions">
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="formDialogVisible = false"
          >
            <template #icon>
              <X :size="17" />
            </template>
          </Button>
          <Button type="submit" label="Zapisz" :loading="isSaving">
            <template #icon>
              <Check :size="17" />
            </template>
          </Button>
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="statsDialogVisible"
      modal
      :draggable="false"
      header="Statystyki ogłoszenia"
      class="announcements-page__stats-dialog"
    >
      <section class="announcements-page__stats">
        <div v-if="selectedStatsAnnouncement" class="announcements-page__stats-heading">
          <strong>{{ selectedStatsAnnouncement.title }}</strong>
          <span>
            Przeczytało {{ readStats.read }} z {{ readStats.total }} użytkowników ({{
              readStats.percent
            }}%)
          </span>
        </div>

        <div v-if="isStatsLoadingVisible" class="announcements-page__stats-loading">
          <ProgressSpinner :stroke-width="4" aria-label="Ładowanie statystyk" />
        </div>

        <div v-else-if="stats.length" class="announcements-page__stats-table">
          <table>
            <thead>
              <tr>
                <th>Użytkownik</th>
                <th>Status</th>
                <th>Data odczytu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in stats" :key="item.username">
                <td>{{ item.username }}</td>
                <td>
                  <Tag
                    :value="item.isRead ? 'Przeczytane' : 'Nieprzeczytane'"
                    :severity="item.isRead ? 'success' : 'secondary'"
                  />
                </td>
                <td>{{ item.readAt ? moment(item.readAt).format('DD MMM YYYY, HH:mm') : '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <Message v-else severity="info">Brak danych o odbiorcach tego ogłoszenia.</Message>
      </section>
    </Dialog>
  </main>
</template>

<style scoped>
.announcements-page {
  display: grid;
  gap: 22px;
}

.announcements-page__heading {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: var(--app-radius);
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.announcements-page__title-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.announcements-page__heading h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.announcements-page__heading p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.announcements-page__summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.announcements-page__summary div {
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

.announcements-page__summary span {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-weight: 900;
  text-transform: uppercase;
}

.announcements-page__summary strong {
  grid-column: 2;
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
}

.announcements-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 16px 42px rgba(18, 31, 104, 0.08);
}

.announcements-page__toolbar strong,
.announcements-page__toolbar small {
  display: block;
}

.announcements-page__toolbar strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.announcements-page__toolbar small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.announcements-page__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 9px;
}

.announcements-page__content {
  position: relative;
  display: grid;
  gap: 14px;
}

.announcements-page__loading,
.announcements-page__stats-loading {
  min-height: 240px;
  display: grid;
  place-items: center;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.74);
}

.announcements-page__spinner {
  width: 46px;
  height: 46px;
}

.announcements-page__form {
  width: min(760px, 82vw);
  display: grid;
  gap: 16px;
}

.announcements-page__form label {
  display: grid;
  gap: 7px;
}

.announcements-page__form label > span {
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.announcements-page__form label > small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.announcements-page__target-option {
  display: flex;
  align-items: center;
  gap: 9px;
}

.announcements-page__dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}

.announcements-page__stats {
  width: min(760px, 84vw);
  display: grid;
  gap: 16px;
}

.announcements-page__stats-heading {
  display: grid;
  gap: 5px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.16);
}

.announcements-page__stats-heading strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.announcements-page__stats-heading span {
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 750;
}

.announcements-page__stats-table {
  max-height: 520px;
  overflow: auto;
  border: 1px solid rgba(126, 131, 153, 0.16);
  border-radius: 8px;
}

.announcements-page__stats-table table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
}

.announcements-page__stats-table th,
.announcements-page__stats-table td {
  padding: 10px 12px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.12);
  text-align: left;
}

.announcements-page__stats-table th {
  position: sticky;
  top: 0;
  background: var(--color-neutral-50);
  color: var(--app-text-muted);
  font-weight: 900;
}

@media (max-width: 900px) {
  .announcements-page__summary {
    grid-template-columns: 1fr;
  }

  .announcements-page__toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

  .announcements-page__toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .announcements-page__heading {
    align-items: flex-start;
  }

  .announcements-page__title-mark {
    width: 46px;
    height: 46px;
  }

  .announcements-page__dialog-actions {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
