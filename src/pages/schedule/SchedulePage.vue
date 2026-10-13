<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import moment from '@/utils/formatDate'
import { CalendarDays, ChevronLeft, ChevronRight, Pencil, Plus, Save, Trash2 } from '@lucide/vue'
import Button from 'primevue/button'
import DatePicker from 'primevue/datepicker'
import Dialog from 'primevue/dialog'
import Message from 'primevue/message'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import Tag from 'primevue/tag'
import Textarea from 'primevue/textarea'
import InputText from 'primevue/inputtext'

import { ApiError } from '@/api/errors'
import { scheduleApiClient } from '@/api/schedule/ScheduleApiClient'
import { useAppConfirm } from '@/composables/ui/feedback/useAppConfirm'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useLoadSpinner } from '@/composables/ui/useLoadSpinner'
import type {
  ScheduleDepartment,
  ScheduleEntry,
} from '@/types/schedule/responses/schedule.response.types'
import type { ScheduleEntryInput } from '@/types/schedule/requests/schedule.request.types'
import type { ScheduleEntryFormValues } from '@/types/schedule/views/schedule.view.types'
import { scheduleEntryFormSchema } from '@/types/schedule/schemas/schedule.schema'
import { getInitial } from '@/utils/stringUtils'
import ScheduleCalendar from './components/ScheduleCalendar.vue'

const toast = useAppToast()
const appConfirm = useAppConfirm()
const calendarRef = ref<InstanceType<typeof ScheduleCalendar> | null>(null)
const departments = ref<ScheduleDepartment[]>([])
const entries = ref<ScheduleEntry[]>([])
const selectedDepartmentSlug = ref('')
const currentRange = ref<{ from: string; to: string } | null>(null)
const initialDataLoader = useLoadSpinner()
const entriesLoader = useLoadSpinner()
const isLoadingInitialData = initialDataLoader.isLoading
const isLoadingEntries = entriesLoader.isLoading
const isScheduleLoadingVisible = computed(
  () => initialDataLoader.isVisible.value || entriesLoader.isVisible.value,
)
const isSavingEntry = ref(false)
const isDeletingEntry = ref(false)
const entryDialogVisible = ref(false)
const detailsDialogVisible = ref(false)
const selectedEntryDetails = ref<ScheduleEntry | null>(null)
const formError = ref<string | null>(null)

const entryForm = reactive<ScheduleEntryFormValues>({
  departmentSlug: '',
  workDate: '',
  machineName: '',
  personName: '',
  time: '07:00',
})

const selectedDepartment = computed(() =>
  departments.value.find((department) => department.slug === selectedDepartmentSlug.value),
)
const dialogTitle = computed(() => (entryForm.id ? 'Edytuj wpis' : 'Dodaj wpis'))
const canUseSchedule = computed(() => departments.value.length > 0 && selectedDepartmentSlug.value)
const selectedEntryDepartment = computed(() =>
  selectedEntryDetails.value
    ? departments.value.find(
        (department) => department.slug === selectedEntryDetails.value?.departmentSlug,
      )
    : null,
)
const workDateModel = computed<Date | null>({
  get() {
    return entryForm.workDate ? new Date(`${entryForm.workDate}T00:00:00`) : null
  },
  set(value) {
    entryForm.workDate = value ? formatDateKey(value) : ''
  },
})
const timeModel = computed<Date | null>({
  get() {
    if (!entryForm.time) {
      return null
    }

    const [hours = '0', minutes = '0'] = entryForm.time.split(':')
    const date = new Date()
    date.setHours(Number(hours), Number(minutes), 0, 0)

    return date
  },
  set(value) {
    entryForm.time = value ? minutesToTime(value.getHours() * 60 + value.getMinutes()) : ''
  },
})

onMounted(() => {
  void loadInitialData()
})

async function loadInitialData(): Promise<void> {
  await initialDataLoader.run(async () => {
    departments.value = await scheduleApiClient.getDepartments()
    selectedDepartmentSlug.value = departments.value[0]?.slug ?? ''
    entryForm.departmentSlug = selectedDepartmentSlug.value
  })
}

