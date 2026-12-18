<script setup lang="ts">
import type { Device } from '@/domain/device';

defineProps<{ device: Device }>();
</script>

<template>
  <article class="card">
    <header class="card__header">
      <div>
        <h2>{{ device.name }}</h2>
        <p>{{ device.brand }} {{ device.model }}</p>
      </div>
      <span
        class="availability"
        :class="{ unavailable: device.quantity === 0 }"
      >
        {{ device.quantity === null ? '' : `${device.quantity} available` }}
      </span>
    </header>
    <p class="description">{{ device.description }}</p>
    <footer>
      <span>{{ device.category }}</span>
      <span>{{ device.id }}</span>
    </footer>
  </article>
</template>

<style scoped>
.card {
  border: 1px solid #dbe3ec;
  border-radius: 0.75rem;
  padding: 1.25rem;
  background: white;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.06);
}
.card__header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
}
h2 {
  margin: 0;
  color: #0f4c81;
}
.card p {
  margin: 0.35rem 0 0;
  color: #64748b;
}
.description {
  line-height: 1.5;
  min-height: 3rem;
}
.availability {
  color: #166534;
  font-weight: 700;
  white-space: nowrap;
}
.availability.unavailable {
  color: #b91c1c;
}
footer {
  display: flex;
  justify-content: space-between;
  margin-top: 1rem;
  color: #64748b;
  font-size: 0.875rem;
}
</style>
