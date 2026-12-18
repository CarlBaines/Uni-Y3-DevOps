// The composition root connects concrete infrastructure adapters to application
// use cases, keeping configuration and construction out of business logic.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { ListReservationsDeps } from '../app/list-reservations';
import type { AuthContext } from '../app/auth-context';
import type { ReservationRepo } from '../domain/reservation-repo';
import { CosmosReservationRepo } from '../infra/cosmos-reservation-repo';
import {
  OAuth2Validator,
  TokenVerificationUnavailableError,
} from '../infra/oauth2-validator';
import { OAuth2ClientCredentials } from '../infra/oauth2-client-credentials';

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

const AUTH0_OPTIONS = {
  issuer: process.env.AUTH0_ISSUER || '',
  audience: process.env.AUTH0_AUDIENCE || '',
  rolesClaim: process.env.AUTH0_ROLES_CLAIM || '',
  devicesClientId: process.env.AUTH0_DEVICES_CLIENT_ID || '',
  devicesClientSecret: process.env.AUTH0_DEVICES_CLIENT_SECRET || '',
};

// Return only non-secret target values for command-line summaries.
export const getCosmosTarget = () => ({
  endpoint: COSMOS_OPTIONS.endpoint,
  databaseId: COSMOS_OPTIONS.databaseId,
  containerId: COSMOS_OPTIONS.containerId,
});

let cachedReservationRepo: ReservationRepo | null = null;
let cachedOAuth2Validator: OAuth2Validator | null = null;
let cachedDevicesTokenProvider: OAuth2ClientCredentials | null = null;

const getOAuth2Validator = (): OAuth2Validator => {
  if (!cachedOAuth2Validator) {
    const { issuer, audience, rolesClaim } = AUTH0_OPTIONS;
    if (!issuer.trim() || !audience.trim() || !rolesClaim.trim()) {
      throw new TokenVerificationUnavailableError(
        'AUTH0_ISSUER, AUTH0_AUDIENCE, and AUTH0_ROLES_CLAIM must be configured.',
      );
    }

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
      rolesClaim,
      jwksUri: new URL('.well-known/jwks.json', issuerUrl).toString(),
    });
  }
  return cachedOAuth2Validator;
};

export const validateAccessToken = (token: string): Promise<AuthContext> =>
  getOAuth2Validator().validate(token);

export const getDevicesServiceAccessToken = async (): Promise<string> => {
  if (!cachedDevicesTokenProvider) {
    const {
      issuer,
      audience,
      devicesClientId,
      devicesClientSecret,
    } = AUTH0_OPTIONS;
    if (
      !issuer.trim() ||
      !audience.trim() ||
      !devicesClientId.trim() ||
      !devicesClientSecret.trim()
    ) {
      throw new TokenVerificationUnavailableError(
        'Auth0 M2M credentials for the Devices Service must be configured.',
      );
    }

    cachedDevicesTokenProvider = new OAuth2ClientCredentials({
      issuer,
      audience,
      clientId: devicesClientId,
      clientSecret: devicesClientSecret,
      scope: process.env.DEVICES_API_SCOPE || 'read:availability',
    });
  }
  return cachedDevicesTokenProvider.getAccessToken();
};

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

export const createListReservationsDeps = async (
  token: string,
): Promise<ListReservationsDeps> => {
  const authContext = await validateAccessToken(token);

  return {
    reservationRepo: getReservationRepo(),
    authContext,
  };
};

// const ciFailure: number = 'deliberate build failure for CI testing';
