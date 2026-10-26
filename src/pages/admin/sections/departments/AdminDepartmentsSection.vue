<script setup lang="ts">
import { computed, watch } from 'vue'
import { Building2, Check, CircleUserRound, Plus, RefreshCw, Save, Settings2 } from '@lucide/vue'
import Button from 'primevue/button'
import ColorPicker from 'primevue/colorpicker'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import Select from 'primevue/select'
import ToggleSwitch from 'primevue/toggleswitch'

import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import { useAdminDepartments } from './composables/useAdminDepartments'

const departments = useAdminDepartments()
const {
  canSave,
  canSaveDepartment,
  cancelCreatingDepartment,
  departmentForm,
  form,
  isCreatingDepartment,
  isDepartmentSaving,
  isLoading,
  isSaving,
  loadSettings,
  saveSettings,
  saveDepartment,
  selectedDepartment,
  selectedDepartmentId,
  selectDepartment,
  startCreatingDepartment,
  settings,
} = departments
const animatedDepartmentsCount = useAnimatedNumber(
  computed(() => departments.settings.value.departments.length),
)
const animatedActiveDepartmentsCount = useAnimatedNumber(departments.activeDepartmentsCount)
const animatedUnconfiguredDepartmentsCount = useAnimatedNumber(
  departments.unconfiguredDepartmentsCount,
)
const canEnableAutomaticPrintJob = computed(() => form.defaultPrintClientId !== null)
const cuttingPalletStatuses = computed(() =>
  settings.value.cuttingPalletStatuses.filter(
    (status) => status.departmentId === selectedDepartmentId.value,
  ),
)
const missingRequiredSettings = computed(() => {
  const missingSettings: string[] = []

  if (form.notificationRecipientUserId === null) missingSettings.push('odbiorcę ogłoszeń systemowych')
  if (form.defaultPrintClientId === null) missingSettings.push('domyślną drukarkę')

  return missingSettings
})
const missingSettingsMessage = computed(() => {
  if (missingRequiredSettings.value.length === 0) return ''

  const automaticPrintJobNote =
    form.defaultPrintClientId === null
      ? ' Bez drukarki nie można również włączyć automatycznego tworzenia zadań druku.'
      : ''

  return `Przed zapisaniem ustaw ${missingRequiredSettings.value.join(' oraz ')}.${automaticPrintJobNote}`
})

watch(canEnableAutomaticPrintJob, (canEnable) => {
  if (!canEnable) form.autoCreatePrintJobForShortage = false
})

function getColorValue(): string {
  return departmentForm.color.replace('#', '')
}

function setColor(value: string): void {
  departmentForm.color = `#${value.replace('#', '')}`
}
</script>

