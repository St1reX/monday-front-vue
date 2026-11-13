<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  CheckCheck,
  Clock3,
  MessageCircle,
  RefreshCw,
  Search,
  SendHorizontal,
  TicketCheck,
  Trash2,
  UserRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import Divider from 'primevue/divider'
import InputText from 'primevue/inputtext'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'

import { getDepartmentBadgeStyle } from '@/utils/styles/departmentColor'
import AppImage from '@/components/common/AppImage.vue'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import moment, { formatCompactDateTime as formatDate, formatLocalizedDate } from '@/utils/date/formatDate'
import { getInitial } from '@/utils/formatting/stringUtils'
import type { Ticket, TicketStatus } from '@/types/tickets/responses/tickets.response.types'
import { useAdminTickets } from './composables/useAdminTickets'

const {
  awaitingReplyCount,
  changeStatus,
  closeDetails,
  confirmDelete,
  departmentFilter,
  departments,
  isLoading,
  isSaving,
  loadTickets,
  openTicketsCount,
  searchQuery,
  selectedTicket,
  selectTicket,
  sendMessage,
  statuses,
  tickets,
  ticketsByStatus,
} = useAdminTickets()

const replyText = ref('')
const departmentOptions = computed(() =>
  departments.value.map((department) => ({ label: department, value: department })),
)
const terminalTicketsCount = computed(
  () => tickets.value.filter((ticket) => ticket.status.isTerminal).length,
)
const displayedTicketsCount = useAnimatedNumber(computed(() => tickets.value.length))
const displayedAwaitingReplyCount = useAnimatedNumber(awaitingReplyCount)
const displayedOpenTicketsCount = useAnimatedNumber(openTicketsCount)
const displayedTerminalTicketsCount = useAnimatedNumber(terminalTicketsCount)

function formatRelativeDate(value: string): string {
  const minutes = moment().diff(moment(value), 'minutes')
  if (minutes < 1) return 'przed chwilą'
  if (minutes < 60) return `${minutes} min temu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} godz. temu`
  return formatLocalizedDate(value, 'D MMM')
}

function statusStyle(status: TicketStatus): Record<string, string> {
  return status.color ? { '--ticket-status-color': status.color } : {}
}

function departmentBadgeStyle(ticket: Ticket): Record<string, string> {
  return getDepartmentBadgeStyle(ticket.department?.color)
}

function openTicket(ticket: Ticket): void {
  replyText.value = ''
  selectTicket(ticket)
}

async function submitReply(): Promise<void> {
  if (!replyText.value.trim()) return
  await sendMessage(replyText.value)
  replyText.value = ''
}

onMounted(() => {
  void loadTickets()
})
</script>

