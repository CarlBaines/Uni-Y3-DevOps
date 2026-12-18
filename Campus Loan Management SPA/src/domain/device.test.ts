import { describe, expect, it } from 'vitest';
import { createDevice } from './device';

const validDevice = {
  id: 'device-001',
  name: 'Laptop',
  description: 'A laptop',
  category: 'Laptop',
  brand: 'Example',
  model: 'Model 1',
  updatedAt: new Date('2026-01-01T00:00:00.000Z'),
};

describe('createDevice', () => {
  it('accepts a null quantity when availability is restricted', () => {
    expect(createDevice({ ...validDevice, quantity: null }).quantity).toBeNull();
  });

  it('rejects invalid numeric quantities', () => {
    expect(() =>
      createDevice({ ...validDevice, quantity: -1 }),
    ).toThrow('Devices API returned invalid device fields');
  });
});
