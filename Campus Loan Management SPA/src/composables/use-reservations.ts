import { inject, ref } from 'vue';
import type { Ref } from 'vue';
import type { Reservation } from '../domain/reservation';
import { RESERVATIONS_KEY } from './reservations-key';
import type { ReservationStatus } from '../app/reservation-service';

export type UseReservations = {
  readonly reservations: Ref<readonly Reservation[]>;
  readonly availability: Ref<Readonly<Record<string, number>>>;
  readonly loading: Ref<boolean>;
  readonly error: Ref<string | null>;
  readonly fetchReservations: () => Promise<void>;
  readonly createReservation: (
    deviceId: string,
  ) => Promise<void>;
  readonly updateReservationStatus: (
    reservationId: string,
    status: ReservationStatus,
  ) => Promise<void>;
  readonly fetchAvailability: () => Promise<void>;
};

export function useReservations(): UseReservations {
  const service = inject(RESERVATIONS_KEY);
  if (!service) throw new Error('Reservation dependencies were not provided');

  const reservations = ref<readonly Reservation[]>([]);
  const availability = ref<Readonly<Record<string, number>>>({});
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchReservations = async (): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      reservations.value = await service.listReservations();
    } catch (requestError) {
      console.error('Reservation list request failed.', requestError);
      error.value =
        requestError instanceof Error
          ? requestError.message
          : 'Reservations could not be loaded.';
    } finally {
      loading.value = false;
    }
  };

  const createReservation = async (
    deviceId: string,
  ): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      await service.createReservation(deviceId);
      reservations.value = await service.listReservations();
      await fetchAvailability();
    } catch (requestError) {
      console.error('Reservation request failed.', requestError);
      error.value =
        requestError instanceof Error
          ? requestError.message
          : 'Reservation could not be created.';
    } finally {
      loading.value = false;
    }
  };

  const fetchAvailability = async (): Promise<void> => {
    availability.value = {};
    try {
      const items = await service.listAvailability();
      availability.value = Object.fromEntries(
        items.map(({ deviceId, quantity }) => [deviceId, quantity]),
      );
    } catch (requestError) {
      console.error('Device availability request failed.', requestError);
      error.value =
        requestError instanceof Error
          ? requestError.message
          : 'Device availability could not be loaded.';
    }
  };

  const updateReservationStatus = async (
    reservationId: string,
    status: ReservationStatus,
  ): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      await service.updateReservationStatus(reservationId, status);
      reservations.value = await service.listReservations();
      await fetchAvailability();
    } catch (requestError) {
      console.error('Reservation status update failed.', requestError);
      error.value =
        requestError instanceof Error
          ? requestError.message
          : 'Reservation status could not be updated.';
    } finally {
      loading.value = false;
    }
  };

  return {
    reservations,
    availability,
    loading,
    error,
    fetchReservations,
    fetchAvailability,
    createReservation,
    updateReservationStatus,
  };
}
