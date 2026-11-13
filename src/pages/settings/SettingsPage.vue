<script setup lang="ts">
import { computed, ref } from 'vue'
import { Form, FormField, type FormSubmitEvent } from '@primevue/forms'
import { zodResolver } from '@primevue/forms/resolvers/zod'
import Button from 'primevue/button'
import InputPassword from 'primevue/inputpassword'
import Message from 'primevue/message'
import Tag from 'primevue/tag'
import { Building2, Camera, KeyRound, ShieldCheck, SlidersHorizontal, UserCircle } from '@lucide/vue'

import { authApiClient } from '@/api/auth/AuthApiClient'
import { ApiError } from '@/api/errors'
import { userSettingsApiClient } from '@/api/user-settings/UserSettingsApiClient'
import { useAppToast } from '@/composables/ui/feedback/useAppToast'
import { useAuthStore } from '@/stores/auth.store'
import { resolveBackendAssetUrl } from '@/utils/media/resolveBackendAssetUrl'
import AppImage from '@/components/common/AppImage.vue'
import { getInitial } from '@/utils/formatting/stringUtils'
import { changePasswordFormSchema, changePasswordSchema } from '@/types/auth/schemas/auth.schema'
import type { ChangePasswordFormInput } from '@/types/auth/views/auth.view.types'
import { avatarFileSchema } from '@/types/user-settings/schemas/userSettings.schema'

type DepartmentAccessItem = {
  id: string | number
  name: string
}

const authStore = useAuthStore()
const toast = useAppToast()
const avatarInput = ref<HTMLInputElement | null>(null)
const avatarPreviewUrl = ref<string | null>(null)
const avatarError = ref<string | null>(null)
const passwordMessage = ref<string | null>(null)
const isUploadingAvatar = ref(false)
const isChangingPassword = ref(false)

const user = computed(() => authStore.user)
const avatarImage = computed(
  () => avatarPreviewUrl.value ?? resolveBackendAssetUrl(user.value?.avatar),
)
const userInitial = computed(() => getInitial(user.value?.username))
const departmentItems = computed<DepartmentAccessItem[]>(() => {
  if (!user.value) {
    return []
  }

  return user.value.access.departments.map((department) => ({
    id: department.departmentId,
    name: department.departmentName,
  }))
})
const accessSummary = computed(() => {
  const departmentCount = user.value?.access.departments.length ?? 0
  const moduleCount = user.value?.access.modules.length ?? 0

  return `${departmentCount} działów · ${moduleCount} modułów`
})

const passwordInitialValues: ChangePasswordFormInput = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
}

function openAvatarPicker(): void {
  avatarInput.value?.click()
}

async function handleAvatarChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]

  avatarError.value = null

  if (!file) {
    return
  }

  const validationResult = avatarFileSchema.safeParse(file)

  if (!validationResult.success) {
    avatarError.value = validationResult.error.issues[0]?.message ?? 'Nieprawidłowy plik.'
    input.value = ''
    return
  }

  if (avatarPreviewUrl.value) {
    URL.revokeObjectURL(avatarPreviewUrl.value)
  }

  avatarPreviewUrl.value = URL.createObjectURL(file)
  isUploadingAvatar.value = true

  try {
    const response = await userSettingsApiClient.uploadAvatar(file)

    if (authStore.user) {
      authStore.setUser({
        ...authStore.user,
        avatar: response.avatarUrl,
      })
    }

    if (avatarPreviewUrl.value) {
      URL.revokeObjectURL(avatarPreviewUrl.value)
    }

    avatarPreviewUrl.value = null
    toast.success('Zdjęcie zapisane', 'Avatar profilu został zaktualizowany.')
  } catch (error) {
    if (avatarPreviewUrl.value) {
      URL.revokeObjectURL(avatarPreviewUrl.value)
    }

    avatarPreviewUrl.value = null
    avatarError.value = error instanceof ApiError ? error.message : 'Nie udało się wysłać zdjęcia.'
  } finally {
    isUploadingAvatar.value = false
    input.value = ''
  }
}

