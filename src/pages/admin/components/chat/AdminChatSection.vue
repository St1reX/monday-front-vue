<script setup lang="ts">
import { computed } from 'vue'
import {
  BarChart3,
  CalendarDays,
  Clock3,
  MessageSquareText,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  UsersRound,
} from '@lucide/vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Column from 'primevue/column'
import DataTable from 'primevue/datatable'
import Dialog from 'primevue/dialog'
import InputText from 'primevue/inputtext'
import MultiSelect from 'primevue/multiselect'

import { useAnimatedNumber } from '@/composables/useAnimatedNumber'
import { resolveBackendAssetUrl } from '@/utils/resolveBackendAssetUrl'
import { useAdminChat } from './composables/useAdminChat'
import { useAdminChatCharts } from './composables/useAdminChatCharts'
import type { ChatUser } from '@/types/chat/responses/chat.response.types'

const chat = useAdminChat()
const chartMessages = computed(() => chat.messages.value)
const { activityChart, departmentsChart } = useAdminChatCharts({
  messages: chartMessages,
  userDepartments: chat.userDepartments,
})

const animatedMessagesToday = useAnimatedNumber(chat.messagesToday)
const animatedGroups = useAnimatedNumber(computed(() => chat.groups.value.length))
const animatedActiveUsers = useAnimatedNumber(chat.activeUsersToday)
const animatedAverageMembers = useAnimatedNumber(chat.averageMembers)

function formatGroupDate(value: string): string {
  return new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value))
}

function memberAcronym(username: string): string {
  return username
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase()
}

function memberAvatarUrl(avatar: string | null): string | undefined {
  return avatar ? resolveBackendAssetUrl(avatar) : undefined
}

function memberNames(members: ChatUser[]): string {
  return members.map((member) => member.username).join(', ')
}
</script>

