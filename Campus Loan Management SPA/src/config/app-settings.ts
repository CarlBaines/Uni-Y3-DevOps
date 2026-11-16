export type AppSettings =
  | {
      readonly devicesService: 'fake';
    }
  | {
      readonly devicesService: 'http';
      readonly devicesBaseUrl: string;
    };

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

  if (devicesService === 'fake') return { devicesService };
  return {
    devicesService,
    devicesBaseUrl: parseFunctionsBaseUrl(
      readString(env.VITE_DEVICES_BASE_URL),
    ),
  };
}

function parseBoolean(
  value: string | boolean | undefined,
  name: string,
): boolean {
  if (value === undefined || value === '' || value === false) return false;
  if (value === true || value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`${name} must be either "true" or "false" when set.`);
}

function parseFunctionsBaseUrl(value: string): string {
  if (value === '') {
    throw new Error(
      'VITE_DEVICES_BASE_URL is required for the HTTP device service.',
    );
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('VITE_DEVICES_BASE_URL must be an absolute URL.');
  }

  if (
    (url.protocol !== 'http:' && url.protocol !== 'https:') ||
    url.username !== '' ||
    url.password !== '' ||
    url.search !== '' ||
    url.hash !== ''
  ) {
    throw new Error(
      'VITE_DEVICES_BASE_URL must be a plain HTTP(S) URL without credentials, query or fragment.',
    );
  }

  const pathname = url.pathname.replace(/\/+$/, '');
  if (!pathname.endsWith('/api')) {
    throw new Error(
      'VITE_DEVICES_BASE_URL must end with the Functions /api path.',
    );
  }

  url.pathname = pathname;
  return url.toString().replace(/\/$/, '');
}

function readString(value: string | boolean | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

export const appSettings = parseAppSettings(import.meta.env);
