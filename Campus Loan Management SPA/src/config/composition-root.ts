import type { DeviceService } from '../app/device-service';
import type { ReservationService } from '../app/reservation-service';
import { FakeDeviceService } from '../infra/fake-device-service';
import { HttpDeviceService } from '../infra/http-device-service';
import type { AccessTokenProvider } from '../infra/http-device-service';
import { HttpReservationService } from '../infra/http-reservation-service';
import type { AppSettings } from './app-settings';

export function createDeviceService(settings: AppSettings): DeviceService {
  if (settings.devicesService === 'http') {
    return new HttpDeviceService({
      baseUrl: settings.devicesBaseUrl,
    });
  }
  return new FakeDeviceService();
}

export function createReservationService(
  settings: AppSettings,
  getAccessToken: AccessTokenProvider,
): ReservationService {
  return new HttpReservationService({
    baseUrl: settings.reservationsBaseUrl,
    getAccessToken,
  });
}
