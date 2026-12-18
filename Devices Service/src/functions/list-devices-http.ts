import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from '@azure/functions';
import { parseBearerToken } from '../infra/parse-bearer-token';
import { listDevices } from '../app/list-devices';
import { createListDevicesDeps } from '../config/composition-root';
import {
  InvalidAccessTokenError,
  TokenVerificationUnavailableError,
} from '../infra/oauth2-validator';

const listDevicesHandler = async (
  request: HttpRequest,
  context: InvocationContext,
): Promise<HttpResponseInit> => {
  try {
    const token = parseBearerToken(request.headers.get('authorization'));
    const deps = await createListDevicesDeps(token);
    const result = await listDevices(deps);

    if (!result.success) {
      return {
        status: 403,
        jsonBody: { success: false, message: result.error },
      };
    }

    return {
      status: 200,
      jsonBody: result.data.map((device) => ({
        id: device.id,
        name: device.name,
        description: device.description,
        category: device.category,
        brand: device.brand,
        model: device.model,
        quantity: device.quantity,
        updatedAt: device.updatedAt.toISOString(),
      })),
    };
  } catch (error) {
    if (error instanceof InvalidAccessTokenError) {
      return {
        status: 401,
        headers: { 'WWW-Authenticate': 'Bearer error="invalid_token"' },
        jsonBody: {
          success: false,
          message: 'Invalid or expired bearer token',
        },
      };
    }
    if (error instanceof TokenVerificationUnavailableError) {
      const cause = error.cause;
      context.error('Token verification service unavailable', {
        reason: error.message,
        causeType:
          cause instanceof Error ? cause.name : typeof cause,
      });
      return {
        status: 503,
        jsonBody: {
          success: false,
          message: 'Token verification service unavailable',
        },
      };
    }
    context.error('Failed to list devices', {
      errorType:
        error instanceof Error ? error.constructor.name : typeof error,
    });
    return {
      status: 500,
      jsonBody: {
        success: false,
        message: 'Failed to list devices',
      },
    };
  }
};

app.http('listDevicesHttp', {
  methods: ['GET'],
  authLevel: 'anonymous',
  route: 'devices',
  handler: listDevicesHandler,
});