async function handlePasswordSubmit(event: FormSubmitEvent): Promise<void> {
  passwordMessage.value = null

  if (!event.valid || isChangingPassword.value) {
    return
  }

  const input = changePasswordSchema.parse(event.values as ChangePasswordFormInput)
  isChangingPassword.value = true

  try {
    await authApiClient.changePassword(input)
    passwordMessage.value = 'Hasło zostało zmienione pomyślnie.'
    toast.success('Hasło zmienione', 'Nowe hasło będzie wymagane przy kolejnym logowaniu.')
  } catch (error) {
    passwordMessage.value =
      error instanceof ApiError ? error.message : 'Nie udało się zmienić hasła.'
  } finally {
    isChangingPassword.value = false
  }
}
</script>

<template>
  <main class="settings-page">
    <section class="settings-page__hero">
      <div>
        <Tag class="settings-page__tag" value="Konto użytkownika" />
        <h1>Ustawienia konta</h1>
        <p>Zarządzaj profilem, bezpieczeństwem konta i preferencjami aplikacji.</p>
      </div>
    </section>

    <section class="settings-page__layout">
      <article class="settings-page__card">
        <header class="settings-page__card-header">
          <span>
            <UserCircle :size="22" />
          </span>
          <div>
            <h2>Profil</h2>
            <p>Podstawowe informacje o Twoim koncie.</p>
          </div>
        </header>

        <div class="settings-page__profile">
          <div class="settings-page__avatar-zone">
            <button
              class="settings-page__avatar-button"
              type="button"
              aria-label="Zmień zdjęcie profilowe"
              @click="openAvatarPicker"
            >
              <AppImage
                class="settings-page__avatar"
                :source="avatarImage"
                :alt="`Zdjęcie profilowe: ${user?.username ?? 'Użytkownik'}`"
                :fallback-text="userInitial"
                fit="cover"
              />
              <span class="settings-page__avatar-edit">
                <Camera :size="18" />
              </span>
            </button>
            <input
              ref="avatarInput"
              class="settings-page__file-input"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              @change="handleAvatarChange"
            />
            <Message v-if="avatarError" severity="error" size="small">
              {{ avatarError }}
            </Message>
            <Message v-else severity="secondary" size="small">
              JPG, PNG lub WEBP. Maksymalny rozmiar pliku: 2 MB.
            </Message>
            <Message v-if="isUploadingAvatar" severity="info" size="small">
              Wysyłanie zdjęcia...
            </Message>
          </div>

          <div class="settings-page__info-grid">
            <div>
              <span>Nazwa użytkownika</span>
              <strong>{{ user?.username ?? '-' }}</strong>
            </div>
            <div>
              <span>Działy</span>
              <div v-if="departmentItems.length" class="settings-page__department-list">
                <div
                  v-for="department in departmentItems"
                  :key="department.id"
                  class="settings-page__department-card"
                >
                  <span class="settings-page__department-icon">
                    <Building2 :size="18" />
                  </span>
                  <strong>{{ department.name }}</strong>
                </div>
              </div>
              <strong v-else>Brak przypisanych działów</strong>
            </div>
            <div>
              <span>Uprawnienia</span>
              <strong>{{ accessSummary }}</strong>
            </div>
          </div>
        </div>
      </article>

      <div class="settings-page__account-options">
        <article class="settings-page__card">
          <header class="settings-page__card-header">
            <span>
              <ShieldCheck :size="22" />
            </span>
            <div>
              <h2>Bezpieczeństwo</h2>
              <p>Zmień hasło do swojego konta.</p>
            </div>
          </header>

          <Form
            v-slot="$form"
            class="settings-page__form"
            :initial-values="passwordInitialValues"
            :resolver="zodResolver(changePasswordFormSchema)"
            :validate-on-value-update="true"
            :validate-on-blur="true"
            @submit="handlePasswordSubmit"
          >
            <Message v-if="passwordMessage" severity="info">
              {{ passwordMessage }}
            </Message>

            <FormField v-slot="$field" name="currentPassword" class="settings-page__field">
              <label for="currentPassword">Obecne hasło</label>
              <InputPassword
                id="currentPassword"
                v-bind="$field.props"
                autocomplete="current-password"
                :feedback="false"
                fluid
                placeholder="Wpisz obecne hasło"
                :invalid="$field.invalid"
              />
              <small v-if="$field.invalid">{{ $field.error?.message }}</small>
            </FormField>

            <div class="settings-page__form-grid">
              <FormField v-slot="$field" name="newPassword" class="settings-page__field">
                <label for="newPassword">Nowe hasło</label>
                <InputPassword
                  id="newPassword"
                  v-bind="$field.props"
                  autocomplete="new-password"
                  :feedback="false"
                  fluid
                  placeholder="Minimum 4 znaki"
                  :invalid="$field.invalid"
                />
                <small v-if="$field.invalid">{{ $field.error?.message }}</small>
              </FormField>

              <FormField v-slot="$field" name="confirmPassword" class="settings-page__field">
                <label for="confirmPassword">Potwierdź hasło</label>
                <InputPassword
                  id="confirmPassword"
                  v-bind="$field.props"
                  autocomplete="new-password"
                  :feedback="false"
                  fluid
                  placeholder="Powtórz nowe hasło"
                  :invalid="$field.invalid"
                />
                <small v-if="$field.invalid">{{ $field.error?.message }}</small>
              </FormField>
            </div>

            <div class="settings-page__actions">
              <Button
                type="submit"
                label="Zmień hasło"
                :loading="isChangingPassword"
                :disabled="!$form.valid || isChangingPassword"
              >
                <template #icon>
                  <KeyRound :size="17" />
                </template>
              </Button>
            </div>
          </Form>
        </article>

        <article class="settings-page__card">
          <header class="settings-page__card-header">
            <span>
              <SlidersHorizontal :size="22" />
            </span>
            <div>
              <h2>Preferencje</h2>
            </div>
          </header>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.settings-page {
  display: grid;
  gap: 22px;
}