async function loadEntries(): Promise<void> {
  const range = currentRange.value

  if (!selectedDepartmentSlug.value || !range) {
    return
  }

  await entriesLoader.run(async () => {
    entries.value = await scheduleApiClient.getEntries({
      departmentSlug: selectedDepartmentSlug.value,
      from: range.from,
      to: range.to,
    })
  })
}

function handleRangeChange(range: { from: string; to: string }): void {
  currentRange.value = range
  void loadEntries()
}

function handleDepartmentChange(): void {
  entryForm.departmentSlug = selectedDepartmentSlug.value
  void loadEntries()
}

function selectDepartment(departmentSlug: string): void {
  selectedDepartmentSlug.value = departmentSlug
  handleDepartmentChange()
}

function openCreateDialog(input?: ScheduleEntryInput): void {
  formError.value = null
  Object.assign(entryForm, {
    id: undefined,
    departmentSlug: input?.departmentSlug || selectedDepartmentSlug.value,
    workDate: input?.workDate || getTodayDateKey(),
    machineName: input?.machineName || '',
    personName: input?.personName || '',
    time: minutesToTime(input?.timeMinutes ?? 420),
  })
  entryDialogVisible.value = true
}

function openEditDialog(entry: ScheduleEntry): void {
  formError.value = null
  Object.assign(entryForm, {
    id: entry.id,
    departmentSlug: entry.departmentSlug,
    workDate: entry.workDate,
    machineName: entry.machineName,
    personName: entry.personName,
    time: minutesToTime(entry.timeMinutes),
  })
  entryDialogVisible.value = true
}

function openDetailsDialog(entry: ScheduleEntry): void {
  selectedEntryDetails.value = entry
  detailsDialogVisible.value = true
}

function openEditDialogFromDetails(): void {
  if (!selectedEntryDetails.value) {
    return
  }

  detailsDialogVisible.value = false
  openEditDialog(selectedEntryDetails.value)
}

async function saveEntry(): Promise<void> {
  formError.value = null
  const validationResult = scheduleEntryFormSchema.safeParse(entryForm)

  if (!validationResult.success) {
    formError.value = validationResult.error.issues[0]?.message ?? 'Uzupełnij dane wpisu.'
    return
  }

  const input = toScheduleEntryInput(validationResult.data)
  isSavingEntry.value = true

  try {
    const savedEntry = entryForm.id
      ? await scheduleApiClient.patchEntry(entryForm.id, input)
      : await scheduleApiClient.addEntry(input)

    upsertEntry(savedEntry)
    selectedDepartmentSlug.value = savedEntry.departmentSlug
    entryDialogVisible.value = false
    toast.success('Grafik zapisany', 'Wpis został zapisany w grafiku.')
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się zapisać wpisu.'
  } finally {
    isSavingEntry.value = false
  }
}

async function deleteEntry(): Promise<void> {
  if (!entryForm.id) {
    return
  }

  appConfirm.require({
    header: 'Usunąć wpis?',
    message: 'Czy na pewno chcesz usunąć ten wpis z grafiku?',
    acceptLabel: 'Usuń',
    accept: async () => {
      await deleteConfirmedEntry()
    },
  })
}

async function deleteConfirmedEntry(): Promise<void> {
  if (!entryForm.id) {
    return
  }

  isDeletingEntry.value = true

  try {
    await scheduleApiClient.deleteEntry(entryForm.id)
    entries.value = entries.value.filter((entry) => entry.id !== entryForm.id)
    entryDialogVisible.value = false
    toast.success('Wpis usunięty', 'Wpis został usunięty z grafiku.')
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się usunąć wpisu.'
  } finally {
    isDeletingEntry.value = false
  }
}

async function updateEntryFromCalendar(
  id: number,
  input: Partial<ScheduleEntryInput>,
): Promise<void> {
  try {
    const savedEntry = await scheduleApiClient.patchEntry(id, input)
    upsertEntry(savedEntry)
  } catch (error) {
    toast.error('Nie zapisano zmiany', error instanceof ApiError ? error.message : undefined)
    await loadEntries()
  }
}

function upsertEntry(entry: ScheduleEntry): void {
  const index = entries.value.findIndex((currentEntry) => currentEntry.id === entry.id)

  if (index === -1) {
    entries.value = [...entries.value, entry]
    return
  }

  entries.value = entries.value.map((currentEntry) =>
    currentEntry.id === entry.id ? entry : currentEntry,
  )
}