<template>
  <main class="departments-admin">
    <AdminSectionHeader eyebrow="System" title="Działy" description="Twórz i edytuj działy oraz konfiguruj ich ogłoszenia, druk i obsługę braków.">
      <template #actions><div class="departments-admin__actions">
        <Button label="Dodaj dział" @click="startCreatingDepartment">
          <template #icon><Plus :size="16" /></template>
        </Button>
        <Button
          label="Odśwież"
          severity="secondary"
          outlined
          :loading="isLoading"
          @click="loadSettings()"
        >
          <template #icon><RefreshCw :size="16" /></template>
        </Button>
      </div></template>

      <template #metrics><section class="departments-admin__metrics" aria-label="Podsumowanie działów">
      <article>
        <Building2 :size="19" />
        <div>
          <small>Wszystkie działy</small><strong>{{ animatedDepartmentsCount }}</strong>
        </div>
      </article>
      <article>
        <Check :size="19" />
        <div>
          <small>Aktywne działy</small><strong>{{ animatedActiveDepartmentsCount }}</strong>
        </div>
      </article>
      <article class="is-accent">
        <Settings2 :size="19" />
        <div>
          <small>Do konfiguracji</small><strong>{{ animatedUnconfiguredDepartmentsCount }}</strong>
        </div>
      </article>
    </section></template>
    </AdminSectionHeader>

    <section class="departments-workspace">
      <aside class="department-list">
        <div class="department-list__heading">
          <h2>Działy</h2>
          <span>{{ settings.departments.length }}</span>
        </div>
        <div v-if="isLoading" class="department-list__empty">Wczytywanie działów…</div>
        <template v-else>
          <button
            v-for="department in settings.departments"
            :key="department.id"
            type="button"
            class="department-list__item"
            :class="{ 'is-selected': department.id === selectedDepartmentId }"
            @click="selectDepartment(department.id)"
          >
            <span class="department-list__icon"><Building2 :size="16" /></span>
            <span
              ><strong>{{ department.name }}</strong></span
            >
            <span
              v-if="!department.notificationRecipientUserId || !department.defaultPrintClientId"
              class="department-list__status"
              >Wymaga konfiguracji</span
            >
          </button>
        </template>
      </aside>

      <section v-if="selectedDepartment || isCreatingDepartment" class="department-settings">
        <header class="department-settings__heading">
          <div>
            <p>{{ isCreatingDepartment ? 'Nowy dział' : 'Wybrany dział' }}</p>
            <h2>{{ isCreatingDepartment ? 'Dodaj dział' : selectedDepartment?.name }}</h2>
          </div>
          <span
            v-if="!isCreatingDepartment"
            class="department-settings__active"
            :class="{ 'is-inactive': !selectedDepartment?.active }"
            >{{ selectedDepartment?.active ? 'Aktywny' : 'Nieaktywny' }}</span
          >
        </header>

        <section class="settings-group">
          <div class="settings-group__heading">
            <Building2 :size="18" />
            <div>
              <h3>Dane działu</h3>
              <span>Slug jest technicznym identyfikatorem używanym w adresach i integracjach.</span>
            </div>
          </div>
          <div class="settings-fields settings-fields--department">
            <label><span>Nazwa</span><InputText v-model="departmentForm.name" fluid /></label>
            <label><span>Slug</span><InputText v-model="departmentForm.slug" fluid /></label>
            <label><span>Skrót</span><InputText v-model="departmentForm.shortcut" fluid /></label>
            <label class="department-color-field">
              <span>Kolor</span>
              <ColorPicker
                class="department-color-picker"
                :model-value="getColorValue()"
                format="hex"
                :pt="{ preview: { 'aria-label': 'Zmień kolor działu' } }"
                @update:model-value="setColor"
              />
            </label>
          </div>
          <div class="setting-row">
            <div>
              <strong>Aktywny dział</strong>
              <span>Nieaktywne działy nie są dostępne w bieżącej pracy operacyjnej.</span>
            </div>
            <ToggleSwitch v-model="departmentForm.active" />
          </div>
          <footer class="department-settings__footer">
            <Button
              v-if="isCreatingDepartment"
              label="Anuluj"
              severity="secondary"
              outlined
              @click="cancelCreatingDepartment"
            />
            <Button
              :label="isCreatingDepartment ? 'Utwórz dział' : 'Zapisz dane działu'"
              :disabled="!canSaveDepartment"
              :loading="isDepartmentSaving"
              @click="saveDepartment"
            ><template #icon><Save :size="16" /></template></Button>
          </footer>
        </section>

        <section v-if="!isCreatingDepartment" class="settings-group">
          <div class="settings-group__heading">
            <CircleUserRound :size="18" />
            <div>
              <h3>Ogłoszenia systemowe i druk</h3>
              <span>Te wartości są wymagane przed zapisaniem ustawień.</span>
            </div>
          </div>
          <div class="settings-fields">
            <label
              ><span>Odbiorca ogłoszeń systemowych</span
              ><Select
                v-model="form.notificationRecipientUserId"
                :options="settings.notificationRecipients"
                option-label="username"
                option-value="id"
                placeholder="Wybierz odbiorcę"
                fluid
            /></label>
            <label
              ><span>Domyślna drukarka</span
              ><Select
                v-model="form.defaultPrintClientId"
                :options="settings.printClients"
                option-label="name"
                option-value="id"
                placeholder="Wybierz drukarkę"
                fluid
            /></label>
          </div>
        </section>

        <section v-if="!isCreatingDepartment" class="settings-group">
          <div class="settings-group__heading">
            <Settings2 :size="18" />
            <div>
              <h3>Palety cięcia</h3>
              <span>Status zostanie ustawiony po dodaniu pozycji do palety cięcia.</span>
            </div>
          </div>
          <div class="settings-fields">
            <label>
              <span>Status docelowy</span>
              <Select
                v-model="form.cuttingPalletStatusId"
                :options="cuttingPalletStatuses"
                option-label="label"
                option-value="id"
                placeholder="Wybierz status"
                show-clear
                fluid
              >
                <template #option="{ option }">{{ option.label }} ({{ option.code }})</template>
              </Select>
            </label>
          </div>
        </section>

        <section v-if="!isCreatingDepartment" class="settings-group">
          <div class="settings-group__heading">
            <Settings2 :size="18" />
            <div>
              <h3>Domyślne ustawienia braków</h3>
              <span>Obowiązują dla nowych zgłoszeń w tym dziale.</span>
            </div>
          </div>
          <div class="setting-row">
            <div>
              <strong>Nadpisuj ilość braku przez MOQ</strong
              ><span
                >System użyje minimalnej ilości zamówienia produktu zamiast ilości zgłoszonej
                ręcznie.</span
              >
            </div>
            <ToggleSwitch v-model="form.overrideShortageQuantityWithMoq" />
          </div>
          <div class="setting-row">
            <div>
              <strong>Automatycznie twórz zadanie druku</strong
              ><span
                >Po zgłoszeniu braku system utworzy zadanie dla domyślnej drukarki działu.</span
              >
            </div>
            <ToggleSwitch
              v-model="form.autoCreatePrintJobForShortage"
              :disabled="!canEnableAutomaticPrintJob"
            />
          </div>
          <Message v-if="missingRequiredSettings.length" severity="warn" :closable="false">
            {{ missingSettingsMessage }}
          </Message>
        </section>

        <footer v-if="!isCreatingDepartment" class="department-settings__footer">
          <Button
            label="Zapisz ustawienia"
            :disabled="!canSave"
            :loading="isSaving"
            @click="saveSettings"
            ><template #icon><Save :size="16" /></template
          ></Button>
        </footer>
      </section>
      <div v-else class="department-settings__empty">Brak działów do skonfigurowania.</div>
    </section>
  </main>
