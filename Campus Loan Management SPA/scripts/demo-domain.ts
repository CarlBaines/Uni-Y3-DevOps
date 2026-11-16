import { createDevice } from '../src/domain/device';

const device = createDevice({
  id: 'demo-device-1',
  name: 'Student Laptop',
  description: 'Portable laptop for coursework.',
  category: 'Computers',
  brand: 'Example',
  model: 'Model 1',
  quantity: 3,
  updatedAt: new Date('2026-01-15T12:00:00.000Z'),
});

console.log('Valid device:');
console.log(JSON.stringify(device, null, 2));
