import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HttpRequest, InvocationContext } from '@azure/functions';

const { validateAccessToken, registerHttp } = vi.hoisted(() => ({
  validateAccessToken: vi.fn(),
  registerHttp: vi.fn(),
}));

vi.mock('@azure/functions', () => ({ app: { http: registerHttp } }));
vi.mock('../config/composition-root', () => ({ validateAccessToken }));

import { createReservationHandler } from './create-reservation-http';

describe('createReservationHandler authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 403 when the authenticated caller lacks create:reservations', async () => {
    validateAccessToken.mockResolvedValue({
      authenticated: true,
      scopes: [],
      roles: ['Student'],
      subject: 'student-001',
    });
    const request = {
      headers: new Headers({ authorization: 'Bearer valid-token' }),
      json: vi.fn(),
    } as unknown as HttpRequest;
    const context = { error: vi.fn() } as unknown as InvocationContext;

    const response = await createReservationHandler(request, context);

    expect(response.status).toBe(403);
    expect(response.headers).toEqual({
      'WWW-Authenticate':
        'Bearer error="insufficient_scope", scope="create:reservations"',
    });
    expect(response.jsonBody).toEqual({ message: 'Insufficient scope' });
    expect(request.json).not.toHaveBeenCalled();
  });
});
