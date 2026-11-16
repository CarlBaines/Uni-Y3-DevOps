import type { InjectionKey } from 'vue';
import type { DeviceService } from '../app/device-service';

export const DEVICES_KEY: InjectionKey<DeviceService> = Symbol('devices');
