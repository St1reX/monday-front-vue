<script setup lang="ts">
import { computed, ref } from 'vue'
import 'quill'
import {
  BellRing,
  CheckCircle2,
  Clock3,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import MultiSelect from 'primevue/multiselect'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'

import AnimatedProgressBar from '@/components/common/AnimatedProgressBar.vue'
import AppImage from '@/components/common/AppImage.vue'
import { formatLocalizedDate } from '@/utils/date/formatDate'
import { getInitial } from '@/utils/formatting/stringUtils'
import AnnouncementEditor from '@/pages/announcements/components/AnnouncementEditor.vue'
import { sanitizeAnnouncementContent } from '@/pages/announcements/utils/announcementUtils'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import { useAdminAnnouncementReadChart } from './composables/useAdminAnnouncementReadChart'
import { useAdminAnnouncements } from './composables/useAdminAnnouncements'
import { announcementSortOptions } from './composables/useAdminAnnouncementsFilters'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'

const {
  announcements,
  confirmDeleteAnnouncement,
  filteredAnnouncements,
  form,
  formError,
  formTitle,
  formVisible,
  isDeleting,
  isLoading,
  isLoadingStats,
  isSaving,
  openCreateDialog,
  openEditDialog,
  readStats,
  resetForm,
  search,
  selectAnnouncement,
  selectedAnnouncement,
  sort,
  stats,
  targetSummary,
  targets,
  unreadCount,
  saveAnnouncement,
} = useAdminAnnouncements()

const { chartElement, hasReadHistory } = useAdminAnnouncementReadChart(stats)
const animatedAnnouncementsCount = useAnimatedNumber(computed(() => announcements.value.length))
const animatedUnreadCount = useAnimatedNumber(unreadCount)
const animatedReadPercent = useAnimatedNumber(computed(() => readStats.value.percent))
const animatedReadCount = useAnimatedNumber(computed(() => readStats.value.read))
const animatedTotalCount = useAnimatedNumber(computed(() => readStats.value.total))
const recipientDialogVisible = ref(false)
const engagement = computed(() =>
  selectedAnnouncement.value
    ? (selectedAnnouncement.value.commentsCount ?? 0) +
      Object.values(selectedAnnouncement.value.reactions ?? {}).reduce(
        (sum, count) => sum + count,
        0,
      )
    : 0,
)
</script>

<template>
  <main class="announcements-admin">
    <AdminSectionHeader
      eyebrow="Komunikacja"
      title="Ogłoszenia"
      description="Twórz komunikaty, obserwuj ich zasięg i domykaj ważne odczyty."
    >
      <template #actions
        ><Button type="button" label="Nowe ogłoszenie" @click="openCreateDialog"
          ><template #icon><Plus :size="17" /></template></Button
      ></template>
      <template #metrics
        ><section class="announcements-admin__overview" aria-label="Podsumowanie ogłoszeń">
          <AdminMetricCard class="announcement-overview-card" :index="0">
            <span class="announcement-overview-card__icon"><FileText :size="18" /></span>
            <small>Na tablicy</small><strong>{{ animatedAnnouncementsCount }}</strong
            ><em>opublikowanych wpisów</em>
          </AdminMetricCard>
          <AdminMetricCard class="announcement-overview-card" :index="1">
            <span class="announcement-overview-card__icon is-danger"><BellRing :size="18" /></span>
            <small>Do przeczytania</small><strong>{{ animatedUnreadCount }}</strong
            ><em>dla Twojego konta</em>
          </AdminMetricCard>
          <AdminMetricCard
            class="announcement-overview-card announcement-overview-card--accent"
            :index="2"
          >
            <span class="announcement-overview-card__icon"><UsersRound :size="18" /></span>
            <small v-if="selectedAnnouncement">Zasięg wybranego</small><small v-else>Zasięg</small>
            <strong>{{ animatedReadPercent }}%</strong
            ><em>{{ animatedReadCount }} z {{ animatedTotalCount }} odbiorców przeczytało</em>
          </AdminMetricCard>
        </section></template
      >
    </AdminSectionHeader>

    <section class="announcements-workspace">
      <div class="announcements-stream">
        <div class="announcements-stream__toolbar">
          <label class="announcements-search"
            ><Search :size="16" /><InputText v-model="search" placeholder="Szukaj ogłoszeń"
          /></label>
          <Select
            v-model="sort"
            :options="announcementSortOptions"
            option-label="label"
            option-value="value"
          />
        </div>

        <div v-if="isLoading" class="announcements-state">
          <ProgressSpinner :stroke-width="4" /><span>Ładowanie newsroomu...</span>
        </div>
        <div v-else-if="!filteredAnnouncements.length" class="announcements-state">
          <BellRing :size="28" /><span>Brak ogłoszeń dla wybranych filtrów.</span>
        </div>
        <div v-else class="announcements-list">
          <button
            v-for="announcement in filteredAnnouncements"
            :key="announcement.id"
            type="button"
            class="announcement-item"
            :class="{
              'is-selected': selectedAnnouncement?.id === announcement.id,
              'is-unread': announcement.isRead === false,
            }"
            @click="selectAnnouncement(announcement)"
          >
            <span class="announcement-item__date">{{
              formatLocalizedDate(announcement.createdAt, 'DD MMM')
            }}</span>
            <span class="announcement-item__content"
              ><strong>{{ announcement.title }}</strong
              ><small
                >{{ announcement.creatorName ?? 'System' }} ·
                {{
                  announcement.isForAll ? 'wszyscy' : `${announcement.targetUsers.length} odbiorców`
                }}</small
              ></span
            >
            <Tag v-if="announcement.isRead === false" value="Nowe" severity="danger" />
          </button>
        </div>
      </div>

      <article v-if="selectedAnnouncement" class="announcement-reader">
        <header class="announcement-reader__header">
          <div>
            <span
              >{{ formatLocalizedDate(selectedAnnouncement.createdAt, 'DD MMMM YYYY, HH:mm') }} ·
              {{ selectedAnnouncement.creatorName ?? 'System' }}</span
            >
            <h2>{{ selectedAnnouncement.title }}</h2>
          </div>
          <div class="announcement-reader__actions">
            <Button
              type="button"
              text
              aria-label="Edytuj"
              title="Edytuj"
              @click="openEditDialog(selectedAnnouncement)"
              ><Pencil :size="17" /></Button
            ><Button
              type="button"
              text
              severity="danger"
              aria-label="Usuń"
              title="Usuń"
              :loading="isDeleting"
              @click="confirmDeleteAnnouncement(selectedAnnouncement)"
              ><Trash2 :size="17"
            /></Button>
          </div>
        </header>
        <div
          class="announcement-reader__body"
          v-html="sanitizeAnnouncementContent(selectedAnnouncement.content)"
        />
        <footer class="announcement-reader__footer">
          <span
            ><UsersRound :size="16" />
            {{
              selectedAnnouncement.isForAll
                ? 'Wszyscy użytkownicy'
                : `${selectedAnnouncement.targetUsers.length} wybranych odbiorców`
            }}</span
          ><span><Clock3 :size="16" /> {{ engagement }} interakcji</span>
        </footer>
      </article>
      <div v-else class="announcement-reader announcement-reader--empty">
        <div class="announcement-reader__empty-icon"><FileText :size="28" /></div>
        <div class="announcement-reader__empty-content">
          <h2>Brak wybranego komunikatu</h2>
          <p>Wybierz komunikat z listy, aby zobaczyć jego szczegóły i statystyki odczytów.</p>
        </div>
      </div>

      <aside class="announcement-insights">
        <div class="announcement-insights__heading">
          <div>
            <span>Odczyty</span>
            <h2>Zasięg publikacji</h2>
          </div>
          <CheckCircle2 :size="19" />
        </div>
        <div v-if="isLoadingStats" class="announcement-insights__loading">
          <ProgressSpinner :stroke-width="4" />
        </div>
        <template v-else>
          <div class="announcement-progress">
            <div>
              <strong>{{ animatedReadPercent }}%</strong
              ><span>{{ animatedReadCount }} / {{ animatedTotalCount }} osób</span>
            </div>
            <AnimatedProgressBar
              :value="readStats.percent"
              color="#29d3bc"
              background-color="color-mix(in srgb, var(--color-white) 18%, transparent)"
              height="7px"
              aria-label="Odsetek odczytanych komunikatów"
            />
          </div>
          <section class="announcement-history">
            <div class="announcement-history__heading"><strong>Tempo odczytów</strong></div>
            <div v-if="hasReadHistory" ref="chartElement" class="announcement-history__chart" />
            <p v-else>Brak odczytów do pokazania.</p>
          </section>
          <section class="announcement-audience">
            <div>
              <strong>Status odbiorców</strong>
              <Button
                type="button"
                label="Pełna lista"
                size="small"
                text
                @click="recipientDialogVisible = true"
              />
            </div>
            <ul>
              <li v-for="item in stats.slice(0, 5)" :key="item.username">
                <AppImage
                  class="announcement-audience__avatar"
                  alt="Zdjęcie profilowe odbiorcy"
                  :fallback-text="getInitial(item.username)"
                  fit="cover"
                /><span>{{ item.username }}</span
                ><small>{{ item.isRead ? 'Przeczytał' : 'Oczekuje' }}</small
                ><i :class="{ 'is-read': item.isRead }" />
              </li>
            </ul>
          </section>
        </template>
      </aside>
    </section>

    <Dialog
      v-model:visible="formVisible"
      modal
      :draggable="false"
      :header="formTitle"
      class="announcements-form-dialog"
      @hide="resetForm"
    >
      <form class="announcements-form" @submit.prevent="saveAnnouncement">
        <Message v-if="formError" severity="error">{{ formError }}</Message
        ><label
          ><span>Tytuł</span
          ><InputText v-model="form.title" placeholder="Krótki tytuł komunikatu" fluid /></label
        ><label><span>Treść</span><AnnouncementEditor v-model="form.content" :height="220" /></label
        ><label
          ><span>Odbiorcy</span
          ><MultiSelect
            v-model="form.targetUserIds"
            :options="targets"
            option-label="username"
            option-value="id"
            display="chip"
            filter
            fluid
            placeholder="Wszyscy"
          /><small>{{ targetSummary }}</small></label
        >
        <div>
          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="formVisible = false"
          /><Button type="submit" label="Zapisz ogłoszenie" :loading="isSaving" />
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="recipientDialogVisible"
      modal
      :draggable="false"
      header="Status odbiorców"
      class="announcement-recipients-dialog"
    >
      <section class="announcement-recipients-dialog__content">
        <div class="announcement-recipients-dialog__summary">
          <strong>{{ readStats.read }} przeczytało</strong>
          <span>{{ readStats.total - readStats.read }} oczekuje na odczyt</span>
        </div>
        <div class="announcement-recipients-dialog__table">
          <div v-for="item in stats" :key="item.username">
            <AppImage
              class="announcement-recipients-dialog__avatar"
              alt="Zdjęcie profilowe odbiorcy"
              :fallback-text="getInitial(item.username)"
              fit="cover"
            />
            <strong>{{ item.username }}</strong>
            <Tag
              :value="item.isRead ? 'Przeczytał' : 'Oczekuje'"
              :severity="item.isRead ? 'success' : 'warn'"
            />
            <span>{{
              item.readAt ? formatLocalizedDate(item.readAt, 'DD MMM YYYY, HH:mm') : '-'
            }}</span>
          </div>
        </div>
      </section>
    </Dialog>
  </main>
