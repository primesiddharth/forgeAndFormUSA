# Forge & Form Micro Frontend Analysis

## Scope and evidence

This analysis reflects the source currently present in `Forge-Form-Frontend/` and
`Forge-Form-Backend/`, including the backend API documentation and route
implementations. It does not infer live Vercel or Render settings from local
configuration. The workspace contains local environment files; their values
were not inspected.

## Current architecture

### Frontend

There is one Next.js 15 App Router application using React 19, TypeScript, and
Tailwind CSS 4. It is a client-facing, mostly statically composed website with
these routes:

- `/`, `/about`
- `/programs`, `/programs/[slug]`
- `/trainers`, `/trainers/[slug]`
- `/testimonials`
- `/blog`, `/blog/[slug]`
- `/locations`, `/contact`, `/book-consultation`
- `/privacy-policy`, `/terms`, plus generated `robots.txt` and `sitemap.xml`

`src/app/layout.tsx` provides page metadata, JSON-LD, the shared navbar, footer,
smooth scrolling, and global styles. The UI components, animations, local image
assets, and branding live under `src/components/`, `src/data/`, and `public/`.
The booking form is a five-step client component; the contact form is a
client-side form. Both call service modules backed by a shared fetch helper.

Programs, trainers, testimonials, and blog pages currently render local
TypeScript datasets. Some demo content explicitly identifies trainers and
testimonials as unverified. The current forms already POST to the backend:
booking uses an idempotency key and labels submitted requests as unconfirmed;
contact submits the existing contact fields. The content service functions
exist but are not used by the pages. There is no admin frontend.

### Backend

The backend is a modular FastAPI application under
`Forge-Form-Backend/app/`, with Pydantic v2, asynchronous SQLAlchemy 2, and
PostgreSQL/Neon. Alembic owns schema changes. Authentication uses Argon2
password hashes, short-lived JWT access tokens, rotating opaque refresh tokens,
and database-backed roles. Admin endpoints accept bearer access tokens and
allow `STAFF`, `ADMIN`, or `SUPER_ADMIN`.

The database models and schema documentation cover users and roles, programs
and categories, trainers, bookings and status history, contact enquiries,
testimonials, blog categories and posts, locations, notifications, marketing
events, the transactional event outbox, and processed-event deduplication.

### Backend asynchronous workflows

Booking and contact handlers persist their domain record and outbox event in
one database transaction. A separate outbox worker publishes events to a
Kafka-compatible broker; a notification worker handles notification events
with retries and deduplication. Local Compose configures Redpanda. The source
does not establish which broker or workers, if any, are currently configured
in production. The API can accept requests while Kafka is unavailable because
the outbox buffers events.

## Existing API surface

All paths below are prefixed with `/api/v1`.

### Public

| Method | Path | Actual contract / notes |
|---|---|---|
| POST | `/contact` | Accepts `name`, `email`, `phone`, `program`, `goals`, `preferredContact`, `message`; returns `{id, message}`. The implementation and frontend integration guide use this path, not `/contact-enquiries`. |
| POST | `/bookings` | Accepts `name`, `email`, `phone`, `program`, `date`, `time`, `goals`, optional `notes` and `timezone`; supports `Idempotency-Key`; creates a `PENDING` request. Returns `{id, message}`, not a booking confirmation. |
| GET | `/bookings/availability` | Checks request-time availability against configured capacity; does not provide appointment slots or opening hours. |
| GET | `/bookings/{booking_id}` | Returns booking status and requested date/time/program. |
| POST | `/bookings/{booking_id}/cancel` | Cancels eligible booking statuses. |
| GET | `/programs` | Returns a plain array of active programs; fields include `slug`, `title`, `eyebrow`, `summary`, `description`, `image`, `alt`, `benefits`, `suitableFor`. |
| GET | `/programs/{slug}` | Returns one active program in the same view shape. |
| GET | `/program-categories` | Returns `{id, name, slug}` array. |
| GET | `/trainers` | Returns a plain array of active trainers; experience may be a placeholder when unspecified. |
| GET | `/trainers/{slug}` | Returns one active trainer. |
| GET | `/testimonials` | Returns only published rows, with `{id, name, quote, image}`. |
| GET | `/blog` | Returns published articles, with optional search/category/limit/offset. |
| GET | `/blog/{slug}` | Returns one published article. |
| GET | `/blog/categories` | Returns `{id, name, slug}` array. |
| GET | `/locations` | Returns active locations, including nullable opening hours. |
| GET | `/locations/{location_id}` | Returns one active location by UUID. |
| POST | `/marketing-events` | Records an allow-listed marketing event; returns `202`. |

