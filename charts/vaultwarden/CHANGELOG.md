# Changelog

## 0.5.0

### Chart changes

- Add `persistence.config.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.4.0

### Application changes

Vaultwarden [1.37.5 → 1.38.0](https://github.com/dani-garcia/vaultwarden/releases/tag/1.38.0) is a security release with new features:

- Fixes two medium-severity advisories, covering admin panel role changes (GHSA-mjm7-vhfm-hjp7) and account recovery enrollment (GHSA-9f85-5g8x-mrr8).
- Required for Bitwarden clients 2026.12.0 and newer. The bundled web vault is now v2026.11.5.
- New accounts use V2 encryption. Accounts created with 1.38.0, or upgraded to V2 encryption, can't be used with clients older than 2026.10.1 (2026.10.2 for the desktop app). Update clients before creating accounts.
- `ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY` now defaults to `true`. Set it to `"false"` in `env` to keep the old behaviour.
- Adds login with a passkey, My Items collections, Sends limited to specific people, and optional trusted device encryption for SSO and custom roles.

Upgrading runs database migrations on the first start. Back up `/data` and the configured database first; to roll back, restore both together with the 1.37.5 image. Don't roll back by changing only the image tag.

### Chart changes

- Document the new optional settings `ENFORCE_SINGLE_ORG_WITH_RESET_PW_POLICY`, `SSO_TRUSTED_DEVICE_ENCRYPTION`, `EXPERIMENTAL_CUSTOM_ROLES` and `PASSKEY_LOGIN_EXTRA_ORIGINS` as commented examples under `env`.

## 0.3.0

### Chart changes

Add PostgreSQL support through three new `database` sections, each setting `DATABASE_URL`:

- `database.postgresql`: a bundled single-pod PostgreSQL 17 StatefulSet.
- `database.cnpg`: a CloudNativePG `Cluster`, with the operator-generated password, optional standby instances and a one-time import from an existing PostgreSQL database.
- `database.external`: an existing server, given as a full `DATABASE_URL` from a Secret.

For the bundled and CloudNativePG databases, an init container waits for the database before Vaultwarden starts. Setting `DATABASE_URL` or `DATABASE_PASSWORD` through `env` or `secretEnv` while a database section is enabled fails rendering.

SQLite remains the default. With no database section enabled, the rendered resources are unchanged. Enabling a section does not move existing data; the README describes moving a SQLite install with the upstream pgloader procedure. Keep `/data` persistent, since it still holds attachments, sends and the token signing key.

## 0.2.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.2.1

### Application changes

1.37.1 → 1.37.5 updates the bundled web vault and introduces database key IDs and organization policy migration/backfill. Back up /data and the configured database before upgrade. Startup validates numeric and cron settings more strictly, including persisted config.json; remove obsolete Duo iframe settings and review invalid overrides. SSO signup policy is separate from regular signup and defaults to allowed upstream. The Alpine-only MariaDB TLS workaround is not appropriate for the default Debian image.

Source: [upstream changes](https://github.com/dani-garcia/vaultwarden/compare/1.37.1...1.37.5).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.
