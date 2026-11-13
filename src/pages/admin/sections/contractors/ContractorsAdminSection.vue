<script setup lang="ts">
import { ref } from 'vue'
import { formatDate } from '@/utils/date/formatDate'
import {
  AtSign,
  Building2,
  Images,
  MailCheck,
  MapPin,
  Pencil,
  Phone,
  PhoneCall,
  Search,
  Trash2,
  Truck,
  UserPlus,
  UsersRound,
} from '@lucide/vue'
import Button from 'primevue/button'
import ContextMenu from 'primevue/contextmenu'
import InputText from 'primevue/inputtext'

import ContractorFormDialog from './ContractorFormDialog.vue'
import ContractorMapDialog from './ContractorMapDialog.vue'
import { useAdminContractors } from './composables/useAdminContractors'
import { contractorCourierMeta } from '@/constants/contractors/contractorCouriers.const'
import type { Contractor } from '@/types/contractors/responses/contractors.response.types'
import { useAnimatedNumber } from '@/composables/ui/useAnimatedNumber'
import AdminSectionHeader from '@/pages/admin/sections/shared/AdminSectionHeader.vue'
import AdminMetricCard from '@/pages/admin/sections/shared/AdminMetricCard.vue'
import AppImage from '@/components/common/AppImage.vue'

const {
  activeContractors,
  confirmDeleteContractor,
  contextMenu,
  contextMenuItems,
  contractorsWithEmail,
  contractorsWithLogo,
  contractorsWithPhone,
  courierOptions,
  dialogVisible,
  editedContractor,
  filteredContractors,
  isLoading,
  isSaving,
  openContextMenu,
  openCreateDialog,
  openEditDialog,
  saveContractor,
  search,
  selectedContractor,
} = useAdminContractors()

const mapDialogVisible = ref(false)
const animatedActiveContractors = useAnimatedNumber(activeContractors)
const animatedContractorsWithEmail = useAnimatedNumber(contractorsWithEmail)
const animatedContractorsWithPhone = useAnimatedNumber(contractorsWithPhone)
const animatedContractorsWithLogo = useAnimatedNumber(contractorsWithLogo)

function getCourierLabel(contractor: Contractor): string {
  return contractor.preferredCourierLabel
}

function getCourierStyle(contractor: Contractor): Record<string, string> {
  const meta = contractorCourierMeta[contractor.preferredCourier]

  return {
    '--courier-color': meta.color,
    '--courier-background': meta.background,
    '--courier-border': meta.border,
  }
}

function getAddressLines(contractor: Contractor): string[] {
  return [
    [contractor.street, contractor.buildingNumber].filter(Boolean).join(' '),
    [contractor.postalCode, contractor.city].filter(Boolean).join(' '),
    contractor.country,
  ].filter(Boolean)
}

function getContactValue(value: string | null): string {
  return value || 'Brak'
}

function openMap(): void {
  if (selectedContractor.value) {
    mapDialogVisible.value = true
  }
}
</script>