<template>
  <main class="admin-chat">
    <header class="admin-chat__header">
      <div>
        <p>Komunikacja</p>
        <h1>Centrum rozmów</h1>
        <span>Twórz grupy, zarządzaj ich składem i obserwuj aktywność zespołu.</span>
      </div>
      <div class="admin-chat__header-actions">
        <Button severity="secondary" outlined :loading="chat.isLoading.value" @click="chat.loadData">
          <RefreshCw :size="16" /><span>Odśwież</span>
        </Button>
        <Button @click="chat.openCreateDialog"><Plus :size="17" /><span>Nowa grupa</span></Button>
      </div>
    </header>

    <div v-if="chat.loadFailed.value" class="admin-chat__error">
      Nie udało się pobrać danych czatu. Spróbuj odświeżyć widok.
    </div>

    <section class="admin-chat__metrics" :aria-busy="chat.isLoading.value">
      <article class="admin-chat__metric admin-chat__metric--accent">
        <span><MessageSquareText :size="20" /></span><div><small>Wiadomości dzisiaj</small><strong>{{ animatedMessagesToday }}</strong></div>
      </article>
      <article class="admin-chat__metric">
        <span><UsersRound :size="20" /></span><div><small>Aktywni dzisiaj</small><strong>{{ animatedActiveUsers }}</strong></div>
      </article>
      <article class="admin-chat__metric">
        <span><MessageSquareText :size="20" /></span><div><small>Grupy rozmów</small><strong>{{ animatedGroups }}</strong></div>
      </article>
      <article class="admin-chat__metric">
        <span><UsersRound :size="20" /></span><div><small>Śr. osób w grupie</small><strong>{{ animatedAverageMembers }}</strong></div>
      </article>
    </section>

    <section class="admin-chat__charts">
      <article class="admin-chat__card admin-chat__card--activity">
        <div class="admin-chat__card-heading"><div><span><BarChart3 :size="15" /> Aktywność</span><h2>Wiadomości w ostatnich 7 dniach</h2></div><CalendarDays :size="19" /></div>
        <div ref="activityChart" class="admin-chat__chart" />
      </article>
      <article class="admin-chat__card">
        <div class="admin-chat__card-heading"><div><span><UsersRound :size="15" /> Działy</span><h2>Rozkład aktywności</h2></div></div>
        <div ref="departmentsChart" class="admin-chat__chart" />
      </article>
      <article class="admin-chat__card admin-chat__card--last-message">
        <div class="admin-chat__card-heading"><div><span><Clock3 :size="15" /> Ostatnia aktywność</span><h2>Ostatnia wiadomość</h2></div></div>
        <div class="admin-chat__last-message-content">
          <strong>{{ chat.lastMessageAt.value }}</strong>
          <small>Na podstawie historii dostępnych grup</small>
        </div>
      </article>
    </section>

    <section class="admin-chat__groups-panel">
      <div class="admin-chat__groups-heading"><div><p>Konfiguracja</p><h2>Grupy czatu</h2></div><span>{{ chat.groups.value.length }} {{ chat.groups.value.length === 1 ? 'grupa' : 'grup' }}</span></div>
      <DataTable :value="chat.groups.value" :loading="chat.isLoading.value" class="admin-chat__table" data-key="id" responsive-layout="scroll">
        <Column field="name" header="Grupa" :style="{ minWidth: '220px' }"><template #body="{ data }"><div class="admin-chat__group-name"><span><MessageSquareText :size="17" /></span><div><strong>{{ data.name }}</strong><small>Utworzono {{ formatGroupDate(data.createdAt) }}</small></div></div></template></Column>
        <Column header="Członkowie" :style="{ minWidth: '270px' }"><template #body="{ data }"><div class="admin-chat__members"><div class="admin-chat__avatars"><Avatar v-for="member in data.members.slice(0, 4)" :key="member.id" :image="memberAvatarUrl(member.avatar)" :label="memberAvatarUrl(member.avatar) ? undefined : memberAcronym(member.username)" shape="circle" :title="member.username" /> <span v-if="data.members.length > 4">+{{ data.members.length - 4 }}</span></div><small>{{ memberNames(data.members) }}</small></div></template></Column>
        <Column header="Założyciel" :style="{ minWidth: '145px' }"><template #body="{ data }"><span class="admin-chat__creator">{{ data.createdByName || '—' }}</span></template></Column>
        <Column header="Akcje" :style="{ width: '160px' }"><template #body="{ data }"><div class="admin-chat__actions"><Button severity="secondary" text rounded aria-label="Edytuj grupę" title="Edytuj grupę" @click="chat.openEditDialog(data)"><Pencil :size="16" /></Button><Button severity="secondary" text rounded aria-label="Wyczyść historię" title="Wyczyść historię" @click="chat.confirmClearHistory(data)"><Trash2 :size="16" /></Button><Button severity="danger" text rounded aria-label="Usuń grupę" title="Usuń grupę" @click="chat.confirmDeleteGroup(data)"><Trash2 :size="16" /></Button></div></template></Column>
        <template #empty><div class="admin-chat__empty"><MessageSquareText :size="28" /><strong>Brak grup czatu</strong><span>Utwórz pierwszą grupę, aby rozpocząć komunikację.</span><Button label="Nowa grupa" @click="chat.openCreateDialog" /></div></template>
      </DataTable>
    </section>

    <Dialog v-model:visible="chat.groupDialogVisible.value" modal :draggable="false" :header="chat.editedGroup.value ? 'Edytuj grupę' : 'Nowa grupa'" :style="{ width: 'min(620px, calc(100vw - 32px))' }">
      <form class="admin-chat__form" @submit.prevent="chat.saveGroup">
        <label><span>Nazwa grupy</span><InputText v-model="chat.groupForm.value.name" placeholder="np. Produkcja — zmiana poranna" fluid autofocus /></label>
        <label><span>Członkowie</span><MultiSelect v-model="chat.groupForm.value.memberIds" :options="chat.sortedUsers.value" option-label="username" option-value="id" display="chip" filter placeholder="Wybierz co najmniej 3 osoby" fluid><template #option="{ option }"><div class="admin-chat__member-option"><strong>{{ option.username }}</strong><small>{{ option.department || 'Bez działu' }}</small></div></template></MultiSelect></label>
        <p class="admin-chat__form-hint">Grupa musi mieć co najmniej trzy osoby.</p>
        <div class="admin-chat__form-actions"><Button type="button" label="Anuluj" severity="secondary" outlined @click="chat.groupDialogVisible.value = false" /><Button type="submit" label="Zapisz grupę" :disabled="!chat.isGroupFormValid.value" :loading="chat.isSaving.value" /></div>
      </form>
    </Dialog>
  </main>
</template>