</template>

<style scoped>
.announcements-admin {
  min-height: 100vh;
  padding: 28px;
  background: var(--app-bg);
  display: grid;
  align-content: start;
  gap: 20px;
}
.announcements-admin__header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 16px;
}
.announcements-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.announcements-admin__header h1 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}
.announcements-admin__header span {
  display: block;
  margin-top: 7px;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}
.announcements-admin__overview {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.announcement-overview-card {
  min-height: 112px;
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 11px;
  align-content: center;
  padding: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.announcement-overview-card--accent {
  background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600));
  border: 0;
  color: var(--color-white);
}
.announcement-overview-card__icon {
  grid-row: span 3;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}
.announcement-overview-card__icon.is-danger {
  background: var(--app-danger-bg);
  color: var(--app-danger);
}
.announcement-overview-card--accent .announcement-overview-card__icon {
  background: color-mix(in srgb, var(--color-white) 16%, transparent);
  color: var(--color-white);
}
.announcement-overview-card small,
.announcement-overview-card em {
  color: var(--app-text-muted);
  font-size: 0.76rem;
  font-style: normal;
}
.announcement-overview-card--accent small,
.announcement-overview-card--accent em {
  color: color-mix(in srgb, var(--color-white) 68%, transparent);
}
.announcement-overview-card strong {
  color: var(--app-text-heading);
  font-size: 1.35rem;
}
.announcement-overview-card--accent strong {
  color: var(--color-white);
}
.announcements-workspace {
  min-height: 590px;
  display: grid;
  grid-template-columns: minmax(250px, 0.72fr) minmax(360px, 1.3fr) minmax(245px, 0.72fr);
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  align-items: stretch;
  overflow: hidden;
}
.announcements-stream {
  border-right: 1px solid var(--app-border);
}
.announcements-stream__toolbar {
  display: grid;
  gap: 8px;
  padding: 12px;
  border-bottom: 1px solid var(--app-border);
}
.announcements-stream__toolbar :deep(.p-select) {
  width: 100%;
}
.announcements-search {
  position: relative;
}
.announcements-search svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 10px;
  transform: translateY(-50%);
  color: #8290a5;
}
.announcements-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 34px;
}
.announcements-list {
  max-height: 508px;
  overflow: auto;
}
.announcement-item {
  width: 100%;
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: start;
  padding: 14px;
  border: 0;
  border-bottom: 1px solid var(--app-border);
  background: var(--app-surface);
  text-align: left;
  cursor: pointer;
}
.announcement-item:hover,
.announcement-item.is-selected {
  background: var(--app-primary-bg);
}
.announcement-item.is-selected {
  box-shadow: inset 3px 0 0 var(--app-primary);
}
.announcement-item__date {
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 800;
}
.announcement-item__content {
  min-width: 0;
  display: grid;
  gap: 4px;
}
.announcement-item strong {
  overflow: hidden;
  color: var(--app-text-heading);
  font-size: 0.88rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.announcement-item small {
  overflow: hidden;
  color: #7b889d;
  font-size: 0.74rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.announcements-state {
  min-height: 400px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 700;
}
.announcement-reader {
  min-width: 0;
  display: grid;
  align-content: start;
  grid-template-rows: auto 1fr auto;
  padding: 28px;
}
.announcement-reader--empty {
  grid-template-rows: none;
  place-items: center;
  align-content: center;
  gap: 16px;
  padding: 32px;
  text-align: center;
}
.announcement-reader__empty-icon {
  display: flex;
  justify-content: center;
  color: #9aa6b8;
}
.announcement-reader__empty-content {
  display: grid;
  gap: 6px;
  max-width: 310px;
}
.announcement-reader__empty-content h2 {
  margin: 0;
  color: #263652;
  font-size: 1rem;
  letter-spacing: 0;
}
.announcement-reader__empty-content p {
  margin: 0;
  color: #7a889f;
  font-size: 0.84rem;
  font-weight: 600;
  line-height: 1.55;
}
.announcement-reader__header {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--app-border);
}
.announcement-reader__header span {
  color: var(--app-text-muted);
  font-size: 0.8rem;
  font-weight: 700;
}
.announcement-reader h2 {
  margin: 8px 0 0;
  color: var(--app-text-heading);
  font-size: 1.45rem;
  line-height: 1.22;
}
.announcement-reader__actions {
  display: flex;
}
.announcement-reader__body {
  padding: 26px 0;
  color: #3f4e66;
  font-size: 0.96rem;
  line-height: 1.75;
  word-break: break-word;
}
.announcement-reader__body :deep(p),
.announcement-reader__body :deep(ul),
.announcement-reader__body :deep(ol) {
  margin: 0 0 14px;
}
.announcement-reader__footer {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  padding-top: 16px;
  border-top: 1px solid var(--app-border);
  color: #69788f;
  font-size: 0.8rem;
  font-weight: 750;
}
.announcement-reader__footer span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.announcement-insights {
  position: relative;
  min-height: 0;
  padding: 18px;
  border-left: 1px solid var(--app-border);
  background: var(--app-bg);
}
.announcement-insights__heading {
  display: flex;
  justify-content: space-between;
  align-items: start;
}
.announcement-insights__heading span,
.announcement-history small {
  color: var(--app-text-muted);
  font-size: 0.75rem;
  font-weight: 750;
}
.announcement-insights h2 {
  margin: 4px 0 0;
  color: var(--app-text-heading);
  font-size: 1rem;
}
.announcement-insights__heading > svg {
  color: var(--app-primary);
}
.announcement-insights__loading {
  min-height: 300px;
  display: grid;
  place-items: center;
}
.announcement-progress {
  display: grid;
  gap: 12px;
  margin-top: 24px;
  padding: 16px;
  border-radius: var(--app-radius-md);
  background: var(--color-primary-900);
  color: var(--color-white);
}
.announcement-progress div:first-child {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 8px;
}
.announcement-progress strong {
  font-size: 1.6rem;
}
.announcement-progress span {
  color: color-mix(in srgb, var(--color-white) 70%, transparent);
  font-size: 0.78rem;
}
.announcement-history {
  margin-top: 16px;
  padding: 13px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.announcement-audience {
  margin-top: 16px;
  padding: 13px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}
.announcement-history__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.announcement-audience > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.announcement-history strong,
.announcement-audience strong {
  color: var(--app-text);
  font-size: 0.83rem;
}
.announcement-history p {
  margin: 24px 0 8px;
  color: var(--app-text-muted);
  font-size: 0.78rem;
  text-align: center;
}
.announcement-history__chart {
  height: 142px;
  margin-top: 10px;
}
.announcement-audience ul {
  display: grid;
  gap: 9px;
  margin: 13px 0 0;
  padding: 0;
  list-style: none;
}
.announcement-audience li {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  gap: 8px;
  align-items: center;
  color: #526179;
  font-size: 0.8rem;
  font-weight: 700;
}
.announcement-audience__avatar {
  width: 25px;
  height: 25px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.66rem;
}
.announcement-audience li > small {
  color: var(--app-text-muted);
  font-size: 0.68rem;
  font-weight: 700;
}
.announcement-audience li > i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f1b74c;
}
.announcement-audience li > i.is-read {
  background: #29ad7d;
}
.announcements-form {
  width: min(700px, 82vw);
  max-width: 100%;
  display: grid;
  gap: 16px;
}
.announcements-form label {
  min-width: 0;
  display: grid;
  gap: 7px;
}
.announcements-form label > span {
  color: #56657d;
  font-size: 0.8rem;
  font-weight: 800;
}
.announcements-form label > small {
  color: var(--app-text-muted);
  font-size: 0.76rem;
}
.announcements-form > div:last-child {
  display: flex;
  justify-content: end;
  gap: 9px;
}
.announcements-form-dialog :deep(.p-dialog-content) {
  overflow-x: hidden;
}
.announcements-form :deep(.announcement-editor) {
  max-width: 100%;
}
.announcement-recipients-dialog__content {
  width: min(620px, 82vw);
}
.announcement-recipients-dialog__summary {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  color: #6f7d93;
  font-size: 0.82rem;
}
.announcement-recipients-dialog__summary strong {
  color: var(--app-text-heading);
}
.announcement-recipients-dialog__table {
  max-height: min(520px, 58vh);
  overflow: auto;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
}
.announcement-recipients-dialog__table > div {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto minmax(125px, auto);
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid var(--app-border);
  color: var(--app-text-muted);
  font-size: 0.78rem;
}
.announcement-recipients-dialog__table > div:last-child {
  border-bottom: 0;
}
.announcement-recipients-dialog__table strong {
  overflow: hidden;
  color: var(--app-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.announcement-recipients-dialog__avatar {
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: 50%;
  background: var(--app-primary-bg);
  color: var(--app-primary);
  font-size: 0.7rem;
}
@media (max-width: 1180px) {
  .announcements-workspace {
    grid-template-columns: minmax(245px, 0.75fr) minmax(350px, 1.25fr);
  }
  .announcement-insights {
    grid-column: 1/-1;
    border-top: 1px solid var(--app-border);
    border-left: 0;
  }
  .announcement-insights__loading {
    min-height: 120px;
  }
  .announcement-history__chart {
    max-width: 520px;
  }
  .announcement-recipients-dialog__table > div {
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
  .announcement-recipients-dialog__table > div > span {
    display: none;
  }
}
@media (max-width: 760px) {
  .announcements-admin {
    padding: 18px;
  }
  .announcements-admin__header {
    align-items: stretch;
    flex-direction: column;
  }
  .announcements-admin__overview {
    grid-template-columns: 1fr;
  }
  .announcements-workspace {
    grid-template-columns: 1fr;
  }
  .announcements-stream,
  .announcement-insights {
    border: 0;
    border-bottom: 1px solid var(--app-border);
  }
  .announcements-list {
    max-height: 300px;
  }
  .announcement-reader {
    min-height: 390px;
    padding: 20px;
  }
  .announcement-insights {
    grid-column: auto;
  }
}
</style>
