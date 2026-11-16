import type { Device } from '../domain/device';

export type DeviceService = {
  listDevices(): Promise<readonly Device[]>;
};
