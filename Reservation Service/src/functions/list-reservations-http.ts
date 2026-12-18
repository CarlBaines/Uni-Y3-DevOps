import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import { listReservations } from "../app/list-reservations";
import { createListReservationsDeps } from "../config/composition-root";
import { parseBearerToken } from "../infra/parse-bearer-token";
import {
  InvalidAccessTokenError,
  TokenVerificationUnavailableError,
} from "../infra/oauth2-validator";

const listReservationsHandler = async (
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  let stage = "dependency construction";

  try {
    const token = parseBearerToken(request.headers.get("authorization"));
    if (!token) {
      return {
        status: 401,
        headers: { "WWW-Authenticate": 'Bearer error="invalid_token"' },
        jsonBody: { message: "Authentication required" },
      };
    }

    const deps = await createListReservationsDeps(token);
    stage = "use-case execution";
    const result = await listReservations(deps);

    if (!result.success) {
      if (result.failure === "unauthenticated") {
        return {
          status: 401,
          headers: { "WWW-Authenticate": 'Bearer error="invalid_token"' },
          jsonBody: { message: result.error },
        };
      }
      if (result.failure === "forbidden") {
        return { status: 403, jsonBody: { message: result.error } };
      }
      context.error("Failed to list reservations", { stage });
      return {
        status: 500,
        jsonBody: { message: "Failed to list reservations" },
      };
    }

    stage = "response serialisation";
    return {
      status: 200,
      jsonBody: result.data.map((reservation) => ({
        ...reservation,
        startDate: reservation.startDate.toISOString(),
        endDate: reservation.endDate.toISOString(),
        collectedAt: reservation.collectedAt?.toISOString() ?? null,
        returnedAt: reservation.returnedAt?.toISOString() ?? null,
      })),
    };
  } catch (error: unknown) {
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
    // Log only the stage and error category, never SDK objects or configuration.
    context.error("Failed to list reservations", {
      stage,
      errorType:
        error instanceof TypeError
          ? "TypeError"
          : error instanceof RangeError
            ? "RangeError"
            : error instanceof Error
              ? "Error"
              : typeof error,
    });
    return {
      status: 500,
      jsonBody: { message: "Failed to list reservations" },
    };
  }
};

app.http("listReservationsHttp", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "reservations",
  handler: listReservationsHandler,
});
