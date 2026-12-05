import { createDevice, DeviceError } from '../src/domain/reservation';

try {
  const device = createDevice({
    id: 'device-1',
    name: 'Example device',
    description: 'A sample device.',
    category: 'Laptop',
    brand: 'Example',
    model: 'Model 1',
    quantity: 1,
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  });

  console.log(
    'Created Device with a ' + device.name.length + '-character name:',
  );
  console.log(device);
} catch (error: unknown) {
  if (error instanceof DeviceError && error.field === 'name') {
    console.log(error.name + ' (field: ' + error.field + '): ' + error.message);
  } else {
    throw error;
  }
}
