<script setup lang="ts">
import { TODO_PRIORITIES, type TodoPriority } from '@/constants/todo-list/todoPriority'

defineProps<{ priority: TodoPriority }>()
</script>

<template>
  <span class="todo-priority" :style="{ '--priority-color': TODO_PRIORITIES[priority].color }">
    {{ TODO_PRIORITIES[priority].label }}
  </span>
</template>

<style scoped>
.todo-priority {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 10px;
  border-radius: var(--app-radius-pill);
  background: var(--priority-color);
  color: var(--color-white);
  font-size: 0.72rem;
  font-weight: 700;
  line-height: 1.4;
  white-space: nowrap;
}
</style>
