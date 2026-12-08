import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from '@azure/functions';
import { listReservations } from '../app/list-reservations';
import { createListReservationsDeps } from '../config/composition-root';

const listReservationsHandler = async (
  _request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  const failureResponse: HttpResponseInit = {
    status: 500,
    jsonBody: { success: false, message: 'Failed to list reservations' },
  };
  let stage = 'dependency construction';

  try {
    const deps = createListReservationsDeps();
    stage = 'use-case execution';
    const result = await listReservations(deps);

    if (!result.success) {
      // Keep internal error messages out of the public response and logs.
      context.error('Failed to list reservations', { stage });
      return failureResponse;
    }

    stage = 'response serialisation';
    return {
      status: 200,
      jsonBody: result.data.map((reservation) => ({
        ...reservation,
        startDate: reservation.startDate.toISOString(),
        endDate: reservation.endDate.toISOString(),
      })),
    };
  } catch (error: unknown) {
    // Log only the stage and error category, never SDK objects or configuration.
    context.error('Failed to list reservations', {
      stage,
      errorType:
        error instanceof TypeError
          ? 'TypeError'
          : error instanceof RangeError
            ? 'RangeError'
            : error instanceof Error
              ? 'Error'
              : typeof error,
    });
    return failureResponse;
  }
};

app.http('listReservationsHttp', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'reservations',
  handler: listReservationsHandler,
});
