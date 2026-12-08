# Forge & Form API Integration

## API origin and transport

The website, booking, and admin zones use the shared
`@forge-form/shared` API client. Configure `NEXT_PUBLIC_API_BASE_URL` as an
absolute backend origin, e.g. `http://localhost:8000` locally. The client
appends `/api/v1`; do not include that suffix in the variable.

The client rejects non-origin URLs, non-HTTP(S) protocols, and credentials in
the configured URL. It serializes JSON request bodies, parses the backend error
envelope, preserves validation field errors, and rejects invalid JSON or
malformed public content. Public content requests are cached/revalidated for
five minutes. Form submissions and protected admin calls are not cached.

## Public content routes

Public content services validate each response before exposing it to pages:

| Backend path | Frontend usage |
|---|---|
| `GET /programs` | Homepage, programs list, contact/booking choices |
| `GET /programs/{slug}` | Program detail |
| `GET /program-categories` | Program list category filters |
| `GET /trainers` | Homepage, About, trainers list, booking coach assignment |
| `GET /trainers/{slug}` | Trainer profile |
| `GET /testimonials` | Homepage and client stories |
| `GET /blog` | Journal browser |
| `GET /blog/{slug}` | Article detail |
| `GET /blog/categories` | Journal category filters |
| `GET /locations` | Homepage, contact, footer, locations, JSON-LD location |

These are plain arrays or individual objects. Empty arrays render explicit
empty states. API failures render error states; invalid or missing images are
omitted rather than replaced with a sample person or review. Local training
photography may be used for page decoration only.

## Contact submissions

Use the existing backend endpoint `POST /api/v1/contact` (the route is not
`/api/v1/contact-enquiries`). The request body is:

```json
{
  "name": "Customer Name",
  "email": "customer@example.com",
  "phone": "(503) 555-0123",
  "program": "Current active program title",
  "goals": "A concise description of goals",
  "preferredContact": "email",
  "message": "A message for the studio"
}
```

The API returns `{ "id": "<uuid>", "message": "..." }`. Backend field errors
are returned in `errors` and shown to the user. The form disables submission
while a request is pending.

## Booking submissions

Use `POST /api/v1/bookings` with `name`, `email`, `phone`, `program` (active
program slug or name), `date` (`YYYY-MM-DD`), `time` (ISO time or a value such
as `9:00 AM`), `goals`, and optional `notes`. Send a stable
`Idempotency-Key` for retries of the same request.

The API returns only `{ "id": "<uuid>", "message": "..." }`; it does not return
a confirmed booking. The backend persists the request with `PENDING` status.
The UI labels it as a pending consultation request. Sample time choices are
requests only; they are not availability or studio hours. `GET
/api/v1/bookings/availability` can check configured capacity but does not
provide studio hours or appointment slots.

## Admin and auth

The admin app proxies calls through its same-origin Next.js route handlers.
Tokens returned by `POST /api/v1/auth/login` are held in `HttpOnly`, `Secure`
(production), `SameSite=Lax` cookies and are never returned to client
JavaScript or stored in browser storage. The BFF rotates refresh tokens through
`POST /api/v1/auth/refresh`, sends bearer access tokens server-side, checks
`GET /api/v1/auth/me`, and revokes refresh tokens on logout. State-changing
proxy routes require a same-origin `Origin` header.

The BFF does not replace backend authorization. Every admin request still
passes backend role checks. Supported frontend routes include:

- bookings list, status transitions, and trainer assignment;
- contact enquiry list, status updates, and deletion;
- testimonial list and CRUD;
- blog list/create; update/delete require an ID, which is not included in the
  current admin blog list response;
- location list/create/update; deletion is not implemented;
- program and trainer create/update/soft-delete. The backend lacks admin list
  endpoints, so update/delete require an ID obtained through an authorized
  operator workflow;
- notifications list and existing analytics endpoints.

The UI intentionally does not call an absent programs/trainers list endpoint or
invent a location deletion endpoint. For complete browser-based editing,
backend requirements are admin list APIs for programs and trainers, an `id`
field in the admin blog list response, and location deletion if the business
needs it.

## Events

Browser applications call only FastAPI REST endpoints. The API transaction
persists the domain row and outbox event; existing workers publish the event to
the configured broker and consume notification requests. No frontend code
connects to Kafka or sends email. Broker/worker configuration must be checked
in Render/provider settings; local Redpanda is not evidence of production
availability.
