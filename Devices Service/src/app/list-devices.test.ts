import { describe, expect, it, vi } from 'vitest';
import type { Device } from '../domain/device';
import type { DeviceRepo } from '../domain/device-repo';
import { listDevices } from './list-devices';

const device: Device = {
  id: 'laptop-1',
  name: 'Laptop',
  description: 'Loan laptop',
  category: 'Computer',
  brand: 'Example',
  model: 'Model 1',
  quantity: 4,
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

const createRepo = () =>
  ({
    getById: vi.fn(),
    list: vi.fn().mockResolvedValue([device]),
    save: vi.fn(),
    delete: vi.fn(),
  }) satisfies DeviceRepo;

describe('listDevices access rules', () => {
  it('returns public device details with availability hidden to anonymous callers', async () => {
    const deviceRepo = createRepo();

    const result = await listDevices({
      deviceRepo,
      authContext: { authenticated: false, scopes: [] },
    });

    expect(result).toEqual({
      success: true,
      data: [{ ...device, quantity: null }],
    });
  });

  it('forbids authenticated callers without read:availability', async () => {
    const deviceRepo = createRepo();

    const result = await listDevices({
      deviceRepo,
      authContext: { authenticated: true, scopes: [] },
    });

    expect(result).toEqual({
      success: false,
      failure: 'forbidden',
      error: 'User does not have the required scope to list devices.',
    });
    expect(deviceRepo.list).not.toHaveBeenCalled();
  });

  it('returns availability to callers with read:availability', async () => {
    const deviceRepo = createRepo();

    const result = await listDevices({
      deviceRepo,
      authContext: { authenticated: true, scopes: ['read:availability'] },
    });

    expect(result).toEqual({ success: true, data: [device] });
  });
});
