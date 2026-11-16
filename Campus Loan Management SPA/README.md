# Campus Device Loan Management SPA

A Vue and TypeScript single-page application for browsing devices available through
the campus loan service.

## Development

Install dependencies and start the Vite development server:

```sh
npm ci
npm run dev
```

The application uses the deployed Devices Service by default. Configure its public
API root in `.env`:

```dotenv
VITE_DEVICES_SERVICE=http
VITE_DEVICES_BASE_URL=https://YOUR_FUNCTION_APP.azurewebsites.net/api
```

The API root must end in `/api`; the application appends `/devices`. No credentials
belong in `.env` because Vite exposes these values to browser code.

For an offline empty catalogue, use:

```dotenv
VITE_DEVICES_SERVICE=fake
```

## Commands

```sh
npm run type-check
npm run build
npm run preview
npm run demo:domain
```

The Devices Service returns a JSON array from `GET /api/devices`. Each record
contains `id`, `name`, `description`, `category`, `brand`, `model`, `quantity` and
`updatedAt`.