<style scoped>
.admin-chat { min-height: 100vh; display: grid; align-content: start; gap: 20px; padding: 28px; background: #f6f8fb; }
.admin-chat__header, .admin-chat__header-actions, .admin-chat__groups-heading, .admin-chat__card-heading, .admin-chat__actions, .admin-chat__form-actions { display: flex; align-items: center; gap: 10px; }
.admin-chat__header, .admin-chat__groups-heading, .admin-chat__card-heading { justify-content: space-between; }
.admin-chat__header { align-items: flex-end; }.admin-chat__header p { margin: 0 0 5px; color: var(--app-primary); font-size: .75rem; font-weight: 750; letter-spacing: .04em; text-transform: uppercase; }.admin-chat__groups-heading p { margin: 0 0 4px; color: #6c7a91; font-size: .78rem; font-weight: 800; }
.admin-chat h1, .admin-chat h2 { margin: 0; color: #17243a; }.admin-chat h1 { color: #13213a; font-size: 1.7rem; letter-spacing: -.035em; }.admin-chat h2 { font-size: 1.06rem; }
.admin-chat__header > div > span { display: block; margin-top: 7px; color: #68778f; font-size: .9rem; }.admin-chat__error { padding: 12px 14px; border: 1px solid #f1c9c9; border-radius: 9px; background: #fff5f5; color: #ad3333; font-size: .84rem; }
.admin-chat__metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }.admin-chat__metric { min-height: 94px; display: grid; grid-template-columns: auto 1fr; align-content: center; gap: 11px; padding: 15px; border: 1px solid #e4e9f2; border-radius: 10px; background: #fff; }.admin-chat__metric > span { width: 39px; height: 39px; display: grid; place-items: center; border-radius: 9px; background: #eef2ff; color: var(--app-primary); }.admin-chat__metric small, .admin-chat__metric strong { display: block; }.admin-chat__metric small { color: #68778f; font-size: .76rem; font-weight: 750; }.admin-chat__metric strong { margin-top: 3px; color: #1c2941; font-size: 1.45rem; }.admin-chat__metric--accent { border: 0; background: linear-gradient(135deg, #172b85, #4356bd); }.admin-chat__metric--accent > span { background: rgba(255,255,255,.16); color: #fff; }.admin-chat__metric--accent small { color: rgba(255,255,255,.72); }.admin-chat__metric--accent strong { color: #fff; }
.admin-chat__charts { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(260px, .85fr) minmax(210px, .48fr); gap: 16px; }.admin-chat__card, .admin-chat__groups-panel { min-width: 0; border: 1px solid #e4e9f2; border-radius: 10px; background: #fff; }.admin-chat__card { min-height: 238px; padding: 17px; }.admin-chat__card-heading > div { display: grid; gap: 4px; }.admin-chat__card-heading > div > span { display: flex; align-items: center; gap: 5px; color: var(--app-primary); font-size: .74rem; font-weight: 800; }.admin-chat__card-heading > svg { color: #98a5ba; }.admin-chat__chart { height: 180px; margin-top: 8px; }.admin-chat__card--last-message { display: grid; grid-template-rows: auto 1fr; gap: 16px; }.admin-chat__last-message-content { display: grid; align-content: center; gap: 7px; }.admin-chat__last-message-content strong { color: #1c2941; font-size: 1.05rem; }.admin-chat__last-message-content small { color: #8a96a8; font-size: .72rem; line-height: 1.4; }
.admin-chat__groups-panel { overflow: hidden; }.admin-chat__groups-heading { padding: 16px; border-bottom: 1px solid #e8ecf3; }.admin-chat__groups-heading > span { padding: 5px 9px; border-radius: 999px; background: #eef2ff; color: var(--app-primary); font-size: .72rem; font-weight: 800; }.admin-chat__table { font-size: .84rem; }.admin-chat__group-name { display: flex; align-items: center; gap: 10px; }.admin-chat__group-name > span { width: 34px; height: 34px; display: grid; place-items: center; border-radius: 8px; background: #eef2ff; color: var(--app-primary); }.admin-chat__group-name div { display: grid; gap: 3px; }.admin-chat__group-name strong { color: #29374d; }.admin-chat__group-name small, .admin-chat__members small { max-width: 230px; overflow: hidden; color: #77859a; font-size: .74rem; text-overflow: ellipsis; white-space: nowrap; }.admin-chat__members { display: grid; gap: 6px; }.admin-chat__avatars { display: flex; align-items: center; padding-left: 4px; }.admin-chat__avatars :deep(.p-avatar) { width: 25px; height: 25px; margin-left: -4px; border: 2px solid #fff; background: #dce4f7; color: #354663; font-size: .68rem; font-weight: 800; }.admin-chat__avatars > span { margin-left: 4px; color: #68778f; font-size: .72rem; font-weight: 800; }.admin-chat__creator { color: #5e6d82; }.admin-chat__actions { gap: 1px; }.admin-chat__actions :deep(.p-button:nth-child(2)) { color: #8b6b22; }.admin-chat__empty { min-height: 255px; display: grid; place-items: center; align-content: center; gap: 9px; padding: 20px; color: #8290a4; }.admin-chat__empty svg { color: #9aa8c2; }.admin-chat__empty strong { color: #43516a; font-size: .95rem; }.admin-chat__empty span { font-size: .82rem; }
.admin-chat__form { display: grid; gap: 17px; }.admin-chat__form label { display: grid; gap: 7px; color: #53637b; font-size: .79rem; font-weight: 800; }.admin-chat__form-hint { margin: -3px 0 0; color: #718096; font-size: .77rem; line-height: 1.45; }.admin-chat__form-actions { justify-content: flex-end; }.admin-chat__member-option { display: grid; gap: 2px; }.admin-chat__member-option strong { color: #2d3b52; font-size: .85rem; }.admin-chat__member-option small { color: #7b889c; font-size: .74rem; }
@media (max-width: 1150px) { .admin-chat__charts { grid-template-columns: 1fr 1fr; }.admin-chat__card--last-message { min-height: 130px; grid-column: span 2; }.admin-chat__metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 700px) { .admin-chat { padding: 18px; }.admin-chat__header { align-items: stretch; flex-direction: column; }.admin-chat__header-actions { justify-content: stretch; }.admin-chat__header-actions :deep(.p-button) { flex: 1; }.admin-chat__charts { grid-template-columns: 1fr; }.admin-chat__card--last-message { grid-column: auto; }.admin-chat__metrics { grid-template-columns: 1fr 1fr; }.admin-chat__header-actions span { display: none; } }
</style>
