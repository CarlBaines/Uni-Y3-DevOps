export type DeviceSummary = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: string;
  quantity: number;
  description: string;
  updatedAt: string;
};

export async function getDeviceByIdFromDevicesService(
  baseUrl: string,
  deviceId: string,
): Promise<DeviceSummary | null> {
  const cleanBaseUrl = baseUrl.replace(/\/+$/, '');
  const response = await fetch(`${cleanBaseUrl}/devices`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Devices Service returned HTTP ${response.status}`);
  }

  const devices = (await response.json()) as DeviceSummary[];
  return devices.find((d) => d.id === deviceId) ?? null;
}
