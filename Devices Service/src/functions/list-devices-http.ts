import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from '@azure/functions';
import { listDevices } from '../app/list-devices';
import { createListDevicesDeps } from '../config/composition-root';

const listDevicesHandler = async (
  _request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  const failureResponse: HttpResponseInit = {
    status: 500,
    jsonBody: { success: false, message: 'Failed to list devices' },
  };
  let stage = 'dependency construction';

  try {
    const deps = createListDevicesDeps();
    stage = 'use-case execution';
    const result = await listDevices(deps);

    if (!result.success) {
      // Keep internal error messages out of the public response and logs.
      context.error('Failed to list devices', { stage });
      return failureResponse;
    }

    stage = 'response serialisation';
    return {
      status: 200,
      jsonBody: result.data.map((device) => ({
        ...device,
        updatedAt: device.updatedAt.toISOString(),
      })),
    };
  } catch (error: unknown) {
    // Log only the stage and error category, never SDK objects or configuration.
    context.error('Failed to list devices', {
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

app.http('listDevicesHttp', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'devices',
  handler: listDevicesHandler,
});