The content responses are manually mapped by the backend and differ from some
frontend fields: e.g. program category is `eyebrow`, and there is no
`heroImage` or `heroImagePosition` in the API response. Consumer-facing UI must
not invent prices, staff credentials, reviews, availability, or missing
business details.

### Authentication and administration

| Method | Path | Access / notes |
|---|---|---|
| POST | `/auth/login` | Returns `access_token`, `refresh_token`, `token_type`. |
| POST | `/auth/refresh` | Rotates a refresh token supplied in JSON and returns both tokens. |
| POST | `/auth/logout` | Revokes the refresh token supplied in JSON. |
| GET | `/auth/me` | Requires bearer access token; returns user identity and role names. |
| GET | `/admin/bookings` | Protected paginated booking list. |
| PATCH | `/admin/bookings/{id}/status` | Protected, validates booking status transitions. |
| PATCH | `/admin/bookings/{id}/assign-trainer` | Protected trainer assignment. |
| GET | `/admin/contacts` | Protected paginated contact enquiry list. |
| GET | `/admin/contacts/{id}` | Protected enquiry detail. |
| PATCH | `/admin/contacts/{id}/status` | Protected enquiry status update. |
| DELETE | `/admin/contacts/{id}` | Protected enquiry deletion. |
| GET/POST/PUT/DELETE | `/admin/programs[/{id}]` | Protected list is not implemented; create, update and soft-delete are. Public categories are available. |
| GET/POST/PUT/DELETE | `/admin/trainers[/{id}]` | Protected list is not implemented; create, update and soft-delete are. |
| GET/POST/PUT/DELETE | `/admin/testimonials[/{id}]` | Protected list, create, update, delete. |
| GET/POST/PUT/DELETE | `/admin/blog[/{id}]` | Protected list, create, update, delete. |
| GET/POST/PUT | `/admin/locations[/{id}]` | Protected list, create, update; delete is not implemented. |
| GET | `/admin/notifications` | Protected notification records and delivery state. |
| GET | `/admin/analytics/overview` | Protected persisted-record counts and aggregate rates. |
| GET | `/admin/analytics/bookings` | Protected booking status and program-interest aggregates. |
| GET | `/admin/analytics/enquiries` | Protected enquiry status and source aggregates. |
| GET | `/admin/analytics/conversion` | Protected aggregate campaign/event counts. |

There are no admin GET endpoints for programs/trainers, no admin endpoint to
delete locations, and no UI-ready write model returned for all create/update
operations. Do not build unsupported operations into the dashboard. The backend
currently returns tokens in JSON; secure browser session handling needs a
server-side boundary (or a backward-compatible backend cookie/session change)
rather than browser local storage.

## Existing integration gaps and inconsistencies

- Public content pages still import local datasets; the API content services are
  unused.
- The frontend's contact service posts to `/api/v1/contact`, which is the
  actual backend route. A task-level example referring to
  `/api/v1/contact-enquiries` does not match the backend.
- Existing backend documentation says API paths `/programs`, `/contact`, etc.
  are relative to `/api/v1`; callers must include the prefix in requests.
- Local trainer, testimonial, and article data contains explicit demo or
  placeholder content and should not be mistaken for business-published data.
- The frontend has no admin experience. Backend login/refresh endpoints do not
  set cookies, which complicates secure authentication across independently
  deployed origins.
- Local program choices in booking/contact are disconnected from active backend
  program records. The API requires a currently active program name or slug.
- Existing content API outputs are arrays or individual objects, not paginated
  envelopes, and have specific camelCase/snake_case shapes.
- The frontend has no component-level test suite. Backend pytest coverage
  includes public/admin API, schema bounds, and outbox/notification behavior.
- Backend deployment documentation refers to a root `render.yaml`, but no such
  blueprint is present in the inspected backend tree. There is no frontend
  `vercel.json` or checked-in multi-zone routing configuration.
