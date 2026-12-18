// The composition root connects concrete infrastructure adapters to application
// use cases, keeping configuration and construction out of business logic.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ListDevicesDeps } from '../app/list-devices';
import type { AuthContext } from '../app/auth-context';
import type { DeviceRepo } from '../domain/device-repo';
import { CosmosDeviceRepo } from '../infra/cosmos-device-repo';
import {
  OAuth2Validator,
  TokenVerificationUnavailableError,
} from '../infra/oauth2-validator';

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

// The Cosmos container uses /id.
const COSMOS_OPTIONS = {
  endpoint: process.env.COSMOS_ENDPOINT || '',
  databaseId: process.env.COSMOS_DATABASE_ID || '',
  containerId: process.env.COSMOS_CONTAINER_ID || '',
};

const AUTH0_OPTIONS = {
  issuer: process.env.AUTH0_ISSUER || '',
  audience: process.env.AUTH0_AUDIENCE || '',
};

// Return only non-secret target values for command-line summaries.
export const getCosmosTarget = () => ({
  endpoint: COSMOS_OPTIONS.endpoint,
  databaseId: COSMOS_OPTIONS.databaseId,
  containerId: COSMOS_OPTIONS.containerId,
});

let cachedDeviceRepo: DeviceRepo | null = null;
let cachedOAuth2Validator: OAuth2Validator | null = null;

const getOAuth2Validator = (): OAuth2Validator => {
  if (!cachedOAuth2Validator) {
    const { audience } = AUTH0_OPTIONS;
    const configuredIssuer = AUTH0_OPTIONS.issuer.trim();
    if (!configuredIssuer || !audience.trim()) {
      throw new TokenVerificationUnavailableError(
        'AUTH0_ISSUER and AUTH0_AUDIENCE must be configured.',
      );
    }
    const issuer = configuredIssuer.endsWith('/')
      ? configuredIssuer
      : `${configuredIssuer}/`;

    let issuerUrl: URL;
    try {
      issuerUrl = new URL(issuer);
    } catch {
      throw new TokenVerificationUnavailableError(
        'AUTH0_ISSUER must be a valid HTTPS URL.',
      );
    }

    if (issuerUrl.protocol !== 'https:') {
      throw new TokenVerificationUnavailableError(
        'AUTH0_ISSUER must use HTTPS.',
      );
    }

    cachedOAuth2Validator = new OAuth2Validator({
      issuer,
      audience,
      jwksUri: new URL('.well-known/jwks.json', issuerUrl).toString(),
    });
  }
  return cachedOAuth2Validator;
};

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

export const createListDevicesDeps = async (
  token: string | null,
): Promise<ListDevicesDeps> => {
  const authContext: AuthContext = token
    ? await getOAuth2Validator().validate(token)
    : { authenticated: false, scopes: [] };

  return {
    deviceRepo: getDeviceRepo(),
    authContext,
  };
};

// const ciFailure: number = 'deliberate build failure for CI testing';
