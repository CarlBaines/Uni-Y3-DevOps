import type { InjectionKey } from 'vue';
import type { ReservationService } from '../app/reservation-service';

export const RESERVATIONS_KEY: InjectionKey<ReservationService> =
  Symbol('reservations');
