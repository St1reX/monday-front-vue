<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute, RouterLink } from 'vue-router'
import { Form, FormField, type FormSubmitEvent } from '@primevue/forms'
import { zodResolver } from '@primevue/forms/resolvers/zod'
import Button from 'primevue/button'
import InputPassword from 'primevue/inputpassword'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'

import { authApiClient } from '@/api/auth/AuthApiClient'
import { ApiError } from '@/api/errors'
import { useAuthStore } from '@/stores/auth.store'
import { authCredentialsSchema, registerFormSchema } from '@/types/auth/schemas/auth.schema'
import type { LoginInput } from '@/types/auth/requests/auth.request.types'
import type { RegisterFormInput } from '@/types/auth/views/auth.view.types'

type AuthMode = 'login' | 'register'

const props = defineProps<{
  mode: AuthMode
}>()

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const isSubmitting = ref(false)
const formError = ref<string | null>(null)

const isRegister = computed(() => props.mode === 'register')
const resolver = computed(() =>
  zodResolver(isRegister.value ? registerFormSchema : authCredentialsSchema),
)
const submitLabel = computed(() => (isRegister.value ? 'Utwórz konto' : 'Zaloguj się'))
const loadingLabel = computed(() => (isRegister.value ? 'Tworzenie konta' : 'Logowanie'))
const redirectPath = computed(() =>
  typeof route.query.redirect === 'string' ? route.query.redirect : '/',
)
const introductionRedirectPath = computed(() =>
  redirectPath.value === '/intro' ? '/' : redirectPath.value,
)

const initialValues = {
  username: '',
  password: '',
  confirmPassword: '',
}

async function handleSubmit(event: FormSubmitEvent): Promise<void> {
  if (!event.valid || isSubmitting.value) {
    return
  }

  isSubmitting.value = true
  formError.value = null

  try {
    const response = isRegister.value
      ? await authApiClient.register(toRegisterInput(event.values as RegisterFormInput))
      : await authApiClient.login(event.values as LoginInput)

    authStore.setUser(response.user)
    await router.push({
      path: '/intro',
      query: { redirect: introductionRedirectPath.value },
    })
  } catch (error) {
    formError.value = error instanceof ApiError ? error.message : 'Nie udało się wykonać akcji.'
  } finally {
    isSubmitting.value = false
  }
}

function toRegisterInput(values: RegisterFormInput): LoginInput {
  return {
    username: values.username,
    password: values.password,
  }
}
</script>

<template>
  <Form
    v-slot="$form"
    class="auth-form"
    :initial-values="initialValues"
    :resolver="resolver"
    :validate-on-value-update="true"
    :validate-on-blur="true"
    @submit="handleSubmit"
  >
    <Message v-if="formError" severity="error" class="auth-form__message">
      {{ formError }}
    </Message>

    <FormField v-slot="$field" name="username" class="auth-form__field">
      <label for="username">Login</label>
      <InputText
        id="username"
        v-bind="$field.props"
        autocomplete="username"
        class="auth-form__control"
        fluid
        placeholder="Wpisz login"
        :invalid="$field.invalid"
      />
      <small v-if="$field.invalid">{{ $field.error?.message }}</small>
    </FormField>

    <FormField v-slot="$field" name="password" class="auth-form__field">
      <label for="password">Hasło</label>
      <InputPassword
        id="password"
        v-bind="$field.props"
        :autocomplete="isRegister ? 'new-password' : 'current-password'"
        class="auth-form__control"
        fluid
        :mask="true"
        placeholder="Wpisz hasło"
        :invalid="$field.invalid"
      />
      <small v-if="$field.invalid">{{ $field.error?.message }}</small>
    </FormField>

    <FormField v-if="isRegister" v-slot="$field" name="confirmPassword" class="auth-form__field">
      <label for="confirmPassword">Potwierdź hasło</label>
      <InputPassword
        id="confirmPassword"
        v-bind="$field.props"
        autocomplete="new-password"
        class="auth-form__control"
        fluid
        :mask="true"
        placeholder="Powtórz hasło"
        :invalid="$field.invalid"
      />
      <small v-if="$field.invalid">{{ $field.error?.message }}</small>
    </FormField>

    <Button
      class="auth-form__submit"
      type="submit"
      :label="isSubmitting ? loadingLabel : submitLabel"
      :loading="isSubmitting"
      :disabled="isSubmitting || !$form.valid"
    />

    <p class="auth-form__switch">
      <template v-if="isRegister">
        Masz już konto?
        <RouterLink to="/login">Zaloguj się</RouterLink>
      </template>
      <template v-else>
        Nie masz konta?
        <RouterLink to="/register">Zarejestruj się</RouterLink>
      </template>
    </p>
  </Form>
</template>

<style scoped>
.auth-form {
  display: grid;
  gap: 18px;
}

.auth-form__message {
  margin: 0;
}

.auth-form__field {
  display: grid;
  gap: 8px;
}

.auth-form__field label {
  color: var(--app-text-soft);
  font-size: 0.84rem;
  font-weight: 800;
}

.auth-form__field small {
  min-height: 18px;
  color: var(--app-danger-strong);
  font-size: 0.78rem;
  font-weight: 700;
}

.auth-form__control {
  min-height: 48px;
}

.auth-form__submit {
  width: 100%;
  min-height: 52px;
  margin-top: 4px;
  border: 0;
  border-radius: var(--app-radius-md);
  background: linear-gradient(
    135deg,
    var(--color-primary-950),
    var(--color-primary-900) 52%,
    var(--color-danger-500)
  );
  color: var(--color-white);
  font-weight: 900;
  box-shadow: 0 16px 34px color-mix(in srgb, var(--color-primary-900) 28%, transparent);
}

.auth-form__switch {
  margin: 0;
  color: var(--app-text-muted);
  font-size: 0.9rem;
  font-weight: 650;
  text-align: center;
}

.auth-form__switch a {
  color: var(--app-primary);
  font-weight: 900;
  text-decoration: none;
}

.auth-form__switch a:hover {
  color: var(--app-primary-hover);
}
</style>
