import { createDevice } from '../domain/device';
import type { Device } from '../domain/device';
import type { DeviceService } from '../app/device-service';

export type HttpClient = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export class HttpDeviceService implements DeviceService {
  private readonly baseUrl: string;
  private readonly http: HttpClient;

  constructor(options: {
    readonly baseUrl: string;
    readonly http?: HttpClient;
  }) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.http = options.http ?? ((input, init) => fetch(input, init));
  }

  async listDevices(): Promise<readonly Device[]> {
    const response = await this.http(`${this.baseUrl}/devices`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(
        `Devices API request failed with status ${response.status}`,
      );
    }

    const body = await response.text();
    if (body.trim() === '')
      throw new Error('Devices API returned an empty response');

    let value: unknown;
    try {
      value = JSON.parse(body) as unknown;
    } catch {
      throw new Error('Devices API returned invalid JSON');
    }

    if (!Array.isArray(value)) {
      throw new Error('Devices API returned an invalid device list');
    }

    return value.map(decodeDevice);
  }
}

function decodeDevice(value: unknown): Device {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Devices API returned an invalid device record');
  }

  const record = value as Record<string, unknown>;
  const updatedAt =
    typeof record.updatedAt === 'string'
      ? new Date(record.updatedAt)
      : new Date(Number.NaN);

  return createDevice({
    id: record.id,
    name: record.name,
    description: record.description,
    category: record.category,
    brand: record.brand,
    model: record.model,
    quantity: record.quantity,
    updatedAt,
  });
}

function normalizeBaseUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Devices API base URL must be an absolute URL');
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error('Devices API base URL must be a plain HTTP(S) URL');
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  if (!pathname.endsWith('/api')) {
    throw new Error('Devices API base URL must end with /api');
  }
  url.pathname = pathname;
  return url.toString().replace(/\/$/, '');
}
