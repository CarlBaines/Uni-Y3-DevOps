// The composition root connects concrete infrastructure adapters to application
// use cases, keeping configuration and construction out of business logic.
import type { ListReservationsDeps } from '../app/list-reservations';
import type { ReservationRepo } from '../domain/reservation-repo';
import { CosmosReservationRepo } from '../infra/cosmos-reservation-repo';

// Cosmos account endpoint, database and container names. The container uses /id.
const COSMOS_OPTIONS = {
  endpoint: process.env.COSMOS_ENDPOINT || '',
  databaseId: process.env.COSMOS_DATABASE_ID || '',
  containerId: process.env.COSMOS_CONTAINER_ID || '',
};

// Return only non-secret target values for command-line summaries.
export const getCosmosTarget = () => ({
  endpoint: COSMOS_OPTIONS.endpoint,
  databaseId: COSMOS_OPTIONS.databaseId,
  containerId: COSMOS_OPTIONS.containerId,
});

let cachedReservationRepo: ReservationRepo | null = null;

export const getReservationRepo = (): ReservationRepo => {
  if (!cachedReservationRepo) {
    const key = process.env.COSMOS_KEY;
    if (!key || key.trim() === '') {
      throw new Error(
        'COSMOS_KEY must be set to a non-empty Cosmos DB account key.',
      );
    }

    cachedReservationRepo = new CosmosReservationRepo({
      ...COSMOS_OPTIONS,
      key,
    });
  }
  return cachedReservationRepo;
};

export const createListReservationsDeps = (): ListReservationsDeps => ({
  reservationRepo: getReservationRepo(),
});

// const ciFailure: number = 'deliberate build failure for CI testing';
