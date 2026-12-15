import {
  getCosmosTarget,
  getReservationRepo,
} from '../src/config/composition-root';
import { testReservations } from './reservation-fixtures';

async function main(): Promise<void> {
  const repo = getReservationRepo();
  console.log('Seed target:', JSON.stringify(getCosmosTarget(), null, 2));
  console.log(
    'Reruns overwrite the three sample IDs and retain unrelated records.',
  );
  console.log(
    'Writes are sequential, not transactional; a failure can leave earlier writes saved.',
  );

  for (const reservation of testReservations) {
    await repo.save(reservation);
    console.log(`Seeded reservation ${reservation.id}`);
  }

  console.log('Completed seeding reservations.');
}

main().catch((error: unknown) => {
  console.error(
    'Failed to seed reservations:',
    error instanceof Error ? error.message : 'Unexpected seeding failure',
  );
  process.exitCode = 1;
});