.settings-page__hero {
  min-height: 220px;
  display: grid;
  align-items: end;
  padding: clamp(26px, 4vw, 44px);
  border: 1px solid color-mix(in srgb, var(--color-primary-900) 12%, transparent);
  border-radius: var(--app-radius-md);
  background:
    linear-gradient(
      115deg,
      color-mix(in srgb, var(--color-primary-900) 96%, transparent),
      color-mix(in srgb, var(--color-primary-900) 72%, transparent) 58%,
      color-mix(in srgb, var(--color-danger-500) 78%, transparent)
    ),
    radial-gradient(circle at 82% 15%, color-mix(in srgb, var(--color-white) 26%, transparent), transparent 22rem);
  color: var(--color-white);
  box-shadow: 0 24px 58px color-mix(in srgb, var(--color-primary-900) 18%, transparent);
}

.settings-page__tag {
  border: 1px solid color-mix(in srgb, var(--color-white) 22%, transparent);
  background: color-mix(in srgb, var(--color-white) 13%, transparent);
  color: var(--color-white);
}

.settings-page__hero h1 {
  margin: 18px 0 0;
  font-size: clamp(2rem, 4vw, 3.8rem);
  font-weight: 950;
  line-height: 1;
}

.settings-page__hero p {
  max-width: 620px;
  margin: 18px 0 0;
  color: color-mix(in srgb, var(--color-white) 74%, transparent);
  font-size: 1rem;
  font-weight: 650;
  line-height: 1.7;
}

.settings-page__layout {
  display: grid;
  grid-template-columns: minmax(320px, 0.9fr) minmax(0, 1.1fr);
  gap: 18px;
  align-items: start;
}

.settings-page__account-options {
  display: grid;
  gap: 18px;
}

.settings-page__card {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 18%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-surface);
  box-shadow: 0 18px 48px color-mix(in srgb, var(--app-primary) 8%, transparent);
}

.settings-page__card-header {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  padding: 22px;
  border-bottom: 1px solid color-mix(in srgb, var(--color-neutral-500) 14%, transparent);
  background: var(--app-bg);
}

.settings-page__card-header:only-child {
  align-items: center;
  border-bottom: 0;
}

