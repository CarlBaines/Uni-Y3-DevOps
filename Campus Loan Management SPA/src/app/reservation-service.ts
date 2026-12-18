import type { Reservation } from '../domain/reservation';

export type ReservationStatus = 'collected' | 'returned';

export type DeviceAvailability = {
  readonly deviceId: string;
  readonly quantity: number;
};

export type ReservationService = {
  listReservations(): Promise<readonly Reservation[]>;
  listAvailability(): Promise<readonly DeviceAvailability[]>;
  createReservation(deviceId: string): Promise<Reservation>;
  updateReservationStatus(
    reservationId: string,
    status: ReservationStatus,
  ): Promise<Reservation>;
};
