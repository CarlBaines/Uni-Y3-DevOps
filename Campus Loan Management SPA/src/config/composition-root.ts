import type { DeviceService } from '../app/device-service';
import { FakeDeviceService } from '../infra/fake-device-service';
import { HttpDeviceService } from '../infra/http-device-service';
import type { AppSettings } from './app-settings';

export function createDeviceService(settings: AppSettings): DeviceService {
  if (settings.devicesService === 'http') {
    return new HttpDeviceService({ baseUrl: settings.devicesBaseUrl });
  }
  return new FakeDeviceService();
}
