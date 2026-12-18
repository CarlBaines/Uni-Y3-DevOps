import type { Reservation } from "../domain/reservation";
import type { ReservationRepo } from "../domain/reservation-repo";
import type { AuthContext } from "./auth-context";
import { hasRole } from "./reservation-access";

export type ListReservationsDeps = {
  reservationRepo: ReservationRepo;
  authContext: AuthContext;
};

export type ListReservationsResult =
  | { success: true; data: Reservation[] }
  | {
      success: false;
      failure: "unauthenticated" | "forbidden" | "internal";
      error: string;
    };

/**
 * Create a use-case for listing reservations.
 * Usage:
 *   const result = await listReservations({ reservationRepo, authContext });
 */
export async function listReservations(
  deps: ListReservationsDeps,
): Promise<ListReservationsResult> {
  const { reservationRepo, authContext } = deps;

  if (!authContext.authenticated) {
    return {
      success: false,
      failure: "unauthenticated",
      error: "Authentication required",
    };
  }

  const isStaff = hasRole(authContext, "staff");
  const isStudent = hasRole(authContext, "student");
  if (!isStaff && (!isStudent || !authContext.subject)) {
    return {
      success: false,
      failure: "forbidden",
      error: "A Student or Staff role is required",
    };
  }

  try {
    const reservations = await reservationRepo.list();
    return {
      success: true,
      data: isStaff
        ? reservations
        : reservations.filter(
            (reservation) => reservation.studentId === authContext.subject,
          ),
    };
  } catch (error: unknown) {
    return {
      success: false,
      failure: "internal",
      error:
        error instanceof Error ? error.message : "Failed to list reservations",
    };
  }
}
