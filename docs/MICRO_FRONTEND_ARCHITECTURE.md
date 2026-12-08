# Forge & Form Micro Frontend Architecture

## Decision

Use Next.js Multi-Zones with three independently buildable and deployable
Next.js App Router applications:

1. **Website zone** — the existing `Forge-Form-Frontend` Vercel project and
   canonical public website.
2. **Booking zone** — an independently deployed app that owns
   `/book-consultation`.
3. **Admin zone** — an independently deployed app that owns `/admin/*`.

Do not use Module Federation. The website is server-rendered with Next.js
App Router and uses existing shared styling/assets; there is no requirement
for runtime component composition. Separate Next.js zone deployments provide
clear ownership and independent builds with less runtime coupling.

The current frontend remains the default zone. No production path is routed to
a new app until its independent deployment has passed preview and production
verification. Route rewrites are a release-time operation using actual Vercel
project domains; guessed domains or placeholder destinations must not be
enabled in production.

## Application responsibilities

### Website

Owns `/`, `/about`, `/programs`, `/programs/[slug]`, `/trainers`,
`/trainers/[slug]`, `/testimonials`, `/blog`, `/blog/[slug]`, `/locations`,
`/contact`, `/privacy-policy`, `/terms`, and generated SEO resources. The
website owns public page metadata and uses only published/active API content.
Existing local photography can remain decorative. Local demo people, reviews,
and articles are not content fallbacks.

### Booking

Owns `/book-consultation`. It fetches active programs from the backend and
submits a consultation request to `POST /api/v1/bookings`. A successful POST
means the request was received; `PENDING` must remain visible as pending and
must never be styled or described as a confirmed appointment. The sample times
in the existing UI are not backend availability and are not represented as
confirmed slots.

### Admin

Owns `/admin/*`. Its initial supported surface is login/session, dashboard
overview, booking list/status/assignment, contact enquiry list/detail/status,
program and trainer create/update/soft-delete, testimonial and blog
list/create/update/delete, location list/create/update, and the available
notification and analytics views.

The current API does not expose admin list endpoints for programs/trainers or
location deletion. These must remain unavailable until the backend adds
appropriate endpoints. Location/blog write forms need the corresponding
category identifiers from public category APIs where required. No fabricated
admin operation is permitted.

## Routing and navigation

The public hostname remains the browser entry point. Zone ownership is:

| Browser path | Owner |
|---|---|
| `/book-consultation` | Booking zone |
| `/admin/*` | Admin zone |
| all existing public/legal routes | Website zone |

Use cross-zone browser navigation with ordinary links. Shared navbar/footer
links use the canonical paths above, so navigation works after reload and does
not rely on a remote JavaScript runtime. Keep direct access and refresh
functional by deploying each zone with the same base path it owns.

For Vercel, keep the current Website project/root/build untouched. Deploy each
new zone as a separate project. Configure its root directory and shared
workspace/package source access explicitly. After deployment, add precise
rewrites for the owned paths to the actual zone deployment domains in the
Website project's Vercel routing configuration. The rewrite must preserve the
path and query string. Test both direct requests and in-app navigation on
preview deployments before changing production routing. Keep a documented
rollback that removes the rewrite and restores the current Website route.

Static assets remain scoped to their zone's own public directory, with
zone-unique paths where possible. Shared brand assets should be packaged or
copied as build inputs, not fetched from another zone's private `.next`
directory.

## Shared infrastructure

Keep stable cross-zone code in a small internal shared package:

```text
Forge-Form-Frontend/
  src/                         # Existing website (preserved as current root)
  apps/
    booking/                   # Independent booking Next.js app
    admin/                     # Independent admin Next.js app
  packages/
    shared/
      src/
        api/                   # Typed transport and endpoint contracts
        auth/                  # Server-side auth/session helpers; admin only
        components/            # Brand chrome and portable UI primitives
        config/                # Shared safe public configuration
        styles/                # Design tokens and shared base styles
        validation/            # Shared frontend input validation
        types/                 # API response/request types
```

The current website's root app is not moved into a monorepo workspace during
the initial migration. This avoids changing the existing Vercel project's
root directory and build semantics. New applications should consume shared
source through explicit, reproducible workspace/package configuration and
must build independently. A later repository-wide workspace conversion
requires a separate deployment preview and is not an implicit part of the
routing migration.

Reuse shared navigation/footer and design tokens, but do not import app
components or Next.js internals across deployment boundaries. Each application
owns page-specific loading/error/empty states and responsive layouts.