<template>
  <main class="tickets-admin">
    <AdminSectionHeader
      eyebrow="Komunikacja"
      title="Zgłoszenia"
      description="Obsługuj zgłoszenia klientów i zespołu w jednym miejscu."
    >
      <template #actions><Button
        type="button"
        label="Odśwież"
        severity="secondary"
        outlined
        :loading="isLoading"
        @click="loadTickets"
      >
        <template #icon><RefreshCw :size="16" /></template>
      </Button></template>

      <template #metrics><section class="tickets-metrics" aria-label="Podsumowanie zgłoszeń">
      <AdminMetricCard :index="0">
        <TicketCheck :size="19" /><span>Wszystkie</span><strong>{{ displayedTicketsCount }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="1">
        <MessageCircle :size="19" /><span>Czekają na odpowiedź</span
        ><strong>{{ displayedAwaitingReplyCount }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="2">
        <Clock3 :size="19" /><span>Otwarte</span><strong>{{ displayedOpenTicketsCount }}</strong>
      </AdminMetricCard>
      <AdminMetricCard class="tickets-metrics__accent" :index="3">
        <CheckCheck :size="19" /><span>Zakończone</span
        ><strong>{{ displayedTerminalTicketsCount }}</strong>
      </AdminMetricCard>
    </section></template>
    </AdminSectionHeader>

    <section class="tickets-workspace">
      <div class="tickets-workspace__toolbar">
        <div>
          <h2>Tablica zgłoszeń</h2>
          <span>Przypisuj i obsługuj zgłoszenia według statusu.</span>
        </div>
        <div class="tickets-filters">
          <span class="tickets-search">
            <Search :size="17" />
            <InputText v-model="searchQuery" placeholder="Szukaj zgłoszenia..." />
          </span>
          <Select
            v-model="departmentFilter"
            :options="departmentOptions"
            option-label="label"
            option-value="value"
            placeholder="Wszystkie działy"
            show-clear
          />
        </div>
      </div>

      <div v-if="isLoading && !tickets.length" class="tickets-loading">Ładowanie zgłoszeń...</div>
      <div v-else-if="!statuses.length" class="tickets-empty">
        Brak skonfigurowanych statusów zgłoszeń.
      </div>
      <div v-else class="tickets-board">
        <section v-for="column in ticketsByStatus" :key="column.status.code" class="ticket-column">
          <header class="ticket-column__header" :style="statusStyle(column.status)">
            <span class="ticket-column__status-dot" />
            <h3>{{ column.status.label }}</h3>
            <strong>{{ column.tickets.length }}</strong>
          </header>
          <div class="ticket-column__cards">
            <button
              v-for="ticket in column.tickets"
              :key="ticket.id"
              type="button"
              class="ticket-card"
              @click="openTicket(ticket)"
            >
              <div class="ticket-card__topline">
                <Tag
                  :value="ticket.department?.name || 'Inne'"
                  :style="departmentBadgeStyle(ticket)"
                  rounded
                />
                <span v-if="ticket.messages.length <= 1" class="ticket-card__unanswered"
                  >Bez odpowiedzi</span
                >
              </div>
              <strong>{{ ticket.title }}</strong>
              <p>{{ ticket.messages.at(-1)?.text || 'Brak wiadomości' }}</p>
              <footer>
                <span><UserRound :size="14" />{{ ticket.createdBy }}</span>
                <span><MessageCircle :size="14" />{{ ticket.messages.length }}</span>
              </footer>
              <time :datetime="ticket.updatedAt">{{ formatRelativeDate(ticket.updatedAt) }}</time>
            </button>
            <p v-if="!column.tickets.length" class="ticket-column__empty">Brak zgłoszeń</p>
          </div>
        </section>
      </div>
    </section>

    <Dialog
      :visible="Boolean(selectedTicket)"
      modal
      :draggable="false"
      :style="{ width: 'min(760px, calc(100vw - 2rem))' }"
      class="ticket-details"
      @update:visible="!$event && closeDetails()"
    >
      <template #header>
        <div v-if="selectedTicket" class="ticket-details__header">
          <h2>{{ selectedTicket.title }}</h2>
          <div class="ticket-details__badges">
            <Tag
              :value="selectedTicket.department?.name || 'Inne'"
              :style="departmentBadgeStyle(selectedTicket)"
              rounded
            />
            <span>·</span>
            <Tag
              :value="selectedTicket.status.label"
              :style="statusStyle(selectedTicket.status)"
              class="ticket-status-tag"
              rounded
            />
          </div>
        </div>
      </template>

      <div v-if="selectedTicket" class="ticket-details__content">
        <section class="ticket-overview" aria-label="Informacje o zgłoszeniu">
          <div class="ticket-overview__author">
            <AppImage
              class="ticket-overview__avatar"
              alt="Zdjęcie profilowe zgłaszającego"
              :fallback-text="getInitial(selectedTicket.createdBy)"
              fit="cover"
            />
            <div>
              <span>Zgłoszone przez</span>
              <strong>{{ selectedTicket.createdBy || 'Nieznany użytkownik' }}</strong>
            </div>
          </div>
          <label class="ticket-status-control">
            <span>Status zgłoszenia</span>
            <Select
              :model-value="selectedTicket.status.code"
              :options="statuses"
              option-label="label"
              option-value="code"
              :disabled="isSaving"
              @update:model-value="changeStatus(selectedTicket!, $event)"
            />
          </label>
        </section>

        <section class="ticket-conversation" aria-label="Rozmowa w zgłoszeniu">
          <article
            v-for="message in selectedTicket.messages"
            :key="message.id"
            class="ticket-message"
            :class="{ 'ticket-message--admin': message.isAdmin }"
          >
            <AppImage
              class="ticket-message__avatar"
              alt="Zdjęcie profilowe autora wiadomości"
              :fallback-text="getInitial(message.sender)"
              fit="cover"
            />
            <div>
              <header>
                <strong>{{
                  message.isAdmin ? 'Administrator' : message.sender || 'Użytkownik'
                }}</strong
                ><time>{{ formatDate(message.createdAt) }}</time>
              </header>
              <p>{{ message.text }}</p>
            </div>
          </article>
        </section>

        <form class="ticket-reply" @submit.prevent="submitReply">
          <Textarea
            v-model="replyText"
            rows="3"
            auto-resize
            placeholder="Napisz odpowiedź..."
            :disabled="isSaving"
          />
          <div class="ticket-reply__footer">
            <span>Odpowiedź wyśle się jako administrator.</span>
            <Button type="submit" label="Wyślij" :disabled="!replyText.trim()" :loading="isSaving">
              <template #icon><SendHorizontal :size="16" /></template>
            </Button>
          </div>
        </form>
        <Divider class="ticket-details__divider" />
      </div>

      <template #footer>
        <div class="ticket-details__footer-actions">
          <time v-if="selectedTicket" :datetime="selectedTicket.createdAt">
            Utworzono: {{ formatDate(selectedTicket.createdAt) }}
          </time>
          <Button
            v-if="selectedTicket"
            type="button"
            label="Usuń zgłoszenie"
            severity="danger"
            outlined
            @click="confirmDelete(selectedTicket)"
          >
            <template #icon><Trash2 :size="16" /></template>
          </Button>
        </div>
      </template>
    </Dialog>
  </main>
</template>

<style scoped>
.tickets-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
  color: var(--app-text-heading);
}
.tickets-admin__header,
.tickets-workspace__toolbar,
.tickets-filters,
.ticket-column__header,
.ticket-card__topline,
.ticket-card footer,
.ticket-message header {
  display: flex;
  align-items: center;
}
.tickets-admin__header {
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.tickets-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.tickets-admin__header span,
.tickets-workspace__toolbar span {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}
.tickets-admin h1 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}
.tickets-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.tickets-metrics article {
  min-height: 92px;
  padding: 18px;
  display: grid;
  grid-template-columns: 24px 1fr;
  grid-template-rows: 1fr 1fr;
  align-items: center;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  background: var(--app-surface);
}
.tickets-metrics svg {
  color: var(--app-text-muted);
}
.tickets-metrics span {
  color: var(--app-text-muted);
  font-size: 0.84rem;
}
.tickets-metrics strong {
  grid-column: 2;
  font-size: 1.5rem;
}
.tickets-metrics__accent {
  border-color: var(--color-primary-100) !important;
  background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important;
}
.tickets-metrics__accent svg,
.tickets-metrics__accent strong,
.tickets-metrics__accent span {
  color: var(--color-white);
}
.tickets-metrics__accent span {
  color: color-mix(in srgb, var(--color-white) 74%, transparent);
}
.tickets-workspace {
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-lg);
  overflow: hidden;
  background: var(--app-surface);
}
.tickets-workspace__toolbar {
  justify-content: space-between;
  gap: 20px;
  padding: 20px;
  border-bottom: 1px solid var(--app-border);
}
.tickets-workspace h2 {
  margin: 0 0 4px;
  font-size: 1rem;
}
.tickets-filters {
  gap: 10px;
}
.tickets-search {
  position: relative;
  width: 230px;
}
.tickets-search > svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: #8a96a8;
  pointer-events: none;
}
.tickets-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}
.tickets-filters :deep(.p-select) {
  min-width: 175px;
}
.tickets-board {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(260px, 1fr);
  gap: 16px;
  padding: 18px;
  overflow-x: auto;
  background: var(--app-bg);
  min-height: 520px;
}
.ticket-column {
  min-width: 0;
}
.ticket-column__header {
  gap: 8px;
  padding: 0 3px 13px;
}
.ticket-column__header h3 {
  margin: 0;
  font-size: 0.9rem;
}
.ticket-column__header strong {
  display: grid;
  place-items: center;
  min-width: 22px;
  height: 22px;
  border-radius: 99px;
  color: #657187;
  background: var(--app-border);
  font-size: 0.73rem;
}
.ticket-column__status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--ticket-status-color, #8a96a8);
}
.ticket-column__cards {
  display: grid;
  gap: 11px;
}
.ticket-card {
  position: relative;
  width: 100%;
  padding: 15px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.15s,
    box-shadow 0.15s,
    transform 0.15s;
}
.ticket-card:hover {
  transform: translateY(-2px);
  border-color: #cbd3df;
  box-shadow: 0 8px 18px rgba(25, 40, 69, 0.08);
}
.ticket-card__topline {
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.ticket-card :deep(.p-tag) {
  font-size: 0.68rem;
  font-weight: 600;
}
.ticket-card__unanswered {
  padding: 3px 6px;
  border-radius: 4px;
  background: var(--app-danger);
  color: var(--app-on-danger);
  font-size: 0.65rem;
  font-weight: 700;
}
.ticket-card > strong {
  display: block;
  font-size: 0.88rem;
  line-height: 1.35;
}
.ticket-card > p {
  display: -webkit-box;
  margin: 8px 0 13px;
  overflow: hidden;
  color: #78859a;
  font-size: 0.77rem;
  line-height: 1.45;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.ticket-card footer {
  justify-content: space-between;
  color: #78859a;
  font-size: 0.72rem;
}
.ticket-card footer span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.ticket-card footer span:first-child {
  max-width: 130px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ticket-card time {
  display: block;
  margin-top: 13px;
  color: #9aa5b5;
  font-size: 0.7rem;
}
.ticket-column__empty,
.tickets-loading,
.tickets-empty {
  margin: 0;
  padding: 24px;
  color: #8a96a8;
  text-align: center;
  font-size: 0.85rem;
}
.ticket-column__empty {
  border: 1px dashed #d9e0e9;
  border-radius: var(--app-radius-md);
}
.ticket-details__header {
  display: grid;
  gap: 8px;
  padding-right: 28px;
}
.ticket-details__header h2 {
  margin: 0;
  font-size: 1.18rem;
  line-height: 1.35;
}
.ticket-details__badges {
  display: flex;
  align-items: center;
  gap: 7px;
}
.ticket-details__badges > span {
  color: #9aa5b5;
}
.ticket-details__badges :deep(.p-tag) {
  font-size: 0.68rem;
}
.ticket-status-tag {
  color: var(--ticket-status-color, #526070);
  background: color-mix(in srgb, var(--ticket-status-color, #526070) 12%, var(--app-surface));
}
.ticket-details__content {
  display: grid;
  gap: 18px;
}
.ticket-overview {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 14px 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
}
.ticket-overview__author,
.ticket-details__footer-actions {
  display: flex;
  align-items: center;
}
.ticket-overview__author {
  gap: 9px;
  min-width: 0;
}
.ticket-overview__avatar {
  width: 31px;
  height: 31px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 50%;
  color: #5666d9;
  background: var(--app-primary-bg);
  font-size: 0.74rem;
}
.ticket-overview__author div {
  display: grid;
  gap: 2px;
}
.ticket-overview__author span,
.ticket-status-control > span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
}
.ticket-overview__author strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.83rem;
}
.ticket-status-control {
  display: grid;
  gap: 5px;
}
.ticket-status-control :deep(.p-select) {
  min-width: 175px;
}
.ticket-conversation {
  display: grid;
  max-height: 400px;
  gap: 14px;
  overflow-y: auto;
  padding: 4px;
}
.ticket-message {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  max-width: 88%;
}
.ticket-message--admin {
  flex-direction: row-reverse;
  justify-self: end;
}
.ticket-message__avatar {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  overflow: hidden;
  border-radius: 50%;
  color: #5666d9;
  background: var(--app-primary-bg);
  font-size: 0.73rem;
}
.ticket-message > div {
  padding: 10px 12px;
  border-radius: var(--app-radius-md);
  background: var(--app-surface-muted);
}
.ticket-message--admin > div {
  color: var(--color-white);
  background: #5666d9;
}
.ticket-message header {
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 5px;
  font-size: 0.72rem;
}
.ticket-message time {
  opacity: 0.7;
  white-space: nowrap;
}
.ticket-message p {
  margin: 0;
  white-space: pre-wrap;
  font-size: 0.84rem;
  line-height: 1.45;
}
.ticket-reply {
  display: grid;
  gap: 10px;
}
.ticket-reply__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.ticket-reply__footer > span {
  color: #8a96a8;
  font-size: 0.74rem;
}
.ticket-reply__footer :deep(.p-button) {
  min-width: 96px;
}
.ticket-reply :deep(.p-textarea) {
  width: 100%;
  resize: none;
}
.ticket-details__footer-actions {
  justify-content: space-between;
  width: 100%;
}
.ticket-details__footer-actions time {
  color: var(--app-text-muted);
  font-size: 0.76rem;
}
@media (max-width: 900px) {
  .tickets-admin {
    padding: 22px;
  }
  .tickets-metrics {
    grid-template-columns: repeat(2, 1fr);
  }
  .tickets-workspace__toolbar {
    align-items: stretch;
    flex-direction: column;
  }
  .tickets-filters {
    flex-wrap: wrap;
  }
  .tickets-search {
    flex: 1;
  }
  .tickets-search :deep(.p-inputtext) {
    width: 100%;
  }
  .tickets-filters :deep(.p-select) {
    flex: 1;
  }
}
@media (max-width: 560px) {
  .tickets-admin {
    padding: 16px;
  }
  .tickets-admin__header {
    align-items: flex-start;
  }
  .tickets-metrics {
    gap: 8px;
  }
  .tickets-metrics article {
    min-height: 75px;
    padding: 12px;
  }
  .tickets-board {
    grid-auto-columns: minmax(245px, 82vw);
    padding: 12px;
  }
  .ticket-overview {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
  }
  .ticket-status-control :deep(.p-select) {
    width: 100%;
  }
  .ticket-details__footer-actions {
    gap: 8px;
  }
  .ticket-details__footer-actions :deep(.p-button) {
    flex: 1;
  }
  .ticket-message {
    max-width: 96%;
  }
  .ticket-details__header {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }
}
</style>
