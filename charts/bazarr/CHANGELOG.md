# Changelog

## 0.5.0

### Chart changes

- Add `persistence.config.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.4.2

### Application changes

Bazarr [1.6.2 → 1.6.3](https://github.com/morpheus65535/bazarr/releases/tag/v1.6.3) (LinuxServer image [1.6.3-ls377](https://github.com/linuxserver/docker-bazarr/releases/tag/v1.6.3-ls377), no wrapper changes):

- Security: fixes in authentication, subtitle tools, backup and updates; form login sessions can now be revoked server-side; API keys are masked fully in logs.
- New optional Host header allowlist (`general.allowed_hosts`, under Settings → General) against DNS rebinding. It is empty by default, which keeps accepting any host name. If you fill it in, include the host names you reach Bazarr through (for example your Ingress or HTTPRoute host).
- Socket.IO behind an HTTPS reverse proxy now trusts forwarded headers from the configured Trusted Networks.
- New native OpenID Connect login, an OpenAI-compatible translator with fallback, LAPSE as a sync engine, enhanced language profiles, and the AltyaziDB provider. Gestdown is renamed to Subvault (migrated automatically); Subs4Free and Subs4Series are removed.
- Many provider, translator, embedded-subtitle and sync fixes.

Ports and the `/config` path are unchanged. New optional environment variables `NO_SIGNALR` and `BAZARR_OIDC_CLIENT_SECRET` are documented as commented examples in `values.yaml` and in CONFIGURATION.md.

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

## 0.3.1

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.2.0 - 2026-10-21

### Application changes

1.6 adds subtitle-table/database migrations and WAL handling, removes custom scoring sections and the obsolete Podnapisi provider, migrates a single Gemini key to the new multi-key list, and adds Jellyfin library refresh, Whisper fallback, language equivalence, subtitle quality checks and provider integrations. Configure these through the app UI or its persisted configuration; no extra Kubernetes Service or port is required. Back up the whole `/config` PVC before upgrade and review custom score workflows because their settings are removed upstream.

The new `BAZARR_CONFIG_BASE_FILE_PATH` environment variable selects the directory containing `config.yaml`/`config.ini` (not a file). It can be set via `env`; leave it unset to retain `/config/config`, or mount an alternative writable persistent directory with `extraVolumes`/`extraVolumeMounts`. The startup probe gives migrations up to 15 minutes. Provider API keys and postprocessing commands stay application-owned. Existing writable media mounts must remain available for subtitle changes.

Reviewed upstream release sequence: [v1.6.0](https://github.com/morpheus65535/bazarr/releases/tag/v1.6.0), [v1.6.1](https://github.com/morpheus65535/bazarr/releases/tag/v1.6.1), [v1.6.2](https://github.com/morpheus65535/bazarr/releases/tag/v1.6.2).

Container contract: [LinuxServer documentation](https://docs.linuxserver.io/images/docker-bazarr/).

Configuration/source review: [full comparison](https://github.com/morpheus65535/bazarr/compare/v1.5.6...v1.6.2). Helm lint, default rendering, opt-in configuration rendering and catalog consistency are checked locally; this does not verify a live upgraded workload.

### Chart changes

- Pin image/app metadata and image annotation consistently to 1.6.2; refresh schema defaults, chart install examples, repository table and generated catalog.
- Add a complete runtime configuration reference and commented opt-in values, including existing and newly introduced settings; preserve application-owned configuration.
- Support existing Secrets/ConfigMaps through optional envFrom without creating credentials.
- Add a configurable startup probe allowing up to 15 minutes for migrations before liveness restarts begin.

Validation: Helm lint, default rendering, optional configuration/Secret rendering, schema checks and generated-catalog tests. No production workload was modified or live database migration performed.
