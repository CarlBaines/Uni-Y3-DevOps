import { listReservations } from '../src/app/list-reservations';
import type { ReservationRepo } from '../src/domain/reservation-repo';
import { FakeReservationRepo } from '../src/infra/fake-reservation-repo';
import { testReservations } from './reservation-fixtures';

async function main(): Promise<void> {
  const mode = process.argv[2];
  if (process.argv.length !== 3 || (mode !== 'fake' && mode !== 'cosmos')) {
    throw new Error('Usage: npm run demo:reservations -- fake|cosmos');
  }

  let reservationRepo: ReservationRepo;
  if (mode === 'fake') {
    reservationRepo = new FakeReservationRepo(testReservations);
    console.log('Adapter: FakeReservationRepo');
  } else {
    // Load Cosmos composition only when requested; fake mode needs no Azure settings.
    const { getReservationRepo } =
      await import('../src/config/composition-root.js');
    reservationRepo = getReservationRepo();
    console.log('Adapter: CosmosReservationRepo');
  }

  const result = await listReservations({
    reservationRepo,
    authContext: {
      authenticated: true,
      scopes: [],
      roles: ['Staff'],
      subject: 'demo-staff',
    },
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
