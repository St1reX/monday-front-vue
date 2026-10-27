<script setup lang="ts">
import { Boxes } from '@lucide/vue'
import Button from 'primevue/button'
import InputNumber from 'primevue/inputnumber'
import type { Container } from '@/types/products/responses/products.response.types'
defineProps<{ containers: Container[]; quantities: Record<number, number | null> }>()
const emit = defineEmits<{ back: []; next: [] }>()
</script>
<template>
  <div class="step-panel">
    <div class="step-heading">
      <Boxes :size="18" />
      <div>
        <h3>Jednostki dodatkowe</h3>
        <p>Podaj liczbę sztuk produktu w danej jednostce. Ten krok jest opcjonalny.</p>
      </div>
    </div>
    <div v-if="containers.length" class="container-list">
      <label v-for="container in containers" :key="container.id" class="container-list__item"
        ><span>{{ container.name }}</span
        ><InputNumber
          v-model="quantities[container.id]"
          :min="1"
          :use-grouping="false"
          placeholder="Liczba sztuk"
      /></label>
    </div>
    <p v-else class="empty-containers">Brak zdefiniowanych jednostek dodatkowych.</p>
    <div class="step-actions">
      <Button
        type="button"
        label="Wstecz"
        severity="secondary"
        outlined
        @click="emit('back')"
      /><Button type="button" label="Dalej" @click="emit('next')" />
    </div>
  </div>
</template>
