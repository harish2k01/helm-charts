# Changelog

## 0.6.1

### Application changes

Speedtest Tracker 1.15.3 → 1.19.0 ([v1.16.0](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.16.0), [v1.16.1](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.16.1), [v1.16.2](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.16.2), [v1.17.0](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.17.0), [v1.18.0](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.18.0), [v1.19.0](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.19.0)):

- **Legacy API:** `/api/speedtest/latest` is deprecated and answers `410 Gone` during the first 15 minutes of every hour (UTC). Dashboards that use it, such as version 1 of the Homepage widget, should move to `/api/v1/results/latest` with an API token.
- **Reverse proxies:** `X-Forwarded-*` headers are now trusted only from private networks, instead of from any address. If your proxy connects from a public address, set `TRUSTED_PROXIES`.
- Speedtests are skipped while the Ookla rate limit is reached.
- InfluxDB Core 3 is supported, and the InfluxDB v2 token is stored encrypted.
- A read-only MCP server is available.
- Only admins can start a speedtest from the top bar. Exports are protected against formula injection.

A database migration adds indexes to the `results` table at the first start. Back up the database before upgrading.

### Chart changes

- Add a commented `TRUSTED_PROXIES` example to `speedtestTracker.env`.

## 0.6.0

### Chart changes

- Add `speedtestTracker.persistence.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.5.1

### Chart changes

When `strategy.type` is `Recreate` and no `rollingUpdate` block is given, the Deployment now renders `rollingUpdate: null`. Kubernetes keeps the defaulted `rollingUpdate` settings on an existing RollingUpdate Deployment, so upgrading an installation from chart 0.4.x or earlier to the 0.5.0 Recreate default was rejected ("may not be specified when strategy type is Recreate"). The rendered strategy is otherwise unchanged; workloads, values and images are the same as 0.5.0.

## 0.5.0

### Application changes

1.15.1 → 1.15.3 ([v1.15.2](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.15.2), [v1.15.3](https://github.com/alexjustesen/speedtest-tracker/releases/tag/v1.15.3), [source diff](https://github.com/alexjustesen/speedtest-tracker/compare/v1.15.1...v1.15.3)):

- 1.15.2: test webhook notifications report correct bandwidth values, and failed speedtests show the Ookla CLI's plain-text error (for example a rate-limit message) instead of a generic one. Laravel 13.44 and other dependency updates.
- 1.15.3: Filament 5.12.2.

No database migrations, new environment variables, ports, persistence paths or LinuxServer wrapper changes ([docker-speedtest-tracker](https://github.com/linuxserver/docker-speedtest-tracker/commits/main) only refreshed package versions). Rolling back to 1.15.1 needs no data migration. Back up `/config` (and the external database, if used) before upgrading as usual.

### Chart changes

- The Deployment now uses the `Recreate` rollout strategy by default (new `strategy` value). The default `/config` volume is ReadWriteOnce and holds the SQLite database, so the previous rolling update could leave the new pod stuck waiting for the volume on another node, or run two app instances against the same data. Upgrades now have a short downtime while the old pod stops. Set `strategy.type: RollingUpdate` only with shared storage and an external database.
- Bundled MariaDB, MySQL and PostgreSQL images are unchanged.

## 0.4.1

### Chart changes

- The default CloudNativePG image is now `ghcr.io/cloudnative-pg/postgresql:18-standard-trixie` instead of `ghcr.io/cloudnative-pg/postgresql:18`. The plain major tag is an older system image one minor release behind the bundled `postgres` image. Its `pg_dump` can export internal column options that the restore then rejects, which made bootstrap imports from the bundled database fail. Existing clusters that use the default image roll to the new image, which has a newer operating system base; set `imageName` explicitly to keep the current one.

## 0.4.0

### Chart changes

- Add `database.cnpg` to run PostgreSQL as a CloudNativePG `Cluster` (requires the CloudNativePG operator and CRDs). Credentials come from the operator-generated `<cluster>-app` Secret and `instances` > 1 adds automatic failover. Existing installs are unchanged.
- Add `database.cnpg.import` for a one-time operator import of the bundled PostgreSQL (or another PostgreSQL server) during the cluster's first bootstrap. The bundled PostgreSQL may stay enabled alongside `database.cnpg` only as the import source.
- The default CloudNativePG image is PostgreSQL 18 to match the bundled `postgres:18` image.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

1.15.0 → 1.15.1 fixes server-ID filtering on SQLite and refreshes dependencies. The LinuxServer wrapper and supported configuration remain compatible. Preserve the configured database, encryption key and persistent data.

Source: [upstream changes](https://github.com/alexjustesen/speedtest-tracker/compare/v1.15.0...v1.15.1).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.2.1

### Application changes

None. Application, database and init-image versions are unchanged.

### Chart changes

Use stable identity labels in StatefulSet claim templates instead of chart/app-version labels. Add the documented persistence.claimTemplateLabels maps (under each affected component's persistence settings) for deterministic preservation of existing immutable template labels. Existing installations must pin their current labels before the first upgrade; simply removing historical labels is also an immutable change. No StatefulSet/PVC replacement or database migration is performed. Regression tests compare complete claim templates across simulated chart/app version upgrades and verify legacy-label overrides.

## 0.2.0 — 1.15.0

Upgrade from 1.14.0. Reviewed all releases 1.14.1 through 1.14.8 and 1.15.0, the [source/configuration comparison](https://github.com/alexjustesen/speedtest-tracker/compare/v1.14.0...v1.15.0), and the [LinuxServer image configuration](https://docs.linuxserver.io/images/docker-speedtest-tracker/).

1.14.3 removes the UniFi integration, Librespeed references, and Laravel Telescope debugging configuration. Remove obsolete UNIFI_API_BASE_URL, UNIFI_API_TOKEN and TELESCOPE_* overrides from user values; these are not chart defaults. Outbound requests now use Laravel's 30-second timeout. 1.14.4 adds reorderable result columns; 1.14.7 changes API start_at/end_at date filtering; 1.15.0 adds latest-result filtering and outbound URL protocol validation. The remaining patches repair notifications, fonts, negative CLI readings and dependencies/security.

No required new runtime environment variables, mount paths or exposed ports were introduced. Existing speedtest.env and Secret/database hooks remain the configuration surface. The upstream development Compose PostgreSQL downgrade to 17 is not a production requirement and is not imposed on existing database volumes. Preserve APP_KEY and back up /config and the active database before upgrade; the image applies migrations at startup.

Validation: Helm lint, default and Ingress/HTTPRoute rendering, generated catalog consistency and catalog tests. Actual speed measurements and database migrations were not run against user data.

### Runtime and database configuration audit

Inspected every target config/*.php environment read and the [LinuxServer v1.15.0-ls175 entrypoint](https://github.com/linuxserver/docker-speedtest-tracker/blob/v1.15.0-ls175/root/etc/s6-overlay/s6-rc.d/init-speedtest-tracker-config/run). The wrapper preserves /config/.env, creates/mounts /config/database.sqlite, rebuilds framework caches and runs artisan migrate --force at startup. A20-minute startup probe now protects that initialization from liveness restarts. Optional settings for cache, queues, sessions, logging, trusted API/client behavior, database sockets/TLS, notifications and filesystem providers are listed as comments without overriding persisted values. Credentials use the existing generic Secret import; FILE__ variables are supported by the LinuxServer base image.

The target uses Laravel13; its [database support matrix](https://laravel.com/docs/13.x/database) is MariaDB10.3+, MySQL5.7+, PostgreSQL10+ and SQLite3.26+. The unchanged chart image families MariaDB11, MySQL8 and PostgreSQL18 satisfy those framework minimums; the app still supports their drivers in config/database.php. Framework support is not proof of successful app migration on each server version: upstream development Compose tests PostgreSQL17 and this review did not run app migration tests on all optional backends. SQLite is the chart default and is bundled by the image. No SQL database image is bumped by this app update.