- Local Compose configures Redpanda. Source and documentation do not prove the
  deployed Render/managed broker and worker configuration.
- Current deployed URLs, Vercel project settings, Render environment variables,
  CORS allowlist, and production broker status are not available in the source
  tree and must be confirmed in the deployment consoles before routing changes.

## Proposed micro frontend architecture

Use Next.js Multi-Zones with three independently buildable/deployable Next.js
applications: the existing public website, a booking application, and an admin
application. Each remains a Next.js App Router application; do not introduce
Module Federation. The current pages and components are tightly integrated
with the existing app router, shared CSS, and image assets, so runtime module
federation would add deployment/runtime coupling without a demonstrated need.

Retain the existing Vercel project and public website as the production shell
and default zone. Add booking and admin zones as separate Vercel projects, then
route their owned paths through Vercel rewrites while preserving the current
host and user-facing paths. The multi-zone rewrites should only be enabled
after each target app is deployed and verified; until then the existing
`/book-consultation` route remains live. Deployment-specific subdomain/path
rewrites must be confirmed against actual Vercel project domains and tested
before production changes.

Define ownership as:

- **Website:** home, about, programs, trainers, testimonials, blog, locations,
  contact, legal pages, SEO metadata, shared brand navigation/footer.
- **Booking:** `/book-consultation` and future booking request/status UX. It
  consumes public program data and submits to the existing booking REST API.
- **Admin:** `/admin/*`, including login, operational booking/enquiry
  management, supported content CRUD, and supported aggregate analytics.

Share stable UI tokens, brand assets, shared chrome, API types/client, and
validation through versioned internal packages. Keep application-specific page
logic in each zone. Use ordinary links across zones so browser navigation and
direct URL refresh work. Avoid duplicating global navigation; a shared package
and consistent external links maintain the current branding without runtime
cross-app imports.

Use a server-side admin BFF/session boundary for tokens. The browser should
receive only an `HttpOnly`, `Secure`, appropriately `SameSite` session cookie;
the server-side layer attaches bearer access tokens, rotates refresh tokens,
and verifies roles against `/auth/me`. Do not persist tokens in local storage or
expose refresh tokens to client JavaScript. If the current backend's JSON-only
auth contract cannot be safely wrapped by a server-side Next boundary, record
the required backend change and do not weaken security to ship the dashboard.

All zones use the existing FastAPI REST API through one shared typed API client
pattern, with `NEXT_PUBLIC_API_BASE_URL` set to the backend origin only and
`/api/v1` appended centrally. Content pages should consume actual API responses
and render explicit loading, empty, missing-record, and failure states. Keep
the existing local imagery only where it is decorative/brand photography;
never use a fabricated trainer/customer image or data as a fallback for
missing API records.

## Routing, deployment, and migration risks

- The existing Vercel project and host must remain untouched until the new
  zones are deployed and tested. Cross-project Vercel rewrites and static
  asset base paths need preview deployment verification.
- Route ownership must avoid collisions. Migrate one route group at a time and
  keep fallback behavior available until each destination is verified.
- The three projects need identical API origins and exact authorized frontend
  origins. Admin cookie-based sessions may require a shared host/path strategy;
  separate subdomains need deliberate cookie and CSRF policy.
- Production API CORS must include all browser origins if zones call the API
  directly. A server-side BFF changes origin requirements and must not expose
  backend secrets. Do not add guessed production domains to backend settings.
- Independently deployed zones must share asset and design conventions without
  depending on Next.js private build artifacts or runtime component loading.
- Existing hardcoded `metadataBase`, schema business details, and SEO routes
  need a deliberate continuity check before moving URL ownership.
- Public content is database-backed and may be empty; migrations must not seed
  invented customer-facing claims or destructive production data.
- Production integration cannot be claimed until deployed Vercel/Render URLs,
  origins, secrets, and real worker/broker state are checked with authorized
  access. No production write or database migration is part of this analysis.

## Deployment and verification status at analysis time

The source provides local Compose configuration for PostgreSQL, Redpanda, API,
and workers; Kubernetes example manifests; and backend test/build guidance.
No live deployment settings, service credentials, or verified production URLs
are present in the inspected source. No production connectivity or deployment
verification has been performed.
