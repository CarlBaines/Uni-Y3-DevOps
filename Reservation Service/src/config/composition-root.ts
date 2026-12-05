// The composition root connects concrete infrastructure adapters to application
// use cases, keeping configuration and construction out of business logic.
import { ListDevicesDeps } from '../app/list-reservations';
import { DeviceRepo } from '../domain/reservation-repo';
import { CosmosDeviceRepo } from '../infra/cosmos-reservation-repo';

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

let cachedDeviceRepo: DeviceRepo | null = null;

export const getDeviceRepo = (): DeviceRepo => {
  if (!cachedDeviceRepo) {
    const key = process.env.COSMOS_KEY;
    if (!key || key.trim() === '') {
      throw new Error(
        'COSMOS_KEY must be set to a non-empty Cosmos DB account key.',
      );
    }

    cachedDeviceRepo = new CosmosDeviceRepo({ ...COSMOS_OPTIONS, key });
  }
  return cachedDeviceRepo;
};

export const createListDevicesDeps = (): ListDevicesDeps => ({
  deviceRepo: getDeviceRepo(),
});

// const ciFailure: number = 'deliberate build failure for CI testing';
