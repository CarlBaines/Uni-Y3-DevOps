import { getCosmosTarget, getDeviceRepo } from '../src/config/composition-root';
import { testDevices } from './device-fixtures';

async function main(): Promise<void> {
  const repo = getDeviceRepo();
  console.log('Seed target:', JSON.stringify(getCosmosTarget(), null, 2));
  console.log(
    'Reruns overwrite the three sample IDs and retain unrelated records.',
  );
  console.log(
    'Writes are sequential, not transactional; a failure can leave earlier writes saved.',
  );

  for (const device of testDevices) {
    await repo.save(device);
    console.log(`Seeded device ${device.id}`);
  }

  console.log('Completed seeding devices.');
}

main().catch((error: unknown) => {
  console.error(
    'Failed to seed devices:',
    error instanceof Error ? error.message : 'Unexpected seeding failure',
  );
  process.exitCode = 1;
});
