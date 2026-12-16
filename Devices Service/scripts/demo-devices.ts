import { listDevices } from '../src/app/list-devices';
import { createDevice } from '../src/domain/device';
import type { DeviceRepo } from '../src/domain/device-repo';
import { FakeDeviceRepo } from '../src/infra/fake-device-repo';

async function main(): Promise<void> {
  const mode = process.argv[2];
  if (process.argv.length !== 3 || (mode !== 'fake' && mode !== 'cosmos')) {
    throw new Error('Usage: npm run demo:list -- fake|cosmos');
  }

  let deviceRepo: DeviceRepo;
  if (mode === 'fake') {
    deviceRepo = new FakeDeviceRepo([
      createDevice({
        id: 'demo-device-1',
        name: 'Example device',
        description: 'A deterministic device for the fake repository demo.',
        category: 'Laptop',
        brand: 'Example',
        model: 'Model 1',
        quantity: 1,
        updatedAt: new Date('2026-01-01T00:00:00.000Z'),
      }),
    ]);
    console.log('Adapter: FakeDeviceRepo');
  } else {
    // Load Cosmos composition only when requested; fake mode needs no Azure settings.
    const { getDeviceRepo } =
      await import('../src/config/composition-root.js');
    deviceRepo = getDeviceRepo();
    console.log('Adapter: CosmosDeviceRepo');
  }

  const result = await listDevices({
    deviceRepo,
    authContext: { authenticated: false, scopes: [] },
  });
  console.log(JSON.stringify(result, null, 2));

  if (!result.success) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'List demo failed');
  process.exitCode = 1;
});
