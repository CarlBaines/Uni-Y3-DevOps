import type { Reservation } from '../domain/reservation';
import type { ReservationRepo } from '../domain/reservation-repo';

// Copy the dates so callers cannot mutate
// the in-memory repository's stored values.
const cloneReservation = (reservation: Reservation): Reservation => ({
  ...reservation,
  startDate: new Date(reservation.startDate.getTime()),
  endDate: new Date(reservation.endDate.getTime()),
  collectedAt: reservation.collectedAt
    ? new Date(reservation.collectedAt.getTime())
    : null,
  returnedAt: reservation.returnedAt
    ? new Date(reservation.returnedAt.getTime())
    : null,
});

/**
 * Fake in-memory implementation of ReservationRepo for tests and local dev.
 * Not safe for concurrency across processes — intended as a fake.
 */
export class FakeReservationRepo implements ReservationRepo {
  private store: Map<string, Reservation> = new Map();

  constructor(initial: Reservation[] = []) {
    for (const reservation of initial) {
      this.store.set(reservation.id, cloneReservation(reservation));
    }
  }

  async getById(id: string): Promise<Reservation | null> {
    const found = this.store.get(id) ?? null;
    return found ? cloneReservation(found) : null;
  }

  async list(): Promise<Reservation[]> {
    return Array.from(this.store.values()).map(cloneReservation);
  }

  async save(reservation: Reservation): Promise<Reservation> {
    const toStore = cloneReservation(reservation);
    this.store.set(toStore.id, toStore);
    return cloneReservation(toStore);
  }

  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}