## REST integration and communication

All zones communicate with the existing FastAPI backend over HTTPS REST. The
browser must never connect to Kafka. Use one shared typed API request pattern,
with `NEXT_PUBLIC_API_BASE_URL` containing only the backend origin and the
`/api/v1` prefix added centrally. Public requests use a bounded cache lifetime
and revalidation; submission and authenticated requests are not cached.

Use actual contracts:

- Public content: programs, categories, trainers, testimonials, blog/categories,
  and locations as described in
  [MICRO_FRONTEND_ANALYSIS.md](./MICRO_FRONTEND_ANALYSIS.md).
- Booking: `POST /bookings`, with `Idempotency-Key`; preserve its `{id,
  message}` response and pending-request semantics.
- Contact: `POST /contact` (not `/contact-enquiries`), preserving existing
  contact field names and `{id, message}` response.
- Admin: `/auth/*`, `/admin/bookings`, `/admin/contacts`, `/admin/programs`,
  `/admin/trainers`, `/admin/testimonials`, `/admin/blog`,
  `/admin/locations`, `/admin/notifications`, and `/admin/analytics/*` only
  where implemented by the backend.

Validate response shape at the API boundary. Handle unavailable API,
validation failures, empty public lists, missing records, and optional images
explicitly. Do not silently substitute local demo content for failed or empty
backend responses.

## Authentication and authorization

The backend remains the authorization authority. The dashboard must not store
access or refresh tokens in local storage, session storage, or readable
JavaScript cookies. Prefer a same-origin Next.js server-side BFF: login and
refresh tokens are held in `HttpOnly`, `Secure`, `SameSite` cookies; server
handlers attach access tokens to backend calls and rotate the opaque refresh
token through `/auth/refresh`. Logout revokes the refresh token. Verify role
membership through `/auth/me`; backend role checks continue to protect every
administrative operation.

Because refresh/logout currently accept tokens in JSON and no cookie-based
session API exists, the BFF must keep tokens server-side and must not forward
them to the client. Protect state-changing BFF routes with same-origin checks
and JSON-only requests. If the deployment's host/path topology cannot provide
a safe same-origin session boundary, make a backward-compatible backend
cookie/session addition a prerequisite rather than falling back to insecure
browser storage.

## Booking, contact, and Kafka workflows

Booking and contact submissions use REST exclusively. PostgreSQL transactions
and the transactional outbox remain backend-owned:

```text
Browser zone -> FastAPI -> PostgreSQL domain row + event_outbox transaction
             -> outbox publisher -> configured Kafka-compatible broker
             -> notification consumer -> configured email provider
```

Do not move outbox, broker, event schemas, retry/deduplication, or email logic
into any frontend. Local Redpanda is a development setup only; production
broker and worker health must be verified in Render/provider configuration
before claiming the workflow is live.

## Environment and deployment

Each zone needs a separately configured `NEXT_PUBLIC_API_BASE_URL` set to the
backend origin only. Admin server-side code must not expose JWT secrets,
refresh tokens, or backend credentials. Backend `FRONTEND_URL` and
`CORS_ORIGINS` must contain the verified public origins of zones that call the
API from browsers; server-only calls do not require browser CORS. Keep existing
production environment values intact and add only verified origins.

Keep Render API, Neon database, migrations, outbox worker, notification worker,
and broker settings unchanged for the frontend migration. Do not add a new
database, run production migrations, or modify worker logic as part of this
architecture.

Deployment steps and verification gates are in
[MICRO_FRONTEND_DEPLOYMENT.md](./MICRO_FRONTEND_DEPLOYMENT.md). No zone is
considered production-ready until its Vercel deployment, rewrites, assets,
API/CORS behavior, and rollback have been tested.

## Rollout and rollback

1. Keep the existing website deployment/build as the baseline.
2. Build and deploy Booking and Admin independently to Vercel previews.
3. Test direct URLs, refresh, assets, API forms, and auth/admin permissions.
4. Configure preview rewrites and test route ownership and fallbacks.
5. Deploy zone projects to production without enabling the main rewrite.
6. Add one production rewrite at a time after a smoke test.
7. Roll back by removing that rewrite; the existing website remains the default.

The migration has no database changes. Backend endpoint additions, if later
needed for missing admin features or a session design that cannot be safely
implemented in the BFF, require separate backward-compatible API review.
