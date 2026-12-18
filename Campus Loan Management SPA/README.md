# Campus Device Loan Management SPA

A Vue and TypeScript single-page application for browsing devices available through
the campus loan service.

## Development

Install dependencies and start the Vite development server:

```sh
npm ci
npm run dev
```

Configure the local Auth0 Single Page Application and API URLs in the ignored
`.env.local` file. A starter file is included; replace the marked values with the
Auth0 SPA client ID, the deployed Reservations Function URL, and the exact namespaced
roles claim configured in Auth0. The API audience and issuer in the starter match the
Reservation and Devices Services.

```dotenv
VITE_AUTH0_DOMAIN=dev-x8qpb3exqx7f6t03.us.auth0.com
VITE_AUTH0_CLIENT_ID=YOUR_AUTH0_SPA_CLIENT_ID
VITE_AUTH0_AUDIENCE=https://api.campusloan.cb06
VITE_AUTH0_ROLES_CLAIM=https://your-namespace.example/roles
VITE_DEVICES_SERVICE=http
VITE_DEVICES_BASE_URL=https://YOUR_DEVICES_FUNCTION_APP.azurewebsites.net/api
VITE_RESERVATIONS_BASE_URL=https://YOUR_RESERVATIONS_FUNCTION_APP.azurewebsites.net/api
```

Create an Auth0 **Single Page Application** and allow the local origin
`http://localhost:5173` in its Allowed Callback URLs, Allowed Logout URLs, and
Allowed Web Origins. Add the deployed SPA static website origin to the same lists
before deployment. The SPA client ID is public; never put an Auth0 client secret in
Vite configuration.

Configure the Auth0 API for audience `https://api.campusloan.cb06` with RBAC enabled.
Grant students the `create:reservations` permission; staff do not need a reservation
permission because their API actions are restricted to collection and return updates.
Create a Post Login Action, add it to the Login flow, and set the assigned roles in
both tokens. The claim must exactly match `VITE_AUTH0_ROLES_CLAIM` and
`AUTH0_ROLES_CLAIM`:

```js
exports.onExecutePostLogin = async (event, api) => {
  const roles = event.authorization?.roles;
  if (!Array.isArray(roles)) return;

  const claim = 'https://api.campusloan.cb06/roles';
  api.idToken.setCustomClaim(claim, roles);
  api.accessToken.setCustomClaim(claim, roles);
};
```

Also assign the user a `Student` or `Staff` role in Auth0. The SPA reads the role
from the ID token; adding it only to the access token will still show the
unassigned-role message. Set `AUTH0_ROLES_CLAIM` to the same claim name in the
Reservation Service.

Signed-in students and staff get availability from the Reservations Service, which
subtracts reservations not yet returned from total device inventory. Anonymous users
can browse the catalogue without seeing quantities. Return actions restore the item
to the available count.

The Reservation Service also needs an Auth0 Machine-to-Machine application authorized
for `read:availability`; configure its client ID and secret only in the Function App's
server-side settings. It uses this permission to read total inventory, while the
Reservations API computes availability for signed-in Student and Staff roles.
Configure CORS on both Function Apps to allow the SPA origin and
`http://localhost:5173` for local development. For example:

```sh
az functionapp cors add --resource-group YOUR_RESOURCE_GROUP \
  --name YOUR_DEVICES_FUNCTION_APP \
  --allowed-origins http://localhost:5173 https://YOUR_SPA_STATIC_WEBSITE
az functionapp cors add --resource-group YOUR_RESOURCE_GROUP \
  --name YOUR_RESERVATIONS_FUNCTION_APP \
  --allowed-origins http://localhost:5173 https://YOUR_SPA_STATIC_WEBSITE
```

Set the same `AUTH0_ISSUER` and `AUTH0_AUDIENCE` values on the Devices Function App.
The Reservation Service Bicep template configures its Auth0 role claim and M2M client
settings; its client secret is a secure deployment parameter. Do not copy that secret
to `.env.local`, GitHub repository variables, or any `VITE_` variable.

If an authenticated request to the Devices API returns `503 Token verification
service unavailable`, check the Function App's application settings. Set
`AUTH0_ISSUER` to the Auth0 issuer URL including its trailing slash (for example
`https://dev-x8qpb3exqx7f6t03.us.auth0.com/`) and `AUTH0_AUDIENCE` to
`https://api.campusloan.cb06`, then restart the Function App. Anonymous catalogue
requests do not validate tokens, so they can still return `200` when these settings
are missing or invalid.

If the SPA says the account has no Student or Staff role, confirm
`VITE_AUTH0_ROLES_CLAIM` matches the namespaced claim added by the Auth0 Post Login
Action, and that the Action writes the role to the **ID token**. Vite embeds this
setting in the static build, so rebuild and redeploy the SPA after changing it.

The API roots must end in `/api`; the app appends `/devices` or `/reservations`.
For GitHub Actions builds, add `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`,
`VITE_AUTH0_AUDIENCE`, `VITE_AUTH0_ROLES_CLAIM`, `VITE_DEVICES_BASE_URL`, and
`VITE_RESERVATIONS_BASE_URL` as repository variables. These are public SPA
configuration values; the M2M client secret stays only in server-side settings.

For an offline empty catalogue, use:

```dotenv
VITE_DEVICES_SERVICE=fake
```

## Commands

```sh
npm run typecheck
npm run build
npm test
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
