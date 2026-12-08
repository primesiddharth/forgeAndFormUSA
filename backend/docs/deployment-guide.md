# Deployment

## Render

Create three independent Render services from the backend repository:

- **Web API** (Web Service): `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Outbox Worker** (Background Worker): `python -m app.workers.outbox_worker`
- **Notification Worker** (Background Worker): `python -m app.workers.notification_worker`

Set the same database and Kafka environment for all three services. Configure managed Kafka (Redpanda Cloud or Confluent) with `KAFKA_BOOTSTRAP_SERVERS`, `KAFKA_SECURITY_PROTOCOL=SASL_SSL`, `KAFKA_SASL_MECHANISM`, `KAFKA_SASL_USERNAME`, `KAFKA_SASL_PASSWORD`, and `KAFKA_CONSUMER_GROUP_ID=forgeform-workers`. Enter broker credentials only in Render's protected environment-variable settings; never put their values in source control. The workers use TLS for `SASL_SSL`.

The application uses these 13 Kafka topics:

- `forgeform.booking.created`
- `forgeform.booking.confirmed`
- `forgeform.booking.cancelled`
- `forgeform.booking.updated`
- `forgeform.contact.created`
- `forgeform.contact.updated`
- `forgeform.notification.requested`
- `forgeform.notification.sent`
- `forgeform.notification.failed`
- `forgeform.analytics.event`
- `forgeform.program.updated`
- `forgeform.trainer.updated`
- `forgeform.events.dlq`

For email delivery through Resend, configure `EMAIL_PROVIDER=resend`, `EMAIL_API_KEY`, and `EMAIL_FROM_ADDRESS` in Render's protected environment-variable settings. Keep `EMAIL_PROVIDER=console` for local Kubernetes testing; the local Redpanda manifest and PLAINTEXT configuration are not production services or settings.

Run `alembic upgrade head` as a release/pre-deploy command, then run `python -m scripts.seed_data` once. Create the first admin interactively using `python -m scripts.create_admin`; do not store its password in service environment.

## Neon

The Neon CLI writes `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` (direct) to `.env.local`. The application loads `.env.local` as well as `.env`; keep both files out of version control. API traffic uses the pooled URL, while Alembic automatically uses the direct URL for migrations. Use a separate Neon branch or database for migration testing before applying changes to production.

## Kubernetes

Review the example ConfigMap and Secret, then create the actual secret out-of-band (external secret manager or `kubectl create secret`). Replace the image placeholder, apply ConfigMap/Secret, Deployment, Service, and worker Deployment. Run migrations as a one-off deployment/job before rolling out application replicas. PostgreSQL and Kafka are external managed services.

### Local Docker Desktop / kind

`k8s/redpanda-local.yaml` provides a single-node Redpanda broker for local
Docker Desktop or kind testing only. Do not use it as a production Kafka
deployment. The local ConfigMap uses localhost CORS origins, console email,
and plaintext Kafka; production must use separately managed configuration.
Create `forgeform-api-secrets` out-of-band and never commit real credentials
or apply `secret.example.yaml`.

## Local Compose

From `backend`, copy `.env.example` to `.env`, then run `docker compose up --build`; apply migrations and seed through the Compose API service with `docker compose run --rm api python -m alembic upgrade head` and `docker compose run --rm api python -m scripts.seed_data`. Optional `.env.local` settings override `.env` in the Compose services. Stop with `docker compose down`; volumes persist. Local-only credentials in Compose are not production credentials.
