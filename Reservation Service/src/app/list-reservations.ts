import { Device } from '../domain/reservation';
import { DeviceRepo } from '../domain/reservation-repo';

export type ListDevicesDeps = {
  deviceRepo: DeviceRepo;
};

export type ListDevicesResult =
  | { success: true; data: Device[] }
  | { success: false; error: string };

/**
 * Create a use-case for listing devices.
 * Usage:
 *   const result = await listDevices({ deviceRepo });
 */
export async function listDevices(
  deps: ListDevicesDeps,
): Promise<ListDevicesResult> {
  const { deviceRepo } = deps;

  try {
    const devices = await deviceRepo.list();
    return { success: true, data: devices };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list devices',
    };
  }
}
