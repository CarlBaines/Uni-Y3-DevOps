export type DeviceSummary = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  quantity: number | null;
  description: string;
  updatedAt: string;
};

export async function listDevicesFromDevicesService(
  baseUrl: string,
  accessToken: string,
): Promise<readonly DeviceSummary[]> {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
  const response = await fetch(`${cleanBaseUrl}/devices`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Devices Service returned HTTP ${response.status}`);
  }

  const body: unknown = await response.json();
  if (!Array.isArray(body) || !body.every(isDeviceSummary)) {
    throw new Error('Devices Service returned an invalid device list');
  }
  return body as DeviceSummary[];
}

function isDeviceSummary(value: unknown): value is DeviceSummary {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.name === 'string' &&
    typeof record.brand === 'string' &&
    typeof record.model === 'string' &&
    typeof record.category === 'string' &&
    (record.quantity === null ||
      (typeof record.quantity === 'number' &&
        Number.isSafeInteger(record.quantity) &&
        record.quantity >= 0)) &&
    typeof record.description === 'string' &&
    typeof record.updatedAt === 'string'
  );
}

export async function getDeviceByIdFromDevicesService(
  baseUrl: string,
  deviceId: string,
  accessToken: string,
): Promise<DeviceSummary | null> {
  const devices = await listDevicesFromDevicesService(baseUrl, accessToken);
  return devices.find((item) => item.id === deviceId) ?? null;
}
