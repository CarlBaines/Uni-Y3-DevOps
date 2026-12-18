import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import { createReservation } from "../domain/reservation";
import { CosmosReservationRepo } from "../infra/cosmos-reservation-repo";
import { getDeviceByIdFromDevicesService } from "../infra/http-devices-client";
import { calculateDeviceAvailability } from "../app/device-availability";
import {
  getDevicesServiceAccessToken,
  validateAccessToken,
} from "../config/composition-root";
import {
  InvalidAccessTokenError,
  TokenVerificationUnavailableError,
} from "../infra/oauth2-validator";
import { parseBearerToken } from "../infra/parse-bearer-token";
import { hasRole } from "../app/reservation-access";

const CREATE_RESERVATIONS_SCOPE = "create:reservations";

export const createReservationHandler = async (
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
    const isStaff = hasRole(authContext, "staff");
    const isStudent = hasRole(authContext, "student");
    if (isStaff || !isStudent) {
      return {
        status: 403,
        jsonBody: { message: "Only students can create reservations" },
      };
    }
    if (!authContext.scopes.includes(CREATE_RESERVATIONS_SCOPE)) {
      return {
        status: 403,
        headers: {
          "WWW-Authenticate": `Bearer error="insufficient_scope", scope="${CREATE_RESERVATIONS_SCOPE}"`,
        },
        jsonBody: { message: "Insufficient scope" },
      };
    }

    const devicesBaseUrl = process.env.DEVICES_BASE_URL;
    const endpoint = process.env.COSMOS_ENDPOINT;
    const key = process.env.COSMOS_KEY;
    const databaseId = process.env.COSMOS_DATABASE_ID ?? "reservations-test-db";
    const containerId = process.env.COSMOS_CONTAINER_ID ?? "reservations";

    if (!devicesBaseUrl || !endpoint || !key) {
      context.error("Missing required environment configuration");
      return {
        status: 500,
        jsonBody: { message: "Server configuration error" },
      };
    }

    const requestBody: unknown = await request.json();
    if (
      typeof requestBody !== "object" ||
      requestBody === null ||
      Array.isArray(requestBody)
    ) {
      return {
        status: 400,
        jsonBody: { message: "A JSON object is required" },
      };
    }
    const body = requestBody as { deviceId?: unknown };
    if (typeof body.deviceId !== "string" || body.deviceId.trim() === "") {
      return {
        status: 400,
        jsonBody: { message: "deviceId is required" },
      };
    }
    if (!authContext.subject) {
      return {
        status: 403,
        jsonBody: { message: "The authenticated account has no subject ID" },
      };
    }

    // 1. Check Devices Service for existence & available stock
    const devicesAccessToken = await getDevicesServiceAccessToken();
    const device = await getDeviceByIdFromDevicesService(
      devicesBaseUrl,
      body.deviceId,
      devicesAccessToken,
    );
    if (!device) {
      return { status: 404, jsonBody: { message: "Device not found" } };
    }
    if (device.quantity === null) {
      context.error("Devices Service omitted availability for a reservation");
      return {
        status: 503,
        jsonBody: { message: "Device availability could not be verified" },
      };
    }
    const repo = new CosmosReservationRepo({
      endpoint,
      databaseId,
      containerId,
      key,
    });
    const availability = calculateDeviceAvailability(
      [device],
      await repo.list(),
    )[0];
    if (!availability || availability.quantity <= 0) {
      return { status: 409, jsonBody: { message: "Device is out of stock" } };
    }

    // 2. Build domain Reservation (your domain factory assigns the 2-day endDate)
    const reservation = createReservation({
      id: crypto.randomUUID(),
      deviceId: device.id,
      deviceName: device.name,
      studentId: authContext.subject,
      startDate: new Date(),
    });

    // 3. Save using your existing CosmosReservationRepo
    const saved = await repo.save(reservation);

    return {
      status: 201,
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

    context.error("Failed to create reservation", error);
    return {
      status: 500,
      jsonBody: { message: "Failed to create reservation" },
    };
  }
};

app.http("createReservationHttp", {
  methods: ["POST"],
  authLevel: "anonymous",
  route: "reservations",
  handler: createReservationHandler,
});