function toScheduleEntryInput(values: ScheduleEntryFormValues): ScheduleEntryInput {
  return {
    departmentSlug: values.departmentSlug,
    workDate: values.workDate,
    machineName: values.machineName.trim(),
    personName: values.personName.trim(),
    timeMinutes: timeToMinutes(values.time),
  }
}

function getTodayDateKey(): string {
  return moment().format('YYYY-MM-DD')
}

function formatDateKey(date: Date): string {
  return moment(date).format('YYYY-MM-DD')
}

function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

function timeToMinutes(time: string): number {
  const [hours = '0', minutes = '0'] = time.split(':')

  return Number(hours) * 60 + Number(minutes)
}
</script>

<template>
  <main class="schedule-page">
    <section class="schedule-page__hero">
      <div class="schedule-page__hero-title">
        <span class="schedule-page__hero-mark"><CalendarDays :size="23" /></span>
        <div>
          <Tag value="Grafik produkcji" />
          <h1>Plan pracy działów</h1>
          <p>Układaj osoby, maszyny i godziny w jednym tygodniowym widoku produkcyjnym.</p>
        </div>
      </div>
    </section>

    <section class="schedule-page__departments" aria-label="Wybór działu">
      <button
        v-for="department in departments"
        :key="department.id"
        class="schedule-page__department"
        :class="{ 'is-active': department.slug === selectedDepartmentSlug }"
        type="button"
        :disabled="isLoadingInitialData"
        @click="selectDepartment(department.slug)"
      >
        <strong>{{ getInitial(department.shortcut || department.name) }}</strong>
        <span>{{ department.name }}</span>
      </button>
    </section>

    <section class="schedule-page__panel">
      <header class="schedule-page__toolbar">
        <div class="schedule-page__toolbar-title">
          <span>
            <CalendarDays :size="22" />
          </span>
          <div>
            <strong>{{ selectedDepartment?.name ?? 'Grafik' }}</strong>
            <small v-if="currentRange"> {{ currentRange.from }} - {{ currentRange.to }} </small>
            <small v-else>Wybierz dział i zakres pracy.</small>
          </div>
        </div>

        <div class="schedule-page__toolbar-actions">
          <div class="schedule-page__nav">
            <Button
              type="button"
              aria-label="Poprzedni zakres"
              title="Poprzedni zakres"
              outlined
              @click="calendarRef?.move(-1)"
            >
              <ChevronLeft :size="17" />
            </Button>
            <Button type="button" label="Dzisiaj" outlined @click="calendarRef?.today()" />
            <Button
              type="button"
              aria-label="Następny zakres"
              title="Następny zakres"
              outlined
              @click="calendarRef?.move(1)"
            >
              <ChevronRight :size="17" />
            </Button>
          </div>

          <Button type="button" label="Tydzień" text @click="calendarRef?.changeView('week')" />
          <Button type="button" label="Miesiąc" text @click="calendarRef?.changeView('month')" />
          <Button
            type="button"
            label="Dodaj wpis"
            :disabled="!canUseSchedule"
            @click="openCreateDialog()"
          >
            <template #icon>
              <Plus :size="17" />
            </template>
          </Button>
        </div>
      </header>

      <Message v-if="!isLoadingInitialData && !departments.length" severity="warn">
        Nie masz przypisanego działu, dla którego można wyświetlić grafik.
      </Message>

      <div
        class="schedule-page__calendar-shell"
        :class="{
          'is-loading': isLoadingInitialData || isLoadingEntries,
          'is-initial-loading': isLoadingInitialData,
        }"
      >
        <div v-if="isScheduleLoadingVisible" class="schedule-page__loading">
          <ProgressSpinner
            class="schedule-page__spinner"
            :stroke-width="4"
            aria-label="Ładowanie grafiku"
          />
        </div>

        <ScheduleCalendar
          v-if="canUseSchedule"
          ref="calendarRef"
          :departments="departments"
          :entries="entries"
          :selected-department-slug="selectedDepartmentSlug"
          @create-entry="openCreateDialog"
          @view-entry="openDetailsDialog"
          @update-entry="updateEntryFromCalendar"
          @range-change="handleRangeChange"
        />
      </div>
    </section>

    <Dialog
      v-model:visible="entryDialogVisible"
      modal
      :draggable="false"
      :header="dialogTitle"
      class="schedule-page__dialog"
    >
      <form class="schedule-page__form" @submit.prevent="saveEntry">
        <Message v-if="formError" severity="error">
          {{ formError }}
        </Message>

        <div class="schedule-page__form-grid">
          <label>
            <span>Dział</span>
            <Select
              v-model="entryForm.departmentSlug"
              :options="departments"
              option-label="name"
              option-value="slug"
              fluid
            />
          </label>

          <label>
            <span>Data</span>
            <DatePicker v-model="workDateModel" date-format="yy-mm-dd" show-icon fluid />
          </label>

          <label>
            <span>Godzina</span>
            <DatePicker v-model="timeModel" time-only hour-format="24" show-icon fluid />
          </label>

          <label>
            <span>Maszyna</span>
            <InputText v-model="entryForm.machineName" placeholder="np. Laser 1" fluid />
          </label>
        </div>

        <label>
          <span>Kto pracuje</span>
          <Textarea
            v-model="entryForm.personName"
            rows="4"
            auto-resize
            placeholder="Imię, nazwisko albo skład zmiany"
            fluid
          />
        </label>

        <div class="schedule-page__dialog-actions">
          <Button
            v-if="entryForm.id"
            type="button"
            severity="danger"
            outlined
            label="Usuń"
            :loading="isDeletingEntry"
            @click="deleteEntry"
          >
            <template #icon>
              <Trash2 :size="17" />
            </template>
          </Button>

          <span />

          <Button
            type="button"
            label="Anuluj"
            severity="secondary"
            outlined
            @click="entryDialogVisible = false"
          />
          <Button type="submit" label="Zapisz" :loading="isSavingEntry">
            <template #icon>
              <Save :size="17" />
            </template>
          </Button>
        </div>
      </form>
    </Dialog>

    <Dialog
      v-model:visible="detailsDialogVisible"
      modal
      :draggable="false"
      header="Szczegóły wpisu"
      class="schedule-page__details-dialog"
    >
      <div v-if="selectedEntryDetails" class="schedule-page__details">
        <div class="schedule-page__details-heading">
          <span>{{ minutesToTime(selectedEntryDetails.timeMinutes) }}</span>
          <strong>{{ selectedEntryDetails.personName }}</strong>
          <small>{{ moment(selectedEntryDetails.workDate).format('DD MMM YYYY') }}</small>
        </div>

        <dl class="schedule-page__details-list">
          <div>
            <dt>Maszyna</dt>
            <dd>{{ selectedEntryDetails.machineName }}</dd>
          </div>
          <div>
            <dt>Dział</dt>
            <dd>{{ selectedEntryDepartment?.name ?? selectedEntryDetails.departmentName }}</dd>
          </div>
        </dl>

        <div class="schedule-page__dialog-actions schedule-page__details-actions">
          <span />
          <Button
            type="button"
            label="Zamknij"
            severity="secondary"
            outlined
            @click="detailsDialogVisible = false"
          />
          <Button type="button" label="Edytuj" @click="openEditDialogFromDetails">
            <template #icon>
              <Pencil :size="17" />
            </template>
          </Button>
        </div>
      </div>
    </Dialog>
  </main>
