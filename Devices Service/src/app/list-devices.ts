import type { Device } from '../domain/device';
import type { DeviceRepo } from '../domain/device-repo';
import type { AuthContext } from './auth-context';

export type ListDevicesDeps = {
  readonly deviceRepo: DeviceRepo;
  readonly authContext: AuthContext;
};

// DTO for listing devices with optional availability (quantity removed)
export type DeviceListItem = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: string;
  readonly brand: string;
  readonly model: string;
  readonly quantity: number | null;
  readonly updatedAt: Date;
};

export type ListDevicesResult =
  | { readonly success: true; readonly data: readonly DeviceListItem[] }
  | {
      readonly success: false;
      readonly failure: 'forbidden';
      readonly error: string;
    };

/** List devices while applying availability permissions from the auth context. */
export async function listDevices(
  deps: ListDevicesDeps,
): Promise<ListDevicesResult> {
  const { deviceRepo, authContext } = deps;

  // Return an error if the user doesn't have the required scope.
  if (
    authContext.authenticated &&
    !authContext.scopes.includes('read:availability')
  ) {
    return {
      success: false,
      failure: 'forbidden',
      error: 'User does not have the required scope to list devices.',
    };
  }

  const devices = await deviceRepo.list();

  const canReadAvailability =
    authContext.authenticated &&
    authContext.scopes.includes('read:availability');

  const processedDevices: readonly DeviceListItem[] = devices.map((device) => {
    if (canReadAvailability) {
      return device;
    }
    return {
      ...device,
      quantity: null, // Hide quantity if the user doesn't have the required scope
    };
  });

  return { success: true, data: processedDevices };
}
