# Micro Frontend Testing Report

## Summary

The Booking and Admin zones build independently and their direct routes render
locally. Website lint and TypeScript checks pass. The Website production build
still fails during Webpack compilation, so the complete frontend build and
production rollout are not yet verified.

## Automated checks

| Scope | Command | Result |
| --- | --- | --- |
| Website lint | `npm run lint` in `Forge-Form-Frontend` | Passed |
| Website TypeScript | `npx tsc --noEmit` in `Forge-Form-Frontend` | Passed when run separately from `next build` |
| Website production build | `npm run build` in `Forge-Form-Frontend` | Failed twice in optimized Webpack compilation |
| Booking production build | `npm run build` in `apps/booking` | Passed |
| Admin production build | `npm run build` in `apps/admin` | Passed |
| Backend tests | `python -m pytest` in `Forge-Form-Backend` virtual environment | 32 passed |

The Website build failure is reproducible with Node `v24.15.0` and Next.js
`15.5.29`. Webpack throws `TypeError: Cannot read properties of undefined
(reading 'length')` in `WasmHash._updateWithBuffer`. It persists when the build
runs without concurrent TypeScript checks. The failure has not been resolved;
do not treat the Website production build as passing.

## Local browser smoke checks

Booking and Admin were served from their built outputs with the startup
environment pointed at localhost; no deployed API or production data was used.

- `http://127.0.0.1:3001/book-consultation` returned HTTP 200 and rendered the
  first booking step on direct navigation.
- At a 390 px viewport, the Booking main content measured 375 px wide with no
  horizontal overflow. Submitting the empty first step kept the flow in place
  and showed its required-field validation message.
- `http://localhost:3002/admin/login` returned HTTP 200 and rendered the
  administrator sign-in form on direct navigation.
- At a 390 px viewport, the Admin main content measured 375 px wide with no
  horizontal overflow. The form exposed required email and password fields.
- The backend was not running for these smoke checks, so they do not verify
  successful content loading, booking/contact submissions, authentication, or
  protected API behavior.

## Production and integration checks not performed

- Vercel and Render origins, CORS allowlists, and deployed environment
  variables were not inspected or changed. Production requests and submissions
  were intentionally not made.
- Cross-zone Vercel rewrites and direct refreshes on deployed zone origins
  remain unverified. Keep the optional zone origin variables unset until
  preview deployment checks pass.
- No production Kafka broker, outbox publisher, or notification consumer
  status was verified. The frontend continues to use REST APIs only.
- Booking and contact success paths, API validation errors, admin token
  refresh/logout, and backend role enforcement need preview-environment
  verification with non-production test data.

## Follow-up

1. Reproduce the Website Webpack hash failure in the deployment's supported
   Node runtime and resolve it before enabling production rewrites.
2. Run the Website production build and all three zones' direct-route and
   refresh checks against preview deployments.
3. Verify CORS, content responses, booking/contact requests, Admin
   authentication/authorization, and asynchronous notification delivery using
   non-production services and data.
