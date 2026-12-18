import type {
  DeviceAvailability,
  ReservationService,
  ReservationStatus,
} from '../app/reservation-service';
import { decodeReservation } from '../domain/reservation';
import type { Reservation } from '../domain/reservation';
import type { AccessTokenProvider } from './http-device-service';

export class HttpReservationService implements ReservationService {
  private readonly baseUrl: string;
  private readonly getAccessToken: AccessTokenProvider;

  constructor(options: {
    readonly baseUrl: string;
    readonly getAccessToken: AccessTokenProvider;
  }) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.getAccessToken = options.getAccessToken;
  }

  async listReservations(): Promise<readonly Reservation[]> {
    const body = await this.request('/reservations');
    if (!Array.isArray(body)) {
      throw new Error('Reservations API returned an invalid reservation list');
    }
    return body.map(decodeReservation);
  }

  async listAvailability(): Promise<readonly DeviceAvailability[]> {
    const body = await this.request('/availability');
    if (!Array.isArray(body)) {
      throw new Error('Reservations API returned an invalid availability list');
    }
    return body.map(decodeAvailability);
  }

  async createReservation(deviceId: string): Promise<Reservation> {
    const body = await this.request('/reservations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId }),
    }, 'create:reservations');
    return decodeReservation(body);
  }

  async updateReservationStatus(
    reservationId: string,
    status: ReservationStatus,
  ): Promise<Reservation> {
    const body = await this.request(
      `/reservations/${encodeURIComponent(reservationId)}/status`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      },
    );
    return decodeReservation(body);
  }

  private async request(
    path: string,
    init: RequestInit = {},
    scope?: string,
  ): Promise<unknown> {
    const token = await this.getAccessToken(scope);
    if (!token) throw new Error('Sign in before using reservations.');

    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...init.headers,
        Authorization: `Bearer ${token}`,
      },
    });
    const text = await response.text();

    let body: unknown;
    try {
      body = text === '' ? undefined : (JSON.parse(text) as unknown);
    } catch {
      throw new Error('Reservations API returned invalid JSON');
    }

    if (!response.ok) {
      const message =
        typeof body === 'object' &&
        body !== null &&
        !Array.isArray(body) &&
        'message' in body &&
        typeof body.message === 'string'
          ? body.message
          : `Reservations API request failed with status ${response.status}`;
      throw new Error(message);
    }

    return body;
  }
}

function decodeAvailability(value: unknown): DeviceAvailability {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Reservations API returned an invalid availability item');
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.deviceId !== 'string' ||
    record.deviceId.trim() === '' ||
    typeof record.quantity !== 'number' ||
    !Number.isInteger(record.quantity) ||
    record.quantity < 0
  ) {
    throw new Error('Reservations API returned invalid availability fields');
  }
  return { deviceId: record.deviceId, quantity: record.quantity };
}

function normalizeBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Reservations API base URL must be an absolute URL');
  }
  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error('Reservations API base URL must be a plain HTTP(S) URL');
  }
  const pathname = url.pathname.replace(/\/+$/, '');
  if (!pathname.endsWith('/api')) {
    throw new Error('Reservations API base URL must end with /api');
  }
  url.pathname = pathname;
  return url.toString().replace(/\/$/, '');
}
