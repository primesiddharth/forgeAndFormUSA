# Micro Frontend Deployment

## Current safe state

The existing website remains the default `Forge-Form-Frontend` Next.js app and
its current Vercel project. The booking and admin apps are independently
buildable under `Forge-Form-Frontend/apps/booking` and
`Forge-Form-Frontend/apps/admin`. No production Vercel or Render configuration
was accessed or changed.

The Website Next.js rewrites are opt-in. Leave both zone origins unset to keep
all existing paths on the current deployment. Configure these build-time
environment variables only after the target Vercel projects are deployed and
tested:

- `BOOKING_ZONE_ORIGIN`: HTTPS origin of the Booking Vercel project.
- `ADMIN_ZONE_ORIGIN`: HTTPS origin of the Admin Vercel project.

The Next.js config validates these as bare HTTPS origins. The booking rewrite
owns `/book-consultation/*`. Admin rewrites own `/admin*`, `/api/auth/*`, and
`/api/admin-proxy/*`. Browser URLs remain on the existing public host; Vercel
proxies the owned paths to the configured zone origin.

## Local development

Use the existing backend instructions in
[`Forge-Form-Backend/README.md`](../Forge-Form-Backend/README.md). Local backend
Compose may start PostgreSQL and Redpanda; migrations and seeds must only be
run against a local/disposable database.

From `Forge-Form-Frontend`:

```powershell
npm ci
npm run dev
```

In separate terminals:

```powershell
cd apps/booking
npm ci
npm run dev
```

```powershell
cd apps/admin
npm ci
npm run dev
```

Set each zone's `NEXT_PUBLIC_API_BASE_URL` from its `.env.example`. The backend
local CORS allowlist must include the website (`localhost:3000`), booking
(`localhost:3001`), and admin (`localhost:3002`) origins. Never copy production
secrets into local env files.

The independent app package lockfiles use the local
`file:../../packages/shared` package. When setting a Vercel project's root to
one of the apps, enable the platform's setting that includes files outside
that root directory so the shared package is part of install/build input.

## Vercel project setup

1. Keep the existing Website project root directory, build command, output, and
   production domain unchanged.
2. Create separate Vercel projects for Booking and Admin from the same
   repository. Set roots to `Forge-Form-Frontend/apps/booking` and
   `Forge-Form-Frontend/apps/admin`; use `npm ci` and `npm run build`.
3. Configure `NEXT_PUBLIC_API_BASE_URL` separately for all three projects as
   the Render backend origin only, then redeploy.
4. Configure and test the zone projects on preview domains first. Verify
   direct route loading, page refresh, images, API calls, booking pending
   messaging, admin login, refresh, logout, and authorization errors.
5. Add the actual zone deployment origins to the Website project's Vercel build
   environment. Deploy a preview and verify rewrites preserve path and query
   string, and that Admin BFF cookies are set on the canonical public host.
6. Only after the preview tests pass, configure the same origins in production,
   deploy, and smoke-test each rewritten path.
7. Roll back by unsetting the corresponding origin variable and redeploying
   Website. The original booking route remains in the Website app as a
   non-disposable fallback. No user-facing URL or existing site domain needs
   to change.

Do not store target URLs or service credentials in committed configuration.
The zone origin variables are not `NEXT_PUBLIC_` because they are used only by
Next.js routing at build/deployment time.

## Render and backend configuration

Do not change the Render API service, Neon database, migration state, outbox
publisher, notification worker, or broker during the frontend rollout. Before
production routing, confirm the current backend URL and current CORS values in
Render. Add only the verified browser origins if direct browser requests from
the new zones require them; do not overwrite existing origins or environment
variables.

The Admin BFF makes API requests server-side, but the Booking zone and public
Website browser forms call the backend from the browser. Confirm HTTPS,
preflight, allowed headers (`Authorization`, `Content-Type`,
`Idempotency-Key`), and exact CORS origins in a preview using non-production
test data. Do not execute test submissions against production customer data.

The backend deployment guide references a `render.yaml` blueprint that is not
present in the inspected source tree. No production broker or worker status
was verified; confirm these details in Render and the configured Kafka
provider before claiming end-to-end notification delivery.

## Environment files

- Website: `Forge-Form-Frontend/.env.example`
- Booking: `Forge-Form-Frontend/apps/booking/.env.example`
- Admin: `Forge-Form-Frontend/apps/admin/.env.example`
- Backend: `Forge-Form-Backend/.env.example`

The frontend zones require only `NEXT_PUBLIC_API_BASE_URL`; the Website also
supports optional `BOOKING_ZONE_ORIGIN` and `ADMIN_ZONE_ORIGIN`. Backend
settings are documented in its example file. Keep `.env`, `.env.local`, and
platform secret values out of source control.
