export type Auth0Settings = {
  readonly domain: string;
  readonly clientId: string;
  readonly audience: string;
  readonly rolesClaim: string;
};

export type AppSettings = {
  readonly auth0: Auth0Settings;
  readonly reservationsBaseUrl: string;
} & (
  | {
      readonly devicesService: 'fake';
    }
  | {
      readonly devicesService: 'http';
      readonly devicesBaseUrl: string;
    }
);

export type PublicEnvironment = Readonly<
  Record<string, string | boolean | undefined>
>;

export function parseAppSettings(env: PublicEnvironment): AppSettings {
  const serviceValue = readString(env.VITE_DEVICES_SERVICE).toLowerCase();
  const devicesService = serviceValue === '' ? 'http' : serviceValue;
  if (devicesService !== 'fake' && devicesService !== 'http') {
    throw new Error(
      'VITE_DEVICES_SERVICE must be either "fake" or "http" when set.',
    );
  }

  const common = {
    auth0: {
      domain: parseAuth0Domain(readString(env.VITE_AUTH0_DOMAIN)),
      clientId: requiredString(
        env.VITE_AUTH0_CLIENT_ID,
        'VITE_AUTH0_CLIENT_ID',
      ),
      audience: requiredString(env.VITE_AUTH0_AUDIENCE, 'VITE_AUTH0_AUDIENCE'),
      rolesClaim: requiredString(
        env.VITE_AUTH0_ROLES_CLAIM,
        'VITE_AUTH0_ROLES_CLAIM',
      ),
    },
    reservationsBaseUrl: parseApiBaseUrl(
      readString(env.VITE_RESERVATIONS_BASE_URL),
      'VITE_RESERVATIONS_BASE_URL',
    ),
  };

  if (devicesService === 'fake') return { ...common, devicesService };
  return {
    ...common,
    devicesService,
    devicesBaseUrl: parseApiBaseUrl(
      readString(env.VITE_DEVICES_BASE_URL),
      'VITE_DEVICES_BASE_URL',
    ),
  };
}

function parseAuth0Domain(value: string): string {
  if (value === '') {
    throw new Error('VITE_AUTH0_DOMAIN is required.');
  }

  let url: URL;
  try {
    url = new URL(value.includes('://') ? value : `https://${value}`);
  } catch {
    throw new Error('VITE_AUTH0_DOMAIN must be a valid Auth0 domain.');
  }

  if (
    url.protocol !== 'https:' ||
    url.username !== '' ||
    url.password !== '' ||
    url.pathname !== '/' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error('VITE_AUTH0_DOMAIN must be an HTTPS host without a path.');
  }
  return url.host;
}

function parseApiBaseUrl(value: string, name: string): string {
  if (value === '') {
    throw new Error(`${name} is required.`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be an absolute URL.`);
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error(`${name} must be a plain HTTP(S) URL.`);
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  if (!pathname.endsWith('/api')) {
    throw new Error(`${name} must end with the Functions /api path.`);
  }
  url.pathname = pathname;
  return url.toString().replace(/\/$/, '');
}

function requiredString(
  value: string | boolean | undefined,
  name: string,
): string {
  const stringValue = readString(value);
  if (stringValue === '' || stringValue.startsWith('REPLACE_WITH_')) {
    throw new Error(`${name} must be configured before starting the SPA.`);
  }
  return stringValue;
}

function readString(value: string | boolean | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

export const appSettings = parseAppSettings(import.meta.env);
