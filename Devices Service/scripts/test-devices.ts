import { createDevice, type Device } from '../src/domain/device';

export const testDevices: Device[] = [
  createDevice({
    id: 'device-001',
    name: 'Laptop Deluxe',
    description: 'Our flagship laptop with polished edges and premium finish.',
    category: 'Laptop',
    brand: 'Example',
    model: 'Deluxe',
    quantity: 10,
    updatedAt: new Date('2024-01-05T12:00:00Z'),
  }),
  createDevice({
    id: 'device-002',
    name: 'Laptop Mini',
    description: 'Compact laptop perfect for on-the-go work.',
    category: 'Laptop',
    brand: 'Example',
    model: 'Mini',
    quantity: 5,
    updatedAt: new Date('2024-02-12T08:30:00Z'),
  }),
  createDevice({
    id: 'device-003',
    name: 'Laptop Pro',
    description: 'Professional laptop for demanding development work.',
    category: 'Laptop',
    brand: 'Example',
    model: 'Pro',
    quantity: 3,
    updatedAt: new Date('2024-03-20T16:45:00Z'),
  }),
];
