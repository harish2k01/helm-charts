# Changelog

## 0.5.3

### Application changes

Umami 3.5.0 → 3.5.1 ([release notes](https://github.com/umami-software/umami/releases/tag/v3.5.1)), a maintenance release:

- New: strict-order funnels, maximized funnel/goal views, an Event properties board component, and `IGNORE_ASN` to exclude traffic from specific networks (the GeoLite2-ASN database is bundled at image build time).
- Security: Next.js 16.4.6, Node 22.23.5 base image, board share tokens re-scoped per request, stricter access checks for saved reports, shares and team/website permission changes, API-key route normalisation and stricter link destination validation.
- Tracker fixes for back/forward navigation and hash-only changes; custom events now count toward visit duration, so single-page visits with a custom event are no longer bounces.

No database migration, port, probe or required environment changes. `APP_SECRET` must still be a non-placeholder value (enforced since 3.5.0).

### Chart changes

Add a commented `IGNORE_ASN` example to `umami.env`.

## 0.5.2

### Chart changes

- The default CloudNativePG image is now `ghcr.io/cloudnative-pg/postgresql:17-standard-trixie` instead of `ghcr.io/cloudnative-pg/postgresql:17`. The plain major tag is an older system image one minor release behind the bundled `postgres` image. Its `pg_dump` can export internal column options that the restore then rejects, which made bootstrap imports from the bundled database fail. Existing clusters that use the default image roll to the new image, which has a newer operating system base; set `imageName` explicitly to keep the current one.

## 0.5.1

### Chart changes

- With `database.cnpg`, `DATABASE_URL` is now built from a `DATABASE_PASSWORD` variable read from the `<cluster>-app` Secret, matching the bundled PostgreSQL wiring. Switching an existing release from the bundled database to CloudNativePG no longer turns a value-based env entry into a Secret reference, which server-side apply rejected.

## 0.5.0

### Chart changes

- Add `database.cnpg` to run PostgreSQL as a CloudNativePG `Cluster` (requires the CloudNativePG operator and CRDs). Credentials come from the operator-generated `<cluster>-app` Secret and `instances` > 1 adds automatic failover. Existing installs are unchanged.
- Add `database.cnpg.import` for a one-time operator import of the bundled PostgreSQL (or another PostgreSQL server) during the cluster's first bootstrap. The bundled PostgreSQL may stay enabled alongside `database.cnpg` only as the import source.

## 0.4.0

### Application changes

3.4.1 → 3.5.0 ([release notes](https://github.com/umami-software/umami/releases/tag/v3.5.0), [source comparison](https://github.com/umami-software/umami/compare/v3.4.1...v3.5.0)) adds browser error tracking, replay navigation, tracker/recorder configuration through `window.umamiConfig`, `TRUSTED_PROXIES` client-IP handling behind proxy chains, `ENABLE_CLIENT_SALT` for client-provided session salts and expanded `SALT_ROTATION` values (day/week/month or any other string for a fixed salt). Security changes force a password change for the seeded admin account, enforce required 2FA server-side, revalidate share tokens and tighten team/API-key permissions. The public `/api/config` endpoint is removed; `/api/heartbeat` (used by the chart probes) is unchanged.

`APP_SECRET` must now be set explicitly (no fallback to `DATABASE_URL`); the chart already always injects it from a Secret. The Docker start script now forces `HOSTNAME=0.0.0.0` before `exec node server.js`; port 3000 and the check-db/migrate startup flow are unchanged.

Migration `27_add_error_tracking` creates the additive `error_issue`, `error_event` and `error_rate_limit` tables on first start. Back up PostgreSQL before rollout; rolling back to 3.4.x requires restoring that backup (or leaving the unused tables in place, which upstream does not document as supported). The [target README](https://github.com/umami-software/umami/blob/v3.5.0/README.md) still requires PostgreSQL 12.14+, so the bundled `postgres:17-alpine` image is retained unchanged.

### Chart changes

Add commented `TRUSTED_PROXIES` and `ENABLE_CLIENT_SALT` examples and document the extended `SALT_ROTATION` values. No template, persistence or rollout behaviour changes. Added a test that `APP_SECRET` stays Secret-backed even if set in `umami.env`.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

3.4.0 → 3.4.1 updates the framework and Node base for security fixes (Next.js 16.4.2 and Node 22.23.4). No new runtime settings or migrations are required. Preserve PostgreSQL and existing authentication secrets.

Source: [upstream changes](https://github.com/umami-software/umami/compare/v3.4.0...v3.4.1).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.2.1

### Application changes

None. Application, database and init-image versions are unchanged.

### Chart changes

Use stable identity labels in StatefulSet claim templates instead of chart/app-version labels. Add the documented persistence.claimTemplateLabels maps (under each affected component's persistence settings) for deterministic preservation of existing immutable template labels. Existing installations must pin their current labels before the first upgrade; simply removing historical labels is also an immutable change. No StatefulSet/PVC replacement or database migration is performed. Regression tests compare complete claim templates across simulated chart/app version upgrades and verify legacy-label overrides.

## 0.2.0 — 3.4.0

Upgrade from 3.1.0. Reviewed every release 3.2.0, 3.3.0, 3.3.1 and 3.4.0 plus the [source/configuration comparison](https://github.com/umami-software/umami/compare/v3.1.0...v3.4.0) and exact target source tree.

3.2 adds heatmaps and replay improvements; 3.3 adds TOTP 2FA, session stitching, richer properties and board cloning; 3.3.1 repairs lowercase-username migrations and enforces missing-key handling; 3.4 adds annotations, API keys, read-only MCP and compatible analytics API routes. Migration20–26 adds heatmaps, linked sessions, 2FA, session-data changes, lowercase usernames, annotations and API keys. The Docker start script runs check-db/migrate before exec node server.js. Back up PostgreSQL before rollout, preserve APP_SECRET and any existing 2FA key, and restore matched database backups for downgrade.

Added umami.extraEnv for individual Secret-backed runtime variables (including TWO_FACTOR_ENCRYPTION_KEY) and a startupProbe that allows up to20 minutes for migrations before liveness checks begin. TWO_FACTOR_ENCRYPTION_KEY must be a stable 64-hex-character key (openssl rand -hex 32); do not generate a new key on each deployment. MCP_ENABLED=1 explicitly enables /mcp and requires an API key; it is not enabled by default. Optional runtime configuration examples are commented in values.yaml so existing app behavior and persisted configuration are preserved.

The [target README](https://github.com/umami-software/umami/blob/v3.4.0/README.md) requires PostgreSQL 12.14+, so existing bundled PostgreSQL 17 is retained. PostgreSQL port5432, app port3000 and existing volume/database/Secret contracts are unchanged. Build-only BASE_PATH, API_URL and static tracker customization need a custom image where upstream bakes them into the frontend; pod env does not rebuild published assets.

Validation: Helm lint, default and MCP/2FA Secret/startupProbe/Ingress/HTTPRoute rendering, catalog regeneration/check/tests. Application migration and login/2FA flows were not exercised against user data.

### Complete runtime surface audit

Inspected all explicit process.env reads in exact target src/ and scripts/, with tests/CI/build variables excluded from runtime examples. DATABASE_TYPE is PostgreSQL by default; ClickHouse, Redis, replica/direct database URLs and Kafka endpoints/credentials are optional externally provisioned services and use extraEnv or envFrom Secret references. Kafka additionally requires KAFKA_BROKER and its SASL/TLS/message-size options; geo data uses mounted GEOLITE_DB_PATH or provider credentials. CLOUD_MODE/CLOUD_URL are upstream cloud-hosting implementation modes and are not enabled for this self-hosted chart. NODE_ENV/HOSTNAME/PORT are image/server controls; compose/test/hosting-provider markers and OPENAPI_REQUIRE_EXPLICIT are build/test infrastructure. BUILD_GEO/SKIP_BUILD_GEO/GEO_DATABASE_URL and MAXMIND_LICENSE_KEY can affect geo asset builds; BASE_PATH/API_URL are consumed by frontend build config as well as selected server handlers. Review the upstream image build before expecting pod env to alter baked assets. COLLECT_API_ENDPOINT and TRACKER_SCRIPT_NAME are processed by scripts/update-tracker.js at image startup and can be supplied as runtime settings. ALLOWED_FRAME_URLS is runtime-aware in3.3+. UI-managed annotations, 2FA enforcement, API keys, reports, replay and heatmap settings remain application-managed.
