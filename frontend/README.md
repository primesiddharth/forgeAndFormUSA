# Forge & Form Personal Training

The workspace contains a Next.js public website, independent Booking and Admin
Next.js zones, a shared frontend package, and the FastAPI backend in
`../Forge-Form-Backend/`.

## Frontend zones

| App | Folder | Local port | Responsibility |
|---|---|---:|---|
| Website | `Forge-Form-Frontend/` | 3000 | Public pages, SEO, contact |
| Booking | `Forge-Form-Frontend/apps/booking/` | 3001 | Consultation request wizard |
| Admin | `Forge-Form-Frontend/apps/admin/` | 3002 | Protected operations and content |
| Shared | `Forge-Form-Frontend/packages/shared/` | — | API transport, content contracts, design tokens, brand chrome, validation |

Each Next.js app has its own `package.json`, lockfile, build, and `.env.example`.
Run `npm ci` and `npm run build` in the relevant app directory. The Website
project remains the existing Vercel project. Optional same-host Multi-Zone
rewrites require the actual `BOOKING_ZONE_ORIGIN` and `ADMIN_ZONE_ORIGIN`
Vercel project origins; leave them unset until deployment previews have been
verified.

The main website's existing `/book-consultation` page remains available as a
safe fallback until the Booking zone is configured. The Admin zone stores
tokens only in server-set `HttpOnly` cookies and proxies protected backend
requests; backend role checks remain authoritative.

## Backend quick start

Prerequisites: Python 3.12+ and Docker Compose. From `../Forge-Form-Backend/`:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
docker compose up -d postgres redpanda
python -m alembic upgrade head
python -m scripts.seed_data
```

Start the API with `uvicorn app.main:app --reload`, or run the API and both
workers using Compose. Do not start both API options at the same time. The
development API docs are at `http://localhost:8000/docs`. The seed script and
tests are for local/disposable databases only.

Create the first administrator interactively with
`python -m scripts.create_admin`; there are no default credentials.

## API configuration

Every frontend zone uses `NEXT_PUBLIC_API_BASE_URL` as a backend origin only,
for example `http://localhost:8000`. The shared client adds `/api/v1`.
Frontend integration details, exact route contracts, and unsupported admin
operations are documented in [`../docs/API_INTEGRATION.md`](../docs/API_INTEGRATION.md).

Public content requests use the API; local demo people, reviews, and articles
are not runtime fallbacks. Contact uses the existing `POST /api/v1/contact`
contract (not `/contact-enquiries`). Booking uses `POST /api/v1/bookings` with
an idempotency key and remains pending until studio confirmation.

## Architecture and deployment

See:

- [`../docs/MICRO_FRONTEND_ANALYSIS.md`](../docs/MICRO_FRONTEND_ANALYSIS.md)
- [`../docs/MICRO_FRONTEND_ARCHITECTURE.md`](../docs/MICRO_FRONTEND_ARCHITECTURE.md)
- [`../docs/MICRO_FRONTEND_DEPLOYMENT.md`](../docs/MICRO_FRONTEND_DEPLOYMENT.md)
- [`../Forge-Form-Backend/docs/architecture.md`](../Forge-Form-Backend/docs/architecture.md)
- [`../Forge-Form-Backend/docs/kafka-events.md`](../Forge-Form-Backend/docs/kafka-events.md)

The backend's outbox, broker, and notification workers remain unchanged.
Local Redpanda configuration does not verify production broker availability.
Do not change Render/Neon production configuration or enable Vercel rewrites
until actual deployment origins and CORS values have been checked.

## Docker and Kubernetes (local)

The frontend Docker build context must be `Forge-Form-Frontend/` so each zone
can install its `file:` dependency on `packages/shared`. From the repository
root, build the three Node 22 images (the browser API origin is baked into the
Next.js bundles):

```powershell
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=. --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t forgeform-frontend-web:local Forge-Form-Frontend
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=apps/booking --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t forgeform-frontend-booking:local Forge-Form-Frontend
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=apps/admin --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 -t forgeform-frontend-admin:local Forge-Form-Frontend
```

Run all zones locally with `docker compose -f Forge-Form-Frontend/docker-compose.yml up --build`.
Open `http://localhost:3000`, `http://localhost:3001/book-consultation`, and
`http://localhost:3002/admin/login`. Browser requests use
`NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`; server-rendered API requests
use `API_INTERNAL_URL` (defaults to `http://host.docker.internal:8000`). Override
either variable in the environment when needed. Start the backend separately
if you want API calls to succeed.

For kind, the Ingress routes `/book-consultation` to Booking, `/admin` and its
auth/proxy endpoints to Admin, `/api/v1` to the existing `forgeform-api`
Service, and `/` to the website. Booking and Admin use distinct static asset
prefixes; build these image variants and load them into the kind cluster:

```powershell
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=. --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost -t forgeform-frontend-web:local Forge-Form-Frontend
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=apps/booking --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost --build-arg ASSET_PREFIX=/booking-assets -t forgeform-frontend-booking:local Forge-Form-Frontend
docker build -f Forge-Form-Frontend/docker/Dockerfile --build-arg APP_DIR=apps/admin --build-arg NEXT_PUBLIC_API_BASE_URL=http://localhost --build-arg ASSET_PREFIX=/admin-assets -t forgeform-frontend-admin:local Forge-Form-Frontend
kind load docker-image forgeform-frontend-web:local forgeform-frontend-booking:local forgeform-frontend-admin:local
kubectl apply -f Forge-Form-Frontend/k8s/
kubectl get pods,services
kubectl port-forward service/forgeform-frontend-web 3000:3000
```

In another terminal, verify the website with
`curl.exe -I http://localhost:3000/`. Port-forward Booking and Admin in turn
(`3001:3001` and `3002:3002`) and verify `/book-consultation` and
`/admin/login` return HTTP 200. To use the supplied Ingress, install an
Ingress-NGINX controller in kind and expose it on localhost; the manifest does
not install or configure a controller. `NEXT_PUBLIC_API_BASE_URL=http://localhost`
expects the API path `/api/v1` to be routed by that Ingress. These local
manifests do not modify Vercel, Render, Neon, or backend Kubernetes settings;
the API service must already exist in the same namespace for Ingress routing.
