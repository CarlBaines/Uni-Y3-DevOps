<script setup lang="ts">
import { onMounted } from 'vue';
import DeviceCard from '@/components/DeviceCard.vue';
import { useDevices } from '@/composables/use-devices';

const { devices, loading, error, fetchDevices } = useDevices();

onMounted(() => {
  void fetchDevices();
});
</script>

<template>
  <section class="page">
    <header class="page__header">
      <div>
        <p class="eyebrow">Campus equipment</p>
        <h1>Campus Device Loan Management</h1>
        <p>Browse devices available for student loans.</p>
      </div>
      <button @click="fetchDevices" :disabled="loading">
        {{ loading ? 'Refreshing…' : 'Refresh' }}
      </button>
      <!-- <button @click="reserveDevices" disabled="loading">
        {{ loading ? 'Reserving…' : 'Reserve' }}
      </button> -->
    </header>

    <div v-if="loading" class="state">Loading devices…</div>
    <div v-else-if="error" class="state state--error" role="alert">
      {{ error }}
    </div>
    <p v-else-if="devices.length === 0" class="state">
      No devices are currently available.
    </p>
    <ul v-else class="grid" role="list">
      <li v-for="device in devices" :key="device.id">
        <DeviceCard :device="device" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 3rem 1rem;
}
.page__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2rem;
}
.eyebrow {
  margin: 0;
  color: #0f766e;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-size: 0.8rem;
}
h1 {
  margin: 0.35rem 0;
  color: #0f4c81;
}
.page__header p:last-child {
  margin: 0;
  color: #64748b;
}
button {
  padding: 0.65rem 1rem;
  border: 0;
  border-radius: 0.5rem;
  background: #0f4c81;
  color: white;
  font-weight: 700;
  cursor: pointer;
}
button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
  padding: 0;
  list-style: none;
}
.state {
  color: #334155;
}
.state--error {
  color: #b91c1c;
}
</style>