</template>

<style scoped>
.schedule-page {
  display: grid;
  gap: 22px;
}

.schedule-page__hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 20px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
}

.schedule-page__hero-title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 14px;
}

.schedule-page__hero-mark {
  width: 54px;
  height: 54px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius);
  background: var(--app-primary);
  color: var(--color-white);
}

.schedule-page__hero h1 {
  margin: 8px 0 0;
  color: var(--app-text);
  font-size: clamp(1.7rem, 3vw, 2.5rem);
  font-weight: 950;
  line-height: 1.05;
}

.schedule-page__hero p {
  margin: 8px 0 0;
  color: var(--app-text-muted);
  font-size: 0.94rem;
  font-weight: 650;
}

.schedule-page__panel {
  overflow: hidden;
  border: 1px solid rgba(126, 131, 153, 0.18);
  border-radius: 10px;
  background: var(--color-white);
  box-shadow: 0 18px 48px rgba(18, 31, 104, 0.08);
}

.schedule-page__toolbar {
  display: grid;
  grid-template-columns: minmax(260px, 1fr) auto;
  gap: 18px;
  align-items: center;
  padding: 18px;
  border-bottom: 1px solid rgba(126, 131, 153, 0.14);
  background: var(--color-neutral-50);
}

.schedule-page__toolbar-title {
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
}

