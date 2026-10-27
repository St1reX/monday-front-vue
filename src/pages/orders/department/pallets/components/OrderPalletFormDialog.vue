<script setup lang="ts">
import { ref, watch } from 'vue'
import { FilePlus2, Import, PackagePlus } from '@lucide/vue'
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import InputNumber from 'primevue/inputnumber'
import Message from 'primevue/message'
import Select from 'primevue/select'

import type { PalletType } from '@/constants/pallets/pallets.const'
import type { PalletForm } from '../composables/useOrderPalletsPage'

type Option<TValue> = {
  label: string
  value: TValue
}

const visible = defineModel<boolean>('visible', { required: true })

const props = defineProps<{
  error: string | null
  form: PalletForm
  importablePalletOptions: Array<Option<number>>
  importPalletId: number | null
  isLoadingImportablePallets: boolean
  isLoadingPalletOwners: boolean
  isSaving: boolean
  palletOwnerOptions: Array<Option<number>>
  typeOptions: Array<Option<PalletType>>
}>()

const emit = defineEmits<{
  importPallet: []
  'load-importable-pallets': []
  'load-pallet-owners': []
  'update:importPalletId': [value: number | null]
  save: []
}>()

const mode = ref<'new' | 'import'>('new')

const selectMode = (nextMode: typeof mode.value) => {
  mode.value = nextMode

  if (nextMode === 'import') emit('load-importable-pallets')
}

watch(visible, (isVisible) => {
  if (isVisible) mode.value = 'new'
})
</script>

<template>
  <Dialog
    v-model:visible="visible"
    modal
    maximized
    :draggable="false"
    class="order-pallet-form-dialog"
  >
    <template #header>
      <div class="order-pallet-form-dialog__header">
        <span><PackagePlus :size="22" /></span>
        <div>
          <strong>{{ form.id ? 'Edytuj paletę' : 'Dodaj paletę' }}</strong>
          <small>Utwórz nową paletę albo przypisz gotową z magazynu.</small>
        </div>
      </div>
    </template>

    <div v-if="!form.id" class="order-pallet-form-dialog__mode-switch">
      <button
        type="button"
        :class="['order-pallet-form-dialog__mode', { 'is-active': mode === 'new' }]"
        @click="selectMode('new')"
      >
        <FilePlus2 :size="19" />
        <span>
          <strong>Nowa paleta</strong>
          <small>Dodaj i uzupełnij jej parametry.</small>
        </span>
      </button>
      <button
        type="button"
        :class="['order-pallet-form-dialog__mode', { 'is-active': mode === 'import' }]"
        @click="selectMode('import')"
      >
        <Import :size="19" />
        <span>
          <strong>Importuj paletę</strong>
          <small>Przypisz gotową paletę z magazynu.</small>
        </span>
      </button>
    </div>

    <form
      v-if="mode === 'new' || form.id"
      class="order-pallet-form-dialog__form"
      @submit.prevent="emit('save')"
    >
      <Message v-if="error" severity="error">{{ error }}</Message>
      <label v-if="!form.id">
        <span>Właściciel palety</span>
        <Select
          v-model="form.ownerUserId"
          :options="palletOwnerOptions"
          option-label="label"
          option-value="value"
          placeholder="Wybierz właściciela"
          :loading="isLoadingPalletOwners"
          :disabled="isLoadingPalletOwners || palletOwnerOptions.length === 0"
          @show="emit('load-pallet-owners')"
        />
        <small v-if="!isLoadingPalletOwners && palletOwnerOptions.length === 0">
          Brak użytkowników z dostępem do tego działu.
        </small>
      </label>
      <label>
        <span>Typ</span>
        <Select
          v-model="form.type"
          :options="typeOptions"
          option-label="label"
          option-value="value"
        />
      </label>
      <label>
        <span>Dodatkowa waga</span>
        <InputNumber v-model="form.extraWeight" :min="0" suffix=" kg" />
      </label>
      <label>
        <span>Waga ręczna</span>
        <InputNumber v-model="form.manualWeightKg" :min="0" suffix=" kg" />
      </label>
      <div class="order-pallet-form-dialog__actions">
        <Button
          type="button"
          label="Anuluj"
          class="order-pallet-form-dialog__secondary-action"
          severity="secondary"
          outlined
          @click="visible = false"
        />
        <Button
          type="submit"
          label="Zapisz"
          :disabled="!form.id && !form.ownerUserId"
          :loading="isSaving"
        />
      </div>
    </form>

    <section v-else class="order-pallet-form-dialog__import">
      <Message v-if="error" severity="error">{{ error }}</Message>
      <div class="order-pallet-form-dialog__import-intro">
        <span><Import :size="20" /></span>
        <div>
          <strong>Wybierz paletę do przypisania</strong>
          <p>Import nie kopiuje danych. Wybrana paleta zostanie przypisana do tego zamówienia.</p>
        </div>
      </div>

      <div class="order-pallet-form-dialog__import-controls">
        <Select
          :model-value="props.importPalletId"
          :options="props.importablePalletOptions"
          option-label="label"
          option-value="value"
          placeholder="Wybierz paletę"
          append-to="body"
          :disabled="props.isLoadingImportablePallets"
          @update:model-value="emit('update:importPalletId', $event)"
        />
        <Button
          type="button"
          label="Odśwież listę"
          class="order-pallet-form-dialog__secondary-action"
          severity="secondary"
          outlined
          @click="emit('load-importable-pallets')"
        />
      </div>
      <p v-if="props.isLoadingImportablePallets" class="order-pallet-form-dialog__import-loading">
        Pobieram listę dostępnych palet...
      </p>
      <p
        v-else-if="props.importablePalletOptions.length === 0"
        class="order-pallet-form-dialog__import-empty"
      >
        Brak palet dostępnych do importu. Odśwież listę, aby sprawdzić ponownie.
      </p>

      <div class="order-pallet-form-dialog__actions">
        <Button
          type="button"
          label="Anuluj"
          class="order-pallet-form-dialog__secondary-action"
          severity="secondary"
          outlined
          @click="visible = false"
        />
        <Button
          type="button"
          label="Importuj paletę"
          :disabled="!props.importPalletId"
          :loading="props.isSaving"
          @click="emit('importPallet')"
        />
      </div>
    </section>
  </Dialog>
