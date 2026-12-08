import type { Reservation } from '../domain/reservation';
import type { ReservationRepo } from '../domain/reservation-repo';

export type ListReservationsDeps = {
  reservationRepo: ReservationRepo;
};

export type ListReservationsResult =
  | { success: true; data: Reservation[] }
  | { success: false; error: string };

/**
 * Create a use-case for listing reservations.
 * Usage:
 *   const result = await listReservations({ reservationRepo });
 */
export async function listReservations(
  deps: ListReservationsDeps,
): Promise<ListReservationsResult> {
  const { reservationRepo } = deps;

  try {
    const reservations = await reservationRepo.list();
    return { success: true, data: reservations };
  } catch (error: unknown) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to list reservations',
    };
  }
}
