# Changelog

## 0.4.3

### Application changes

Pocket ID v3.3.0 → v3.6.0 ([v3.4.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.4.0), [v3.5.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.5.0), [v3.6.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.6.0)):

- Many security fixes, including [GHSA-hc9r-cfgp-8fg8](https://github.com/pocket-id/pocket-id/security/advisories/GHSA-hc9r-cfgp-8fg8). Upgrading is recommended.
- Callback URLs are matched more strictly: a URL without a path no longer matches every path of the host, and characters after a wildcard are no longer ignored. Check the callback URLs of your clients before upgrading.
- Signing a user out everywhere also ends login codes, held-open requests and apps opened without staying signed in. Sessions, passkeys and API keys per user are limited.
- Pocket ID waits for PostgreSQL at startup instead of exiting while it is unreachable.
- New: token revocation, token exchange (RFC 8693), link previews, and moving to a new domain without losing passkeys.

Five database migrations run at the first start. Back up the database before upgrading; going back to v3.3.0 needs that backup or `ALLOW_DOWNGRADE`.

### Chart changes

- Add commented `env` examples for `PREVIOUS_APP_URL` and `SQUARE_LOGO_PATH`.

## 0.4.2

### Application changes

Pocket ID [v3.2.0 → v3.3.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.3.0):

- Disabling a user now ends their sessions and grants. Guessing device flow user codes is rate-limited, and SCIM requests never follow redirects.
- Admin access is required to turn on login codes for admins, and to change CIMD clients that may use Pocket ID's API. CIMD redirect URIs must match exactly.
- New tokens, API keys and client secrets start with `pid`. The resource URI of an API can be changed.
- With `PROXY_PROTOCOL` set, peers outside the trusted proxies can connect directly; a PROXY header they send is not trusted.
- The v2 upgrade tool runs from `/tmp` first and falls back to `CACHE_PATH`.

No new environment variables, database migrations, paths, ports, UID or probe changes. Upgrading from v2 still follows "Upgrading from Pocket ID v2" in the README.

## 0.4.1

### Application changes

Pocket ID [v3.1.0 → v3.2.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.2.0):

- Signing in without "stay signed in" now ends the session when the browser closes; SCIM can sync users without groups; My apps shows up to 12 apps as tiles.
- Fixes: passkey registration in Firefox on Windows, the update banner only for newer releases, SCIM email type, rejected (not dropped) API access a client can't hold.

No new environment variables, paths, ports, UID or probe changes. Upgrading from v2 still follows "Upgrading from Pocket ID v2" in the README.

## 0.4.0

### Application changes

Pocket ID v2.19.3 → v3.1.0 ([v3.0.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.0.0), [v3.1.0](https://github.com/pocket-id/pocket-id/releases/tag/v3.1.0), [upgrade guide](https://pocket-id.org/docs/setup/upgrade-to-v3)). This is a major release with a redesigned UI, reviewable and revocable sessions, a built-in MCP server, encrypted secret settings and many security fixes. **There is no rollback to v2 except restoring a backup.** See "Upgrading from Pocket ID v2" in the README before upgrading.

- On first start v3 downloads its one-time upgrade tool from GitHub, verifies it and upgrades the database. The pod needs outbound HTTPS for that, and stays unready (503) until it finishes.
- The image is now distroless, runs as UID/GID 65532 and no longer changes file owners. `PUID`/`PGID` are removed.
- New `/app/cache` folder for files that can be downloaded or rendered again; it must allow running programs. New `francis.db` next to `pocket-id.db` in `/app/data`.
- Renamed variables: `AUTO_CREATE_OIDC_CLIENT_SECRET` → `AUTO_CREATE_CLIENT_SECRET`, `EMAIL_VERIFICATION_ENABLED` → `EMAIL_VERIFICATION`, `EMAIL_ONE_TIME_ACCESS_AS_UNAUTHENTICATED_ENABLED` → `EMAIL_LOGIN_CODES`. Removed: `ACCENT_COLOR`, `EMAIL_ONE_TIME_ACCESS_AS_ADMIN_ENABLED`, and the email notification variables that became user preferences. `DB_CONNECTION_STRING` for SQLite is a folder.
- App-setting variables now always override the UI. `SMTP_ENABLED` must be set with `UI_CONFIG_DISABLED=true`. Insecure `http://` callback URLs are refused unless `ALLOW_INSECURE_CALLBACK_URLS=true`. Admin API paths moved under `/api/admin/`.
- v3.1.0 adds application images and the title font from files (`LOGO_LIGHT_PATH`, `FONT_PATH` and others) and dismissible reminders.

### Chart changes

- `podSecurityContext` defaults to `runAsNonRoot`, UID/GID 65532, `fsGroup: 65532` with `fsGroupChangePolicy: OnRootMismatch`, and the `RuntimeDefault` seccomp profile, so existing v2 data (owned by 1000:1000) becomes writable for v3 on the first start. `securityContext` defaults to a read-only root filesystem, no privilege escalation and no capabilities.
- New `persistence.cache` (emptyDir at `/app/cache`, or an existing claim) and `persistence.tmp` (emptyDir at `/tmp`).
- Probes use HTTP: startup and liveness on `/livez`, which answers during migrations, and readiness on `/healthz`. They replace the `pocket-id healthcheck` exec probes.
- `env.PUID` and `env.PGID` are removed. The commented environment examples follow the v3 source: new process settings (cache path, S3, file-based images and font, audit log streaming, frame ancestors, FIDO metadata URLs) and app settings (`APPEARANCE`, `ENABLED_FEATURES`, `DEVICE_LOGIN_ENABLED`, `EMAIL_LOGIN_CODES`, `SMTP_ENABLED`, `WEBAUTHN_ATTESTATION` and others); removed names are dropped.
- If you override `podSecurityContext`, `securityContext` or the probes, review your values against the new defaults.

## 0.3.4

### Chart changes

The README installation examples now reference chart 0.3.4. Application versions and workload configuration are unchanged.

## 0.3.3

### Application changes

v2.19.2 → v2.19.3 is a patch release. Approving a device authorization now requires a JSON request body, vulnerable dependencies are updated, and the image is built with Go 1.27.4. There are no new environment variables, schema migrations, port, path or UID changes. Rollback to v2.19.2 is safe.

Source: [upstream release](https://github.com/pocket-id/pocket-id/releases/tag/v2.19.3), [changes](https://github.com/pocket-id/pocket-id/compare/v2.19.2...v2.19.3).

### Chart changes

Align the image tag, chart metadata, values schema and catalog. Add a test that the single-replica Deployment keeps the Recreate strategy. Persistence and workload configuration are unchanged.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

v2.18.0 → v2.19.2 replaces EMAIL_LOGIN_NOTIFICATION_ENABLED with EMAIL_LOGIN_NOTIFICATION_MODE and EMAIL_VERIFICATION_ENABLED with EMAIL_VERIFICATION. Both defaults are disabled. The application migrates persisted settings; update explicit env overrides before rollout. New outbound allowlists govern fetched identity metadata and endpoints. Back up the selected SQLite or PostgreSQL database before automatic schema alignment; preserve the encryption key and server image.

Source: [upstream changes](https://github.com/pocket-id/pocket-id/compare/v2.18.0...v2.19.2).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.2.0 — v2.18.0

Upgrade from v2.7.0. Reviewed all releases v2.8.0 through v2.18.0 and the [complete source comparison](https://github.com/pocket-id/pocket-id/compare/v2.7.0...v2.18.0), exact env_config.go/AppConfigModel and Docker entrypoint.

OIDC additions include PAR, scoped OAuth APIs, additional response modes, multiple client secrets, federated credentials and back-channel logout. v2.10 adds the Francis actor runtime; v2.12 migrates config/tokens and changes unauthenticated one-time-login to QR approval; subsequent versions migrate background jobs/LDAP/SCIM cleanup to actors and repair token/WebAuthn/SSRF security behavior. Existing encryption keys and database must be preserved.

TRUST_PROXY now accepts comma-separated IP/CIDR lists while boolean false/true remains compatible. PROXY_PROTOCOL is a separate trusted proxy list and should only be enabled behind a compatible proxy. TLS_CERT/TLS_KEY now hold inline PEM; mounted paths use TLS_CERT_FILE/TLS_KEY_FILE. METRICS_ENABLED and TRACING_ENABLED are removed: configure OTEL_METRICS_EXPORTER, OTEL_TRACES_EXPORTER, OTEL_LOGS_EXPORTER and OTEL_EXPORTER_OTLP_* instead. These changes and the complete runtime/application environment inventory are commented in values.yaml without forcing persisted UI settings.

The embedded actor listener uses port1414; the public Service remains1411 and does not expose it. Experimental standalone Francis requires explicit host, trusted CA and exactly one PSK/JWT bootstrap method; no standalone runtime or trust is provisioned by default. ICON_LIBRARY_URL selects a selfh.st-compatible icon mirror or disabled; CLOUDFLARE_LOCATION_HEADERS trusts proxy location data only when explicitly enabled. LOG_QUERY_ARGS may expose sensitive query values. SQLite storage warnings must not be suppressed to disguise unsupported network storage.

The default SQLite driver is bundled with the target binary; no external database image is changed. SQLite data must live on a local/block filesystem rather than NFS/SMB/FUSE. External PostgreSQL remains configurable through DB_CONNECTION_STRING; a precise supported server-major range is not declared in the target source, so external PostgreSQL compatibility remains a pre-rollout validation requirement rather than a confirmed matrix. Back up /app/data and ENCRYPTION_KEY before automatic migrations; downgrade requires a matched restore. The image retains PUID/PGID handling and binary healthcheck; removal of curl does not break chart probes. Added a20-minute startup probe for first-start migrations.

Validation: Helm lint, default and proxy/CIDR/OTLP/Secret/Ingress/HTTPRoute rendering, catalog generation/check/tests. Login/OIDC/actor migrations and external PostgreSQL were not tested live.
