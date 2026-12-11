# Shopping Cart Insights

Frontend SPA for reviewing canonical shopping cart insights served by `p2o_dt_data_api` (`GET /api/v1/data/shopping-carts/{reference}/insight`).

## Run locally

Use Node.js 22.12 or later in the Node 22 series, or Node.js 24. From PowerShell in this folder, install the locked dependencies and start Vite:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Press `Ctrl+C` in the terminal to stop the server.

The lockfile downloads the Bosch UI kit from [Bosch Artifactory](https://artifactory.boschdevcloud.com/artifactory/api/npm/lab000089-npm-release-local/). If installation returns HTTP 401 for an `@bosch` package, configure npm authentication for that registry using your Bosch Artifactory account, then retry `npm.cmd ci`.

## URL Routing

The app resolves shopping cart references directly from the URL path (Nginx is already configured with `try_files $uri $uri/ /index.html;` for SPA routes):

- **Wescale UUID (primary):** `http://localhost:5173/<wescale-uuid>`
- **PHL / SRM cart number:** `http://localhost:5173/<cart-number>?system=phl&client=011` (`system` and `client` are optional disambiguators)
- **Legacy query format (supported):** `http://localhost:5173/?SCID=<reference>&system=phl&client=011`

Opening `/` displays a lookup bar where you can enter a Wescale UUID or PHL/SRM number and navigate directly to `/<reference>`.

## Backend Configuration (`p2o_dt_data_api`)

By default, [src/services/P2ODTDataService.js](src/services/P2ODTDataService.js) calls the OpenShift `p2o-dt-data-api` service. To point to a local `p2o_dt_data_api` instance (default Compose port `8600`), create a gitignored `.env.local` file in the project root:

```dotenv
VITE_DATA_API_BASE_URL=http://localhost:8600
# Optional: only required if DATA_API_API_KEY is configured on p2o_dt_data_api
# VITE_DATA_API_KEY=your-api-key
```

Alternatively, local `src/data/credentials.json` (`{ "key_type": "X-API-Key", "api_key": "..." }`, gitignored) continues to be supported and takes precedence over `VITE_DATA_API_KEY`.

## Validation

Run lint and build before deploying:

```powershell
npm.cmd run lint
npm.cmd run build
```
