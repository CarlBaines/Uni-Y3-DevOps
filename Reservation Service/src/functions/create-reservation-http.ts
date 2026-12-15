import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from '@azure/functions';
import { createReservation } from '../domain/reservation';
import { CosmosReservationRepo } from '../infra/cosmos-reservation-repo';
import { getDeviceByIdFromDevicesService } from '../infra/http-devices-client';

const createReservationHandler = async (
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  try {
    const devicesBaseUrl = process.env.DEVICES_BASE_URL;
    const endpoint = process.env.COSMOS_ENDPOINT;
    const key = process.env.COSMOS_KEY;
    const databaseId = process.env.COSMOS_DATABASE_ID ?? 'reservations-test-db';
    const containerId = process.env.COSMOS_CONTAINER_ID ?? 'reservations';

    if (!devicesBaseUrl || !endpoint || !key) {
      context.error('Missing required environment configuration');
      return {
        status: 500,
        jsonBody: { message: 'Server configuration error' },
      };
    }

    const body = (await request.json()) as {
      deviceId?: string;
      studentId?: string;
    };
    if (!body.deviceId || !body.studentId) {
      return {
        status: 400,
        jsonBody: { message: 'deviceId and studentId are required' },
      };
    }

    // 1. Check Devices Service for existence & available stock
    const device = await getDeviceByIdFromDevicesService(
      devicesBaseUrl,
      body.deviceId,
    );
    if (!device) {
      return { status: 404, jsonBody: { message: 'Device not found' } };
    }
    if (device.quantity <= 0) {
      return { status: 409, jsonBody: { message: 'Device is out of stock' } };
    }

    // 2. Build domain Reservation (your domain factory assigns the 2-day endDate)
    const reservation = createReservation({
      id: crypto.randomUUID(),
      deviceId: device.id,
      deviceName: device.name,
      studentId: body.studentId,
      startDate: new Date(),
    });

    // 3. Save using your existing CosmosReservationRepo
    const repo = new CosmosReservationRepo({
      endpoint,
      databaseId,
      containerId,
      key,
    });
    const saved = await repo.save(reservation);

    return {
      status: 201,
      jsonBody: {
        ...saved,
        startDate: saved.startDate.toISOString(),
        endDate: saved.endDate.toISOString(),
      },
    };
  } catch (error) {
    context.error('Failed to create reservation', error);
    return {
      status: 500,
      jsonBody: { message: 'Failed to create reservation' },
    };
  }
};

app.http('createReservationHttp', {
  methods: ['POST'],
  authLevel: 'anonymous',
  route: 'reservations',
  handler: createReservationHandler,
});
