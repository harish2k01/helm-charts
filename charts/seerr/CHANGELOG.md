# Changelog

## 0.5.0

### Chart changes

- Add `persistence.config.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.4.1

### Chart changes

- Update the `database.waitForDatabase` init container image from `busybox:1.36` to `busybox:1.38` ([BusyBox 1.37.0 and 1.38.0 release notes](https://busybox.net/news.html)). The init container only runs `sh`, `nc -z`, `echo` and `sleep`, whose behaviour is unchanged. It is used only when `database.postgresql` or `database.cnpg` is enabled.

## 0.4.0

### Chart changes

- Add optional PostgreSQL support through a new `database` section. Leave it disabled to keep SQLite (no change for existing installs), or enable exactly one of:
  - `database.postgresql`: a bundled single-pod PostgreSQL 16 StatefulSet.
  - `database.cnpg`: a CloudNativePG `Cluster` (requires the CloudNativePG operator 1.25+); credentials come from the operator-generated `<cluster>-app` Secret and `instances` > 1 adds automatic failover.
  - `database.external`: an existing PostgreSQL server.
- The chart sets the application's PostgreSQL environment variables for the selected backend, replacing any conflicting entries in `env`. An init container waits for chart-managed databases.
- Enabling PostgreSQL does not migrate SQLite data; the SQLite file stays in `/config`. The application remains single-replica.

## 0.3.3

### Application changes

v3.5.1 → v3.5.2 ([release notes](https://github.com/seerr-team/seerr/releases/tag/v3.5.2), [source comparison](https://github.com/seerr-team/seerr/compare/v3.5.1...v3.5.2)) patches three security advisories: [GHSA-g9pp-m4jq-g5jr](https://github.com/seerr-team/seerr/security/advisories/GHSA-g9pp-m4jq-g5jr) (MANAGE_USERS could strip ADMIN), [GHSA-849x-56wc-5rrv](https://github.com/seerr-team/seerr/security/advisories/GHSA-849x-56wc-5rrv) (unauthenticated image-proxy path alias could fill the config volume) and [GHSA-5jqc-qgm4-c26c](https://github.com/seerr-team/seerr/security/advisories/GHSA-5jqc-qgm4-c26c) (self-service password change skipped currentPassword). It also stops background cache refresh from logging credentials, enforces the advanced-request permission on the API and fixes Jellyfin/Plex/Radarr scanner and request issues. The image base moves to Node 22.23.5 and drops build-only modules; user, workdir and port are unchanged.

No new environment variables. No new migrations: three historical SQLite table-copy migrations were corrected to use literals, which only affects databases that have not yet run them. Back up the config volume before upgrading; downgrading to v3.5.1 needs no schema rollback.

### Chart changes

Align image metadata, schema default, README and catalog. The single-replica Recreate rollout and persistence are unchanged.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

v3.5.0 → v3.5.1 updates the container's Node 22 base to 22.23.4 to distrust compromised eMudhra roots. No application configuration or database migration is introduced by this patch.

Source: [upstream changes](https://github.com/seerr-team/seerr/releases/tag/v3.5.1).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.2.0 - 2026-10-21

### Application changes

3.3 introduces optional `DB_POOL_SIZE` (upstream default `10`) for external PostgreSQL; set it under `env` and inject database credentials from an existing Secret with `envFrom`. Default SQLite storage remains `/app/config`. IPv6 literal `HOST` values are now accepted. Existing probes at `/api/v1/settings/public` remain valid. Back up `/app/config` and any external database before automatic migrations.

**API consumers:** 3.5 makes `GET /settings/plex/library` and `GET /settings/jellyfin/library` read-only; `sync`/`enable` query parameters no longer work. Use `POST /settings/{plex|jellyfin}/library/sync` and `PUT /settings/{plex|jellyfin}/library/{libraryId}`. Update direct integrations before upgrading.

**Webhook consumers:** 3.3 changes `discordID` (string) to `discordIDs` (array of strings). Update custom consumers accordingly. Discord thread IDs, ntfy tags, Gotify poster embeds, user sync and override rules are configured within Seerr; no additional Service ports or enabled-by-default integration is needed. 3.4.1 fixes an ImageProxy path-traversal/RCE vulnerability; 3.5 also fixes migrated Overseerr status handling. Do not enable the upstream demo environment option in a production deployment.

Reviewed upstream release sequence: [v3.3.0](https://github.com/seerr-team/seerr/releases/tag/v3.3.0), [v3.4.0](https://github.com/seerr-team/seerr/releases/tag/v3.4.0), [v3.4.1](https://github.com/seerr-team/seerr/releases/tag/v3.4.1), [v3.5.0](https://github.com/seerr-team/seerr/releases/tag/v3.5.0).

Configuration/source review: [full comparison](https://github.com/seerr-team/seerr/compare/v3.2.0...v3.5.0). Helm lint, default rendering, opt-in configuration rendering and catalog consistency are checked locally; this does not verify a live upgraded workload.

### Chart changes

- Pin image/app metadata and image annotation consistently to v3.5.0; refresh schema defaults, chart install examples, repository table and generated catalog.
- Add a complete runtime configuration reference and commented opt-in values, including existing and newly introduced settings; preserve application-owned configuration.
- Support existing Secrets/ConfigMaps through optional envFrom without creating credentials.

Validation: Helm lint, default rendering, optional configuration/Secret rendering, schema checks and generated-catalog tests. No production workload was modified or live database migration performed.
