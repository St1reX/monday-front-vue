<script setup lang="ts">
import AuthForm from '@/components/auth/AuthForm.vue'
import AuthShell from '@/components/auth/AuthShell.vue'

const metrics = [
  { value: '24/7', label: 'podgląd operacji' },
  { value: '8+', label: 'modułów produkcji' },
  { value: 'Live', label: 'statusy i komunikacja' },
]
</script>

<template>
  <AuthShell
    eyebrow="System zarządzania"
    title="Produkcja pod kontrolą"
    subtitle="Jedno miejsce dla zamówień, braków, magazynu i komunikacji między działami."
    panel-title="Logowanie"
    panel-text="Witaj ponownie"
    :metrics="metrics"
  >
    <AuthForm mode="login" />
  </AuthShell>
</template>