</template>

<style scoped>
.departments-admin {
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: #f6f8fb;
}
.departments-admin__header,
.departments-admin__metrics article,
.department-list__item,
.settings-group__heading,
.setting-row,
.department-settings__heading {
  display: flex;
  align-items: center;
  gap: 10px;
}
.departments-admin__header {
  justify-content: space-between;
  align-items: flex-end;
}
.departments-admin__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.departments-admin__header p,
.department-settings__heading p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.departments-admin h1,
.department-settings h2 {
  margin: 0;
  color: #13213a;
  letter-spacing: -0.035em;
}
.departments-admin h1 {
  font-size: 1.7rem;
}
.departments-admin__header span {
  display: block;
  margin-top: 7px;
  color: #68778f;
  font-size: 0.9rem;
}
.departments-admin__metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}
.departments-admin__metrics article {
  min-height: 94px;
  padding: 15px;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: var(--color-white);
}
.departments-admin__metrics article > svg {
  width: 39px;
  height: 39px;
  padding: 10px;
  border-radius: 9px;
  background: #eef2ff;
  color: var(--app-primary);
}
.departments-admin__metrics small,
.departments-admin__metrics strong {
  display: block;
}
.departments-admin__metrics small {
  color: #68778f;
  font-size: 0.76rem;
  font-weight: 750;
}
.departments-admin__metrics strong {
  margin-top: 3px;
  color: #1c2941;
  font-size: 1.45rem;
}
.departments-admin__metrics .is-accent {
  border: 0;
  background: linear-gradient(135deg, #172b85, #4356bd);
}
.departments-admin__metrics .is-accent > svg {
  background: rgba(255, 255, 255, 0.16);
  color: var(--color-white);
}
.departments-admin__metrics .is-accent small,
.departments-admin__metrics .is-accent strong {
  color: var(--color-white);
}
.departments-workspace {
  display: grid;
  grid-template-columns: minmax(240px, 0.32fr) minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid #e4e9f2;
  border-radius: 10px;
  background: var(--color-white);
}
.department-list {
  border-right: 1px solid #e8ecf3;
}
.department-list__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-bottom: 1px solid #e8ecf3;
}
.department-list__heading h2 {
  margin: 0;
  color: #29374d;
  font-size: 1.05rem;
}
.department-list__heading span {
  display: grid;
  min-width: 24px;
  height: 24px;
  place-items: center;
  border-radius: 999px;
  background: #eef2ff;
  color: var(--app-primary);
  font-size: 0.76rem;
  font-weight: 800;
}
.department-list__item {
  width: 100%;
  padding: 14px 16px;
  border: 0;
  border-bottom: 1px solid #f0f3f7;
  background: transparent;
  color: #29374d;
  text-align: left;
  cursor: pointer;
}
.department-list__item:hover,
.department-list__item.is-selected {
  background: #f4f7ff;
}
.department-list__item.is-selected {
  box-shadow: inset 3px 0 0 var(--app-primary);
}
.department-list__item > span:nth-child(2) {
  min-width: 0;
}
.department-list__item strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.department-list__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  background: #edf2ff;
  color: var(--app-primary);
}
.department-list__status {
  margin-left: auto;
  color: #a56708;
  font-size: 0.68rem;
  font-weight: 700;
  text-align: right;
}
.department-list__empty,
.department-settings__empty {
  min-height: 220px;
  display: grid;
  place-items: center;
  color: #8290a4;
}
.department-settings {
  display: grid;
  align-content: start;
  gap: 28px;
  padding: 30px 36px;
}
.department-settings__heading {
  justify-content: space-between;
  align-items: flex-start;
  padding-bottom: 22px;
  border-bottom: 1px solid #e8ecf3;
}
.department-settings h2 {
  font-size: 1.35rem;
}
.department-settings__active {
  padding: 5px 9px;
  border-radius: 999px;
  background: #e7f8ee;
  color: #187942;
  font-size: 0.74rem;
  font-weight: 750;
}
.department-settings__active.is-inactive {
  background: #f2f4f7;
  color: #68778f;
}
.settings-group {
  display: grid;
  gap: 20px;
  padding: 22px;
  border: 1px solid #e5eaf1;
  border-radius: 12px;
  background: #fbfcfe;
}
.settings-group__heading {
  align-items: flex-start;
}
.settings-group__heading > svg {
  margin-top: 2px;
  color: var(--app-primary);
}
.settings-group h3 {
  margin: 0;
  color: #32415a;
  font-size: 0.98rem;
}
.settings-group__heading span,
.setting-row span {
  display: block;
  margin-top: 4px;
  color: #718096;
  font-size: 0.83rem;
  line-height: 1.45;
}
.settings-fields {
  display: grid;
  gap: 18px;
}
.settings-fields--department {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.settings-fields label {
  display: grid;
  gap: 7px;
}
.department-color-field {
  min-width: 0;
}
.department-color-picker {
  width: 100%;
}
.department-color-picker :deep(.p-colorpicker-preview) {
  width: 100%;
  height: 38px;
  border: 1px solid #dbe3ec;
  border-radius: 6px;
}
.settings-fields label > span {
  color: #475569;
  font-size: 0.82rem;
  font-weight: 700;
}
.setting-row {
  justify-content: space-between;
  gap: 22px;
  padding: 15px;
  border: 1px solid #e0e6ef;
  border-radius: 9px;
}
.setting-row > div {
  min-width: 0;
}
.setting-row strong {
  color: #34435a;
  font-size: 0.9rem;
}
.setting-row :deep(.p-toggleswitch) {
  flex: 0 0 auto;
}
.department-settings__footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding-top: 4px;
}
@media (max-width: 900px) {
  .departments-workspace {
    grid-template-columns: 1fr;
  }
  .department-list {
    border-right: 0;
    border-bottom: 1px solid #e8ecf3;
  }
  .department-list__item {
    max-width: none;
  }
}
@media (max-width: 700px) {
  .departments-admin {
    padding: 18px;
  }
  .departments-admin__header {
    align-items: stretch;
    flex-direction: column;
  }
  .departments-admin__actions {
    justify-content: flex-end;
  }
  .departments-admin__metrics {
    grid-template-columns: 1fr;
  }
  .department-settings {
    padding: 18px;
  }
  .settings-group {
    padding: 18px;
  }
  .settings-fields--department {
    grid-template-columns: 1fr;
  }
  .department-settings__heading {
    gap: 14px;
    flex-direction: column;
  }
  .department-list__status {
    display: none;
  }
}
.departments-admin__metrics article { animation: departments-metric-enter .42s ease-out both; }
.departments-admin__metrics article:nth-child(2) { animation-delay: .06s; }
.departments-admin__metrics article:nth-child(3) { animation-delay: .12s; }
@keyframes departments-metric-enter { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
</style>
