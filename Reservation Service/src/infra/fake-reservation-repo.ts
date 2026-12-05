import { Device } from '../domain/reservation';
import { DeviceRepo } from '../domain/reservation-repo';

// Deep copy a device, including the updatedAt date, so callers cannot mutate
// the in-memory repository's stored values.
const cloneDevice = (device: Device): Device => ({
  ...device,
  updatedAt: new Date(device.updatedAt.getTime()),
});

/**
 * Fake in-memory implementation of DeviceRepo for tests and local dev.
 * Not safe for concurrency across processes — intended as a fake.
 */
export class FakeDeviceRepo implements DeviceRepo {
  private store: Map<string, Device> = new Map();

  constructor(initial: Device[] = []) {
    for (const device of initial) this.store.set(device.id, cloneDevice(device));
  }

  async getById(id: string): Promise<Device | null> {
    const found = this.store.get(id) ?? null;
    return found ? cloneDevice(found) : null;
  }

  async list(): Promise<Device[]> {
    return Array.from(this.store.values()).map(cloneDevice);
  }

  async save(device: Device): Promise<Device> {
    const toStore = cloneDevice(device);
    this.store.set(toStore.id, toStore);
    return cloneDevice(toStore);
  }

  async delete(id: string): Promise<void> {
    this.store.delete(id);
  }
}
