import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import {
  markReservationCollected,
  markReservationReturned,
  ReservationError,
} from "../domain/reservation";
import { getReservationRepo, validateAccessToken } from "../config/composition-root";
import { hasRole } from "../app/reservation-access";
import {
  InvalidAccessTokenError,
  TokenVerificationUnavailableError,
} from "../infra/oauth2-validator";
import { parseBearerToken } from "../infra/parse-bearer-token";

type ReservationStatusUpdate = {
  readonly status?: unknown;
};

export const updateReservationStatusHandler = async (
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  try {
    const token = parseBearerToken(request.headers.get("authorization"));
    if (!token) {
      return {
        status: 401,
        headers: { "WWW-Authenticate": 'Bearer error="invalid_token"' },
        jsonBody: { message: "Authentication required" },
      };
    }

    const authContext = await validateAccessToken(token);
    if (!hasRole(authContext, "staff")) {
      return {
        status: 403,
        jsonBody: { message: "Only staff can update collection status" },
      };
    }

    const reservationId = request.params.reservationId;
    if (!reservationId) {
      return { status: 400, jsonBody: { message: "reservationId is required" } };
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch (error) {
      if (error instanceof SyntaxError) {
        return { status: 400, jsonBody: { message: "Invalid JSON body" } };
      }
      throw error;
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return { status: 400, jsonBody: { message: "A JSON object is required" } };
    }
    const status = (body as ReservationStatusUpdate).status;
    if (status !== "collected" && status !== "returned") {
      return {
        status: 400,
        jsonBody: { message: 'status must be "collected" or "returned"' },
      };
    }

    const repo = getReservationRepo();
    const reservation = await repo.getById(reservationId);
    if (!reservation) {
      return { status: 404, jsonBody: { message: "Reservation not found" } };
    }

    const updated =
      status === "collected"
        ? markReservationCollected(reservation)
        : markReservationReturned(reservation);
    const saved = await repo.save(updated);
    return {
      status: 200,
      jsonBody: {
        ...saved,
        startDate: saved.startDate.toISOString(),
        endDate: saved.endDate.toISOString(),
        collectedAt: saved.collectedAt?.toISOString() ?? null,
        returnedAt: saved.returnedAt?.toISOString() ?? null,
      },
    };
  } catch (error) {
    if (error instanceof InvalidAccessTokenError) {
      return {
        status: 401,
        headers: { "WWW-Authenticate": 'Bearer error="invalid_token"' },
        jsonBody: { message: "Invalid or expired access token" },
      };
    }
    if (error instanceof TokenVerificationUnavailableError) {
      context.error("Access token verification unavailable");
      return {
        status: 503,
        jsonBody: { message: "Authentication service unavailable" },
      };
    }
    if (error instanceof ReservationError) {
      return { status: 409, jsonBody: { message: error.message } };
    }

    context.error("Failed to update reservation status", {
      errorType:
        error instanceof Error ? error.constructor.name : typeof error,
    });
    return {
      status: 500,
      jsonBody: { message: "Failed to update reservation status" },
    };
  }
};

app.http("updateReservationStatusHttp", {
  methods: ["PATCH"],
  authLevel: "anonymous",
  route: "reservations/{reservationId}/status",
  handler: updateReservationStatusHandler,
});
