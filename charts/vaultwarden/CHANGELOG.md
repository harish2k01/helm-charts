# Changelog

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
