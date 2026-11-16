import type { DeviceService } from '../app/device-service';
import type { Device } from '../domain/device';

export class FakeDeviceService implements DeviceService {
  constructor(private readonly devices: readonly Device[] = []) {}

  async listDevices(): Promise<readonly Device[]> {
    return this.devices.map((device) => ({
      ...device,
      updatedAt: new Date(device.updatedAt.getTime()),
    }));
  }
}