.schedule-page__toolbar-title > span {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: 10px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.schedule-page__toolbar-title strong,
.schedule-page__toolbar-title small {
  display: block;
}

.schedule-page__toolbar-title strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.schedule-page__toolbar-title small {
  margin-top: 3px;
  color: var(--app-text-muted);
  font-size: 0.82rem;
  font-weight: 700;
}

.schedule-page__toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 9px;
}

.schedule-page__departments {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.schedule-page__department {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  flex: 0 0 auto;
  padding: 7px 13px 7px 7px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text-soft);
  cursor: pointer;
  font-weight: 850;
}

.schedule-page__department strong {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 7px;
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.schedule-page__department.is-active {
  border-color: rgba(18, 31, 104, 0.24);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.schedule-page__department:disabled {
  cursor: wait;
  opacity: 0.6;
}

.schedule-page__nav {
  display: inline-flex;
  gap: 6px;
}

.schedule-page__calendar-shell {
  position: relative;
  padding: 14px;
}

.schedule-page__calendar-shell.is-loading {
  pointer-events: none;
}

.schedule-page__calendar-shell.is-initial-loading {
  min-height: 320px;
}

.schedule-page__loading {
  position: absolute;
  inset: 14px;
  z-index: 2;
  display: grid;
  place-items: center;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.68);
  backdrop-filter: blur(2px);
}

.schedule-page__spinner {
  width: 46px;
  height: 46px;
}

.schedule-page__form {
  width: min(560px, 82vw);
  display: grid;
  gap: 16px;
}

.schedule-page__form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.schedule-page__form label {
  display: grid;
  gap: 7px;
}

.schedule-page__form label > span {
  color: var(--app-text-soft);
  font-size: 0.82rem;
  font-weight: 850;
}

.schedule-page__dialog-actions {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 10px;
  align-items: center;
  padding-top: 4px;
}

.schedule-page__details {
  width: min(460px, 82vw);
  display: grid;
  gap: 18px;
}

.schedule-page__details-heading {
  display: grid;
  gap: 7px;
  padding: 18px;
  border: 1px solid rgba(18, 31, 104, 0.12);
  border-radius: 10px;
  background: var(--color-neutral-50);
}

.schedule-page__details-heading span {
  width: fit-content;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--color-primary-50);
  color: var(--app-primary);
  font-size: 0.82rem;
  font-weight: 900;
}

.schedule-page__details-heading strong {
  color: var(--app-text);
  font-size: 1.35rem;
  font-weight: 950;
  line-height: 1.2;
}

.schedule-page__details-heading small {
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 750;
}

.schedule-page__details-list {
  display: grid;
  gap: 10px;
  margin: 0;
}

.schedule-page__details-list div {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  align-items: start;
  padding: 12px 0;
  border-bottom: 1px solid rgba(126, 131, 153, 0.16);
}

.schedule-page__details-list dt {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 850;
}

.schedule-page__details-list dd {
  margin: 0;
  color: var(--app-text);
  font-size: 0.95rem;
  font-weight: 800;
  line-height: 1.45;
}

.schedule-page__details-actions {
  grid-template-columns: 1fr auto auto;
}

@media (max-width: 1060px) {
  .schedule-page__toolbar {
    grid-template-columns: 1fr;
  }

  .schedule-page__toolbar-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 640px) {
  .schedule-page__form-grid,
  .schedule-page__dialog-actions {
    grid-template-columns: 1fr;
  }

  .schedule-page__dialog-actions span {
    display: none;
  }

  .schedule-page__details-list div {
    grid-template-columns: 1fr;
    gap: 4px;
  }

  .schedule-page__details-actions {
    grid-template-columns: 1fr;
  }
}
</style>
