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

## Azure static website

Deploy the storage account and static website configuration from the repository root:

```sh
az deployment group create \
  --resource-group YOUR_RESOURCE_GROUP \
  --template-file "Campus Loan Management SPA/iac/main.bicep" \
  --parameters storageAccountName=YOUR_UNIQUE_STORAGE_ACCOUNT_NAME
```

The deployment outputs the storage account name. Configure the `VITE_DEVICES_BASE_URL`
GitHub repository variable with the deployed Devices Service API URL (including `/api`),
and the `AZURE_STORAGE_CONNECTION_STRING` repository secret with the storage account
connection string. On deployment, the workflow enables static website hosting and uploads
`dist/` to the `$web` container. After its first deployment, get the website URL with:

```sh
az storage account show \
  --name YOUR_STORAGE_ACCOUNT_NAME \
  --resource-group YOUR_RESOURCE_GROUP \
  --query primaryEndpoints.web \
  --output tsv
```

The Devices Service returns a JSON array from `GET /api/devices`. Each record
contains `id`, `name`, `description`, `category`, `brand`, `model`, `quantity` and
`updatedAt`.