<template>
  <main class="contractors-admin">
    <AdminSectionHeader eyebrow="Katalog" title="Kontrahenci" description="Zarządzaj bazą kontrahentów i ich danymi kontaktowymi.">
      <template #actions><Button type="button" label="Dodaj kontrahenta" @click="openCreateDialog">
        <template #icon>
          <UserPlus :size="17" />
        </template>
      </Button></template>

      <template #metrics><section class="contractors-metrics" aria-label="Podsumowanie kontrahentów">
      <AdminMetricCard :index="0">
        <UsersRound :size="18" />
        <span>Aktywni</span>
        <strong>{{ animatedActiveContractors }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="1">
        <MailCheck :size="18" />
        <span>Z e-mailem</span>
        <strong>{{ animatedContractorsWithEmail }}</strong>
      </AdminMetricCard>
      <AdminMetricCard :index="2">
        <PhoneCall :size="18" />
        <span>Z telefonem</span>
        <strong>{{ animatedContractorsWithPhone }}</strong>
      </AdminMetricCard>
      <AdminMetricCard class="contractors-metrics__accent" :index="3">
        <Images :size="18" />
        <span>Z logo</span>
        <strong>{{ animatedContractorsWithLogo }}</strong>
      </AdminMetricCard>
    </section></template>
    </AdminSectionHeader>

    <section class="contractors-workspace">
      <div class="contractors-list-panel">
        <div class="contractors-toolbar">
          <label class="contractors-search">
            <Search :size="16" />
            <InputText v-model="search" placeholder="Szukaj nazwy, miasta, telefonu albo e-maila" />
          </label>
        </div>

        <div v-if="isLoading" class="contractors-state">
          <span>Ładowanie kontrahentów...</span>
        </div>

        <div v-else-if="filteredContractors.length === 0" class="contractors-state">
          <Building2 :size="28" />
          <span>Brak kontrahentów do wyświetlenia.</span>
        </div>

        <div v-else class="contractors-grid">
          <article
            v-for="contractor in filteredContractors"
            :key="contractor.id"
            class="contractor-card"
            :class="{ 'is-selected': selectedContractor?.id === contractor.id }"
            @click="selectedContractor = contractor"
            @contextmenu="openContextMenu($event, contractor)"
          >
            <div class="contractor-card__header">
              <div class="contractor-card__logo">
                <AppImage
                  :source="contractor.photo"
                  alt=""
                />
              </div>

              <div class="contractor-card__title">
                <h2>{{ contractor.name }}</h2>
                <span class="contractor-courier-badge" :style="getCourierStyle(contractor)">
                  {{ getCourierLabel(contractor) }}
                </span>
              </div>
            </div>

            <dl class="contractor-card__details">
              <div>
                <dt><AtSign :size="14" /> E-mail</dt>
                <dd :title="getContactValue(contractor.email)">
                  {{ getContactValue(contractor.email) }}
                </dd>
              </div>
              <div>
                <dt><Phone :size="14" /> Telefon</dt>
                <dd>{{ getContactValue(contractor.phone) }}</dd>
              </div>
              <div>
                <dt><MapPin :size="14" /> Adres</dt>
                <dd>{{ getAddressLines(contractor).join(', ') || 'Brak' }}</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>

      <aside class="contractor-details" aria-label="Szczegóły kontrahenta">
        <template v-if="selectedContractor">
          <div class="contractor-details__hero">
            <div class="contractor-details__logo">
              <AppImage
                :source="selectedContractor.photo"
                alt=""
                fit="fill"
              />
            </div>
            <h2>{{ selectedContractor.name }}</h2>
          </div>

          <dl class="contractor-details__grid">
            <div>
              <dt>E-mail</dt>
              <dd>{{ getContactValue(selectedContractor.email) }}</dd>
            </div>
            <div>
              <dt>Telefon</dt>
              <dd>{{ getContactValue(selectedContractor.phone) }}</dd>
            </div>
            <div>
              <dt>Kurier</dt>
              <dd>{{ getCourierLabel(selectedContractor) }}</dd>
            </div>
            <div>
              <dt>Kolejność</dt>
              <dd>{{ selectedContractor.sortOrder }}</dd>
            </div>
          </dl>

          <section class="contractor-details__section">
            <h3>Adres</h3>
            <div class="contractor-address">
              <MapPin :size="15" />
              <span>{{
                getAddressLines(selectedContractor).join(', ') || 'Brak danych adresowych'
              }}</span>
            </div>
          </section>

          <section class="contractor-details__section">
            <h3>Wysyłka</h3>
            <div class="contractor-address">
              <Truck :size="15" />
              <span>Preferowany przewoźnik: {{ getCourierLabel(selectedContractor) }}</span>
            </div>
          </section>

          <div class="contractor-details__actions">
            <Button
              type="button"
              label="Wyświetl na mapie"
              severity="secondary"
              outlined
              @click="openMap"
            >
              <template #icon>
                <MapPin :size="15" />
              </template>
            </Button>
            <Button
              type="button"
              label="Edytuj"
              severity="secondary"
              outlined
              @click="openEditDialog(selectedContractor)"
            >
              <template #icon>
                <Pencil :size="15" />
              </template>
            </Button>
            <Button
              type="button"
              label="Usuń"
              severity="danger"
              outlined
              @click="confirmDeleteContractor(selectedContractor)"
            >
              <template #icon>
                <Trash2 :size="15" />
              </template>
            </Button>
          </div>

          <p class="contractor-details__date">
            Aktualizacja: {{ formatDate(selectedContractor.updatedAt) }}
          </p>
        </template>

        <div v-else class="contractor-details__empty">
          <Building2 :size="26" />
          <span>Wybierz kontrahenta z listy.</span>
        </div>
      </aside>
    </section>

    <ContractorFormDialog
      v-model:visible="dialogVisible"
      :contractor="editedContractor"
      :courier-options="courierOptions"
      :saving="isSaving"
      @save="saveContractor"
    />

    <ContractorMapDialog
      v-model:visible="mapDialogVisible"
      :contractor="selectedContractor"
    />

    <ContextMenu ref="contextMenu" :model="contextMenuItems" class="contractors-context-menu">
      <template #item="{ item, props }">
        <a
          v-bind="props.action"
          class="contractors-context-menu__item"
          :class="{ 'is-danger': item.label === 'Usuń kontrahenta' }"
        >
          <Pencil v-if="item.label === 'Edytuj kontrahenta'" :size="15" />
          <Trash2 v-else :size="15" />
          <span>{{ item.label }}</span>
        </a>
      </template>
    </ContextMenu>
  </main>
</template>

<style scoped>
.contractors-admin {
  min-width: 0;
  min-height: 100vh;
  display: grid;
  align-content: start;
  gap: 20px;
  padding: 28px;
  background: var(--app-bg);
}

.contractors-admin__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.contractors-admin__header p {
  margin: 0 0 4px;
  color: var(--app-primary);
  font-size: 0.75rem;
  font-weight: 750;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.contractors-admin__header h1 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.7rem;
  letter-spacing: -0.035em;
}

.contractors-admin__header span {
  display: block;
  margin-top: 7px;
  color: var(--app-text-muted);
  font-size: 0.9rem;
}

.contractors-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.contractors-metrics article {
  min-height: 96px;
  display: grid;
  gap: 8px;
  align-content: center;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 16px;
  background: var(--app-surface);
}

.contractors-metrics svg {
  color: var(--app-primary);
}

.contractors-metrics span {
  color: #65738a;
  font-size: 0.8rem;
  font-weight: 750;
}

.contractors-metrics strong {
  color: var(--app-text-heading);
  font-size: 1.48rem;
}

.contractors-workspace {
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 440px;
  gap: 18px;
}

.contractors-list-panel,
.contractor-details {
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
}

.contractors-list-panel {
  min-height: 0;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  overflow: hidden;
  contain: size;
}

.contractors-toolbar {
  padding: 14px;
  border-bottom: 1px solid var(--app-border);
}

.contractors-search {
  position: relative;
  display: block;
}

.contractors-search svg {
  position: absolute;
  z-index: 1;
  top: 50%;
  left: 12px;
  transform: translateY(-50%);
  color: var(--app-text-muted);
}

.contractors-search :deep(.p-inputtext) {
  width: 100%;
  padding-left: 38px;
}

.contractors-grid {
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-content: start;
  align-items: start;
  gap: 14px;
  overflow: hidden auto;
  padding: 14px;
}

.contractor-card {
  min-width: 0;
  display: grid;
  gap: 16px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 14px;
  background: var(--app-surface);
  cursor: pointer;
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease,
    transform 0.16s ease;
}

.contractor-card:hover,
.contractor-card.is-selected {
  border-color: #bac9dd;
  box-shadow: 0 10px 24px rgba(31, 45, 61, 0.08);
}

.contractor-card.is-selected {
  box-shadow:
    inset 3px 0 0 var(--app-primary),
    0 10px 24px rgba(31, 45, 61, 0.08);
}

.contractor-card__header {
  min-width: 0;
  display: grid;
  grid-template-columns: 52px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
}

.contractor-card__logo {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
  color: var(--app-text-soft);
  font-weight: 850;
}

.contractor-card__logo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.contractor-card__logo :deep(.app-image__placeholder),
.contractor-details__logo :deep(.app-image__placeholder) {
  width: 100%;
  height: 100%;
}

.contractor-courier-badge {
  width: max-content;
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  border: 1px solid var(--courier-border);
  border-radius: var(--app-radius-pill);
  padding: 3px 9px;
  background: var(--courier-background);
  color: var(--courier-color);
  font-size: 0.74rem;
  font-weight: 850;
}

.contractor-card__title {
  min-width: 0;
  display: grid;
  gap: 7px;
}

.contractor-card__title h2 {
  margin: 0;
  overflow: hidden;
  color: var(--app-text-heading);
  font-size: 1rem;
  font-weight: 850;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contractor-card__details {
  display: grid;
  gap: 10px;
  margin: 0;
}

.contractor-card__details div {
  min-width: 0;
  display: grid;
  gap: 3px;
}

.contractor-card__details dt {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 800;
}

.contractor-card__details dd {
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--app-text);
  font-size: 0.88rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contractors-state {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
  font-weight: 700;
}

.contractor-details {
  display: grid;
  gap: 18px;
  align-content: start;
  padding: 16px;
}

.contractor-details__hero {
  display: grid;
  justify-items: start;
  gap: 10px;
}

.contractor-details__logo {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 10;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: var(--app-radius-md);
  background: var(--app-surface-muted);
  color: var(--app-text-soft);
  font-size: 1.3rem;
  font-weight: 850;
}

.contractor-details__logo :deep(img) {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.contractor-details__logo :deep(.app-image__placeholder) {
  position: absolute;
  inset: 0;
}

.contractor-details__hero h2 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 1.16rem;
}

.contractor-details__date {
  margin: 0;
  color: #6d7b91;
  font-size: 0.86rem;
}

.contractor-details__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin: 0;
}

.contractor-details__grid div,
.contractor-details__section {
  min-width: 0;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius-md);
  padding: 12px;
  background: var(--app-bg);
}

