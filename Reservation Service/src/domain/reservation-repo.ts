import { Device } from './reservation';

/**
 * Repository contract for the device example.
 * Implementations reject promises on storage, authentication or network failures.
 * The operations provide no concurrency protection.
 */
export interface DeviceRepo {
  /**
   * Fetch a device by id. Returns null if not found.
   */
  getById(id: string): Promise<Device | null>;

  /**
   * List all devices. Returns an empty array when none exist.
   */
  list(): Promise<Device[]>;

  /**
   * Create or replace a device by id (upsert). Returns the saved device.
   */
  save(device: Device): Promise<Device>;

  /**
   * Remove a device by id. No-op if the device does not exist.
   */
  delete(id: string): Promise<void>;
}
