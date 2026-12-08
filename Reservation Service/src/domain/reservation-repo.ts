import type { Reservation } from './reservation';

/**
 * Repository contract for reservations.
 * Implementations reject promises on storage, authentication or network failures.
 * The operations provide no concurrency protection.
 */
export interface ReservationRepo {
  /**
   * Fetch a reservation by id. Returns null if not found.
   */
  getById(id: string): Promise<Reservation | null>;

  /**
   * List all reservations. Returns an empty array when none exist.
   */
  list(): Promise<Reservation[]>;

  /**
   * Create or replace a reservation by id (upsert). Returns the saved reservation.
   */
  save(reservation: Reservation): Promise<Reservation>;

  /**
   * Remove a reservation by id. No-op if the reservation does not exist.
   */
  delete(id: string): Promise<void>;
}