.settings-page__card-header > span {
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border-radius: var(--app-radius-md);
  background: var(--app-primary-bg);
  color: var(--app-primary);
}

.settings-page__card-header h2,
.settings-page__card-header p {
  margin: 0;
}

.settings-page__card-header h2 {
  color: var(--app-text);
  font-size: 1.08rem;
  font-weight: 950;
}

.settings-page__card-header p {
  margin-top: 4px;
  color: var(--app-text-muted);
  font-size: 0.88rem;
  font-weight: 650;
  line-height: 1.5;
}

.settings-page__profile,
.settings-page__form {
  padding: 22px;
}

.settings-page__profile {
  display: grid;
  gap: 22px;
  justify-items: center;
}

.settings-page__avatar-zone {
  display: grid;
  justify-items: center;
  gap: 12px;
  text-align: center;
}

.settings-page__avatar-button {
  position: relative;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.settings-page__avatar {
  width: 132px;
  height: 132px;
  overflow: hidden;
  border-radius: 50%;
  border: 5px solid var(--color-white);
  --app-image-fallback-background: transparent;
  --app-image-fallback-color: var(--app-text-soft);
  font-size: 3rem;
  font-weight: 950;
  box-shadow: 0 18px 38px color-mix(in srgb, var(--color-primary-900) 18%, transparent);
}

.settings-page__avatar-edit {
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 20%, transparent);
  border-radius: var(--app-radius-pill);
  background: var(--app-surface);
  color: var(--app-primary);
  box-shadow: 0 10px 22px color-mix(in srgb, var(--color-primary-900) 18%, transparent);
}

.settings-page__file-input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}

.settings-page__info-grid {
  width: 100%;
  display: grid;
  gap: 10px;
}

.settings-page__info-grid > div {
  display: grid;
  gap: 5px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--color-neutral-500) 16%, transparent);
  border-radius: var(--app-radius-md);
  background: var(--app-bg);
}

.settings-page__info-grid > div > span {
  color: var(--app-text-muted);
  font-size: 0.72rem;
  font-weight: 900;
  text-transform: uppercase;
}

.settings-page__info-grid strong {
  color: var(--app-text);
  font-size: 0.98rem;
  font-weight: 900;
  overflow-wrap: anywhere;
}

.settings-page__department-list {
  display: grid;
  gap: 9px;
}

.settings-page__department-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 9px 10px;
  border: 1px solid color-mix(in srgb, var(--color-primary-900) 16%, transparent);
  border-radius: var(--app-radius-md);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--app-primary) 6%, transparent), color-mix(in srgb, var(--app-surface) 92%, transparent)), var(--app-surface);
  box-shadow: 0 10px 22px color-mix(in srgb, var(--color-primary-900) 6%, transparent);
}

.settings-page__department-icon {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: var(--app-radius-md);
  background: var(--app-primary);
  color: var(--app-on-primary);
  box-shadow: 0 10px 18px color-mix(in srgb, var(--color-primary-900) 16%, transparent);
}

.settings-page__department-card strong {
  min-width: 0;
  color: var(--app-text);
  font-size: 0.9rem;
  font-weight: 900;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.settings-page__department-card :deep(.p-tag) {
  justify-self: end;
  font-size: 0.68rem;
  font-weight: 900;
}

.settings-page__form {
  display: grid;
  gap: 18px;
}

.settings-page__form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.settings-page__field {
  display: grid;
  gap: 8px;
}

.settings-page__field label {
  color: var(--app-text-soft);
  font-size: 0.84rem;
  font-weight: 850;
}

.settings-page__field small {
  min-height: 18px;
  color: var(--app-danger-strong);
  font-size: 0.78rem;
  font-weight: 700;
}

.settings-page__actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
}

@media (max-width: 920px) {
  .settings-page__layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 620px) {
  .settings-page__form-grid {
    grid-template-columns: 1fr;
  }

  .settings-page__actions {
    justify-content: stretch;
  }

  .settings-page__actions :deep(.p-button) {
    width: 100%;
  }
}
</style>
