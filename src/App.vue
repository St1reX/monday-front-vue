<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import Toast from 'primevue/toast'

import AppLayout from '@/layouts/AppLayout.vue'

const route = useRoute()
const usesAppLayout = computed(() => route.meta.layout !== 'blank')
</script>

<template>
  <Toast />
  <AppLayout v-if="usesAppLayout">
    <RouterView />
  </AppLayout>
  <RouterView v-else />
</template>
