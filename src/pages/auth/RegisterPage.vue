<script setup lang="ts">
import AuthForm from '@/components/auth/AuthForm.vue'
import AuthShell from '@/components/auth/AuthShell.vue'

const metrics = [
  { value: 'Role', label: 'dostęp po akceptacji' },
  { value: 'Działy', label: 'uprawnienia per obszar' },
  { value: 'Start', label: 'konto gotowe od razu' },
]
</script>

<template>
  <AuthShell
    eyebrow="Nowy dostęp"
    title="Dołącz do systemu"
    subtitle="Utwórz konto, a administrator przypisze Ci odpowiednie działy i moduły."
    panel-title="Rejestracja"
    panel-text="Utwórz konto"
    :metrics="metrics"
  >
    <AuthForm mode="register" />
  </AuthShell>
</template>
