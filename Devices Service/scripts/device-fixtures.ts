import type { CreateDeviceParams } from '../src/domain/device';

export const testDevices: CreateDeviceParams[] = [
  {
    id: 'device-001',
    name: 'Test Laptop Deluxe',
    description: 'Our flagship laptop with polished edges and premium finish.',
    category: 'Laptop',
    brand: 'Microsoft Surface',
    model: 'Pro',
    quantity: 10,
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  },
  {
    id: 'device-002',
    name: 'Test Tablet',
    description: 'A lightweight tablet for everyday use.',
    category: 'Tablet',
    brand: 'Example',
    model: 'Tab 2',
    quantity: 5,
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
  },
  {
    id: 'device-003',
    name: 'Test Phone',
    description: 'A compact phone for testing device workflows.',
    category: 'Phone',
    brand: 'Example',
    model: 'Phone 3',
    quantity: 8,
    updatedAt: new Date('2026-01-03T00:00:00.000Z'),
  },
];