</template>

<style scoped>
:global(.order-pallet-form-dialog .p-dialog-content) {
  overflow: hidden auto;
}

.order-pallet-form-dialog__header,
.order-pallet-form-dialog__mode,
.order-pallet-form-dialog__import-intro {
  display: flex;
  align-items: center;
}

.order-pallet-form-dialog__header {
  gap: 10px;
}

.order-pallet-form-dialog__header > span,
.order-pallet-form-dialog__import-intro > span {
  display: grid;
  place-items: center;
  color: var(--app-primary);
}

.order-pallet-form-dialog__header div {
  display: grid;
  gap: 3px;
}

.order-pallet-form-dialog__header strong {
  color: var(--app-text);
  font-size: 1.05rem;
  font-weight: 950;
}

.order-pallet-form-dialog__header small,
.order-pallet-form-dialog__mode small,
.order-pallet-form-dialog__import-intro p {
  color: var(--app-text-muted);
}

.order-pallet-form-dialog__mode-switch {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 18px;
}

.order-pallet-form-dialog__mode {
  gap: 10px;
  padding: 14px;
  border: 1px solid var(--app-border);
  border-radius: var(--app-radius);
  background: var(--color-white);
  color: var(--app-text-muted);
  text-align: left;
  cursor: pointer;
}

.order-pallet-form-dialog__mode.is-active {
  border-color: var(--app-primary);
  background: var(--color-primary-50);
  color: var(--app-primary);
}

.order-pallet-form-dialog__mode span {
  display: grid;
  gap: 3px;
}

.order-pallet-form-dialog__mode strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-form-dialog__form {
  display: grid;
  gap: 13px;
}

.order-pallet-form-dialog__form label {
  display: grid;
  gap: 6px;
}

.order-pallet-form-dialog__form label span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 950;
  text-transform: uppercase;
}

.order-pallet-form-dialog__form label small {
  color: var(--app-text-muted);
  font-size: 0.78rem;
  font-weight: 700;
}

.order-pallet-form-dialog__actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.order-pallet-form-dialog__import {
  display: grid;
  gap: 16px;
  min-height: 270px;
  padding: 18px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius);
  background: var(--color-neutral-50);
}

.order-pallet-form-dialog__import-intro {
  align-items: flex-start;
  gap: 10px;
}

.order-pallet-form-dialog__import-intro div {
  display: grid;
  gap: 4px;
}

.order-pallet-form-dialog__import-intro strong {
  color: var(--app-text);
  font-weight: 950;
}

.order-pallet-form-dialog__import-intro p,
.order-pallet-form-dialog__import-empty,
.order-pallet-form-dialog__import-loading {
  margin: 0;
  line-height: 1.4;
}

.order-pallet-form-dialog__import-controls {
  display: grid;
  align-items: start;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
}

.order-pallet-form-dialog__import-controls :deep(.p-select) {
  width: 100%;
}

.order-pallet-form-dialog__import-empty,
.order-pallet-form-dialog__import-loading {
  min-height: 40px;
}

.order-pallet-form-dialog__import-empty {
  padding: 10px 12px;
  border: 1px dashed var(--app-border);
  border-radius: var(--app-radius);
  color: var(--app-text-muted);
  font-size: 0.86rem;
  font-weight: 750;
}

.order-pallet-form-dialog__import-loading {
  color: var(--app-text);
  font-size: 0.86rem;
  font-weight: 800;
}

.order-pallet-form-dialog__secondary-action:not(:disabled) {
  border-color: var(--app-border);
  color: var(--app-text);
  opacity: 1;
}

@media (max-width: 620px) {
  .order-pallet-form-dialog__mode-switch,
  .order-pallet-form-dialog__import-controls {
    grid-template-columns: 1fr;
  }
}
</style>
