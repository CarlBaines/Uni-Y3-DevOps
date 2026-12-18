<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DeviceCard from '@/components/DeviceCard.vue';
import { useAuth } from '@/composables/use-auth';
import { useDevices } from '@/composables/use-devices';
import { useReservations } from '@/composables/use-reservations';
import type { Reservation } from '@/domain/reservation';
import type { ReservationStatus } from '@/app/reservation-service';

const auth = useAuth();
const { devices, loading, error, fetchDevices } = useDevices();
const {
  reservations,
  availability,
  loading: reservationsLoading,
  error: reservationsError,
  fetchReservations,
  fetchAvailability,
  createReservation,
  updateReservationStatus,
} = useReservations();
const reservationNotice = ref<string | null>(null);

const canViewAvailability = computed(
  () =>
    auth.isAuthenticated.value &&
    (auth.role.value === 'student' || auth.role.value === 'staff'),
);
const displayedDevices = computed(() =>
  devices.value.map((device) => ({
    ...device,
    quantity: canViewAvailability.value
      ? (availability.value[device.id] ?? null)
      : null,
  })),
);

async function refresh(): Promise<void> {
  const tasks = [fetchDevices()];
  if (canViewAvailability.value) {
    tasks.push(fetchReservations(), fetchAvailability());
  }
  await Promise.all(tasks);
}

async function reserve(deviceId: string): Promise<void> {
  if (auth.role.value !== 'student') {
    reservationNotice.value = 'Only students can reserve devices.';
    return;
  }
  reservationNotice.value = null;
  await createReservation(deviceId);
}

async function updateStatus(
  reservation: Reservation,
  status: ReservationStatus,
): Promise<void> {
  await updateReservationStatus(reservation.id, status);
}

watch(
  () => [
    auth.isLoading.value,
    auth.isAuthenticated.value,
    auth.role.value,
    auth.userId.value,
  ],
  ([isLoading]) => {
    if (!isLoading) void refresh();
  },
  { immediate: true },
);
</script>

<template>
  <section class="page">
    <header class="page__header">
      <div>
        <p class="eyebrow">Campus equipment</p>
        <h1>Campus Device Loan Management</h1>
        <p>Browse devices available for student loans.</p>
      </div>
      <button @click="refresh" :disabled="loading || reservationsLoading">
        {{ loading || reservationsLoading ? 'Refreshing…' : 'Refresh' }}
      </button>
    </header>

    <p
      v-if="auth.isAuthenticated.value && auth.role.value === 'unassigned'"
      class="state state--error"
      role="alert"
    >
      The configured Student or Staff role claim was not found in your ID token.
      Check the Auth0 Action that adds the namespaced role claim, or contact an
      administrator.
    </p>

    <div v-if="loading" class="state">Loading devices…</div>
    <div v-else-if="error" class="state state--error" role="alert">
      {{ error }}
    </div>
    <p v-else-if="devices.length === 0" class="state">
      No devices are currently available.
    </p>
    <ul v-else class="grid" role="list">
      <li v-for="device in displayedDevices" :key="device.id">
        <DeviceCard :device="device" />
        <button
          v-if="auth.isAuthenticated.value && auth.role.value === 'student'"
          class="reserve-button"
          :disabled="reservationsLoading || device.quantity === 0"
          @click="reserve(device.id)"
        >
          Reserve for me
        </button>
      </li>
    </ul>

    <p v-if="reservationNotice" class="state state--error" role="alert">
      {{ reservationNotice }}
    </p>
    <p v-if="reservationsError" class="state state--error" role="alert">
      {{ reservationsError }}
    </p>

    <section
      v-if="
        auth.isAuthenticated.value &&
        (auth.role.value === 'student' || auth.role.value === 'staff')
      "
      class="reservations"
      aria-labelledby="reservations-heading"
    >
      <h2 id="reservations-heading">
        {{
          auth.role.value === 'staff' ? 'All Reservations' : 'My Reservations'
        }}
      </h2>
      <p v-if="reservationsLoading">Loading reservations…</p>
      <p v-else-if="reservations.length === 0">No reservations found.</p>
      <ul v-else>
        <li v-for="reservation in reservations" :key="reservation.id">
          <strong>{{ reservation.deviceName }}</strong>
          <span>
            {{ reservation.startDate.toLocaleDateString() }} –
            {{ reservation.endDate.toLocaleDateString() }}
          </span>
          <span v-if="reservation.returnedAt">
            Returned {{ reservation.returnedAt.toLocaleString() }}
          </span>
          <span v-else-if="reservation.collectedAt">
            Collected {{ reservation.collectedAt.toLocaleString() }}
          </span>
          <span v-else>Awaiting collection</span>
          <span v-if="auth.role.value === 'staff'">
            Student: {{ reservation.studentId }}
          </span>
          <button
            v-if="
              auth.role.value === 'staff' &&
              !reservation.collectedAt &&
              !reservation.returnedAt
            "
            :disabled="reservationsLoading"
            @click="updateStatus(reservation, 'collected')"
          >
            Mark collected
          </button>
          <button
            v-else-if="
              auth.role.value === 'staff' &&
              reservation.collectedAt &&
              !reservation.returnedAt
            "
            :disabled="reservationsLoading"
            @click="updateStatus(reservation, 'returned')"
          >
            Mark returned
          </button>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 2rem 1rem 3rem;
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
.grid li {
  min-width: 0;
}
.reserve-button {
  margin-top: 0.5rem;
}
.state {
  color: #334155;
}
.state--error {
  color: #b91c1c;
}
.reservations {
  margin-top: 2.5rem;
}
.reservations ul {
  padding: 0;
  list-style: none;
}
.reservations li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
  padding: 0.8rem 0;
  border-bottom: 1px solid #dbe3ec;
}
</style>
