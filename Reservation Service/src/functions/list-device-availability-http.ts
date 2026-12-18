import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import { calculateDeviceAvailability } from "../app/device-availability";
import { hasRole } from "../app/reservation-access";
import {
  getDevicesServiceAccessToken,
  getReservationRepo,
  validateAccessToken,
} from "../config/composition-root";
import {
  InvalidAccessTokenError,
  TokenVerificationUnavailableError,
} from "../infra/oauth2-validator";
import { listDevicesFromDevicesService } from "../infra/http-devices-client";
import { parseBearerToken } from "../infra/parse-bearer-token";

export const listDeviceAvailabilityHandler = async (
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
    if (!hasRole(authContext, "student") && !hasRole(authContext, "staff")) {
      return { status: 403, jsonBody: { message: "Student or Staff role required" } };
    }

    const devicesBaseUrl = process.env.DEVICES_BASE_URL;
    if (!devicesBaseUrl) {
      context.error("Devices Service URL is not configured");
      return { status: 500, jsonBody: { message: "Server configuration error" } };
    }

    const repo = getReservationRepo();
    const [devicesAccessToken, reservations] = await Promise.all([
      getDevicesServiceAccessToken(),
      repo.list(),
    ]);
    const devices = await listDevicesFromDevicesService(
      devicesBaseUrl,
      devicesAccessToken,
    );
    return {
      status: 200,
      jsonBody: calculateDeviceAvailability(devices, reservations),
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
      context.error("Authentication or inventory service unavailable");
      return {
        status: 503,
        jsonBody: { message: "Authentication or inventory service unavailable" },
      };
    }
    context.error("Failed to list device availability", {
      errorType: error instanceof Error ? error.constructor.name : typeof error,
    });
    return {
      status: 500,
      jsonBody: { message: "Failed to list device availability" },
    };
  }
};

app.http("listDeviceAvailabilityHttp", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "availability",
  handler: listDeviceAvailabilityHandler,
});