.contractor-details__grid dt {
  color: var(--app-text-muted);
  font-size: 0.74rem;
  font-weight: 800;
}

.contractor-details__grid dd {
  min-width: 0;
  margin: 5px 0 0;
  overflow-wrap: anywhere;
  color: var(--app-text-heading);
  font-weight: 750;
}

.contractor-details__section {
  display: grid;
  gap: 10px;
}

.contractor-details__section h3 {
  margin: 0;
  color: var(--app-text-heading);
  font-size: 0.92rem;
}

.contractor-address {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  color: #4f5f76;
  font-size: 0.86rem;
}

.contractor-address svg {
  flex: 0 0 auto;
  margin-top: 2px;
  color: var(--app-primary);
}

.contractor-details__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.contractor-details__empty {
  min-height: 320px;
  display: grid;
  place-items: center;
  align-content: center;
  gap: 10px;
  color: var(--app-text-muted);
}

.contractors-context-menu__item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.contractors-context-menu__item.is-danger {
  color: var(--app-danger);
}

@media (max-width: 1180px) {
  .contractors-workspace {
    grid-template-columns: 1fr;
  }

  .contractors-list-panel {
    display: block;
    contain: none;
  }

  .contractors-grid {
    overflow: visible;
  }
}

@media (max-width: 760px) {
  .contractors-admin {
    padding: 18px;
  }

  .contractors-admin__header {
    align-items: stretch;
    flex-direction: column;
  }

  .contractors-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .contractors-grid {
    grid-template-columns: 1fr;
  }
}
.contractors-metrics__accent { border-color: var(--color-primary-100) !important; background: linear-gradient(135deg, var(--color-primary-900), var(--color-primary-600)) !important; }
.contractors-metrics__accent svg, .contractors-metrics__accent span, .contractors-metrics__accent strong { color: var(--color-white); }
.contractors-metrics__accent span { color: color-mix(in srgb, var(--color-white) 74%, transparent); }
</style>
