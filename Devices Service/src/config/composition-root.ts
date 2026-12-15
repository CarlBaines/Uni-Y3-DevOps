// The composition root connects concrete infrastructure adapters to application
// use cases, keeping configuration and construction out of business logic.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ListDevicesDeps } from '../app/list-devices';
import { DeviceRepo } from '../domain/device-repo';
import { CosmosDeviceRepo } from '../infra/cosmos-device-repo';

const loadLocalSettings = (): void => {
  const settingsPath = resolve(process.cwd(), 'local.settings.json');
  if (!existsSync(settingsPath)) {
    return;
  }

  try {
    const settings = JSON.parse(readFileSync(settingsPath, 'utf8')) as {
      Values?: Record<string, unknown>;
    };

    for (const [name, value] of Object.entries(settings.Values ?? {})) {
      if (
        (process.env[name] === undefined || process.env[name]?.trim() === '') &&
        typeof value === 'string'
      ) {
        process.env[name] = value;
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Unable to load local.settings.json: ${message}`);
  }
};

loadLocalSettings();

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
