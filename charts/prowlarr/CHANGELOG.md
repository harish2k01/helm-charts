# Changelog

## 0.6.0

### Chart changes

- Add `persistence.config.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.5.3

### Application changes

Prowlarr 3.1.0 → 3.2.1 ([v3.2.0.5840](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.2.0.5840), [v3.2.1.5871](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.2.1.5871)):

- The housekeeping task no longer runs while other tasks are running.
- Telegram bot tokens and Slack webhook URLs are hidden in logs.
- Multiple `Set-Cookie` response headers are kept separate, and Toloka sends its session cookies with search results.
- HD-Torrents and SecretCinema are now YAML indexer definitions. If you use either, check it under Indexers after upgrading and add it again if it is reported as unavailable.
- Indexer fixes and category updates for RuTracker.org, MyAnonamouse, NzbIndex, GGn, XSpeeds and SpeedApp. .NET moves to 10.0.16.

No database schema migrations or new environment/runtime options were added ([comparison](https://github.com/Prowlarr/Prowlarr/compare/v3.1.0.5799...v3.2.1.5871)). Back up `/config` (and the PostgreSQL database, if used) before upgrading.

## 0.5.2

### Chart changes

- Update the `database.waitForDatabase` init container image from `busybox:1.36` to `busybox:1.38` ([BusyBox 1.37.0 and 1.38.0 release notes](https://busybox.net/news.html)). The init container only runs `sh`, `nc -z`, `echo` and `sleep`, whose behaviour is unchanged. It is used only when `database.postgresql` or `database.cnpg` is enabled.

## 0.5.1

### Application changes

Prowlarr 3.0.2 → 3.1.0 ([v3.1.0.5799](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.1.0.5799)):

- New per-indexer query timeout setting, configured in the UI for each indexer.
- Multiple categories are supported in Cardigann definitions; MyAnonamouse parsing of numeric titles is fixed; history events are handled asynchronously.
- Updated libraries include Npgsql and Dapper. No database schema migrations or new environment/runtime options were added ([comparison](https://github.com/Prowlarr/Prowlarr/compare/v3.0.2.5780...v3.1.0.5799)).

Rollback: with no schema migration, the 3.0.2 image can read the 3.1.0 database; a per-indexer timeout set in 3.1.0 is not used by 3.0.2. Back up `/config` (and the PostgreSQL databases, if used) before upgrading.

The LinuxServer container wrapper only changed bundled package versions ([docker-prowlarr comparison](https://github.com/linuxserver/docker-prowlarr/compare/3.0.2.5780-ls169...3.1.0.5799-ls171)); `/config`, port 9696, PUID/PGID handling and the amd64/arm64 image platforms are unchanged.

### Chart changes

- Default image tag is `3.1.0`.

## 0.5.0

### Chart changes

- Add optional PostgreSQL support through a new `database` section. Leave it disabled to keep SQLite (no change for existing installs), or enable exactly one of:
  - `database.postgresql`: a bundled single-pod PostgreSQL 16 StatefulSet that creates the `prowlarr-main` and `prowlarr-log` databases.
  - `database.cnpg`: a CloudNativePG `Cluster` plus a `Database` for the log database (requires the CloudNativePG operator 1.25+); credentials come from the operator-generated `<cluster>-app` Secret and `instances` > 1 adds automatic failover.
  - `database.external`: an existing PostgreSQL server.
- The chart sets the application's PostgreSQL environment variables for the selected backend, replacing any conflicting entries in `env`. An init container waits for chart-managed databases.
- Enabling PostgreSQL does not migrate SQLite data; the SQLite file stays in `/config`. The application remains single-replica.

## 0.4.0

### Application changes

Prowlarr 2.7.0 → 3.0.2 is a major upgrade. Back up `/config` before upgrading.

- The application now runs on .NET 10 ([v3.0.0.5737](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.0.0.5737)). Update only by changing the image; do not use the in-app updater.
- External PostgreSQL databases must be version 15 or newer. SQLite installs are unaffected.
- No new database schema migrations or runtime configuration options were added in this range, and application sync to Sonarr/Radarr/Lidarr/Readarr is unchanged ([comparison](https://github.com/Prowlarr/Prowlarr/compare/v2.7.0.5723...v3.0.2.5780)).
- Fixes include the Forms login redirect, API keys in JSON-escaped query strings being cleansed from logs ([v3.0.1.5752](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.0.1.5752)), and rejected grabs being reported when qBittorrent already has the release; Anthelion is added as a Torznab preset ([v3.0.2.5780](https://github.com/Prowlarr/Prowlarr/releases/tag/v3.0.2.5780)).

Rollback: because no schema migration was added, the 2.7.0 image can read the 3.0.2 `/config` database; keep the pre-upgrade backup anyway.

The LinuxServer container wrapper is unchanged apart from bundled package versions ([docker-prowlarr comparison](https://github.com/linuxserver/docker-prowlarr/compare/2.7.0.5723-ls168...3.0.2.5780-ls169)); `/config`, port 9696, PUID/PGID handling and the amd64/arm64 image platforms are unchanged.

### Chart changes

- Default image is `lscr.io/linuxserver/prowlarr:3.0.2`. Values, templates and persistence are unchanged; the Deployment keeps the `Recreate` strategy.

## 0.3.3

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.2

### Application changes

2.6.5 → 2.7.0 changes AllowedHosts handling: wildcard bind addresses such as 0.0.0.0 and [::] are ignored as allowed hosts. Configure actual DNS names or IP addresses. Keep the chart's unauthenticated /ping probes and existing localhost Host header.

Source: [upstream changes](https://github.com/Prowlarr/Prowlarr/releases/tag/v2.7.0.5723).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.3.1 - 2026-11-01

- Use `/ping` for default liveness and readiness probes to avoid login redirects and repeated kubelet `ProbeWarning` events.
- Preserve `Host: localhost` for deployments with hostname allowlists. Application versions and probe timing are unchanged.

## 0.2.0 - 2026-10-21

### Application changes

New hostname validation and trusted proxy settings affect reverse proxies. Configure `env.PROWLARR__SERVER__ALLOWEDHOSTS` with the externally used hostname and service DNS names (no scheme or port), and `env.PROWLARR__SERVER__TRUSTEDNETWORKS` with only your actual ingress/controller source CIDRs. Empty trusted networks now trust loopback only; forwarded client/protocol headers from ingress are otherwise ignored. No cluster CIDR is assumed. The chart sends `Host: localhost` in HTTP health probes so enabling an allowlist does not reject kubelet's pod-IP Host header.

PostgreSQL connection strings are newly available through `PROWLARR__POSTGRES__MAINDBCONNECTIONSTRING` and `PROWLARR__POSTGRES__LOGDBCONNECTIONSTRING`; put credentials in an existing Secret and reference it with `envFrom`. Existing SQLite/PVC deployments remain unchanged. qBittorrent API/auth compatibility and integration fixes are app-level settings. Configure new download clients, external IDs, search/filter features and indexers in the app; the chart preserves existing `/config`, ports, media mounts and LinuxServer PUID/PGID. Never update the binary using the app's in-container updater.

Example (replace the documentation CIDR and names with your actual proxy and hosts):

```yaml
env:
  PROWLARR__SERVER__ALLOWEDHOSTS: "prowlarr.example.com,prowlarr,prowlarr.default.svc.cluster.local"
  PROWLARR__SERVER__TRUSTEDNETWORKS: "192.0.2.0/24"
envFrom:
  - secretRef:
      name: prowlarr-database
```

Reviewed upstream release sequence: [v2.4.0.5397](https://github.com/Prowlarr/Prowlarr/releases/tag/v2.4.0.5397), [v2.5.2.5491](https://github.com/Prowlarr/Prowlarr/releases/tag/v2.5.2.5491), [v2.6.5.5623](https://github.com/Prowlarr/Prowlarr/releases/tag/v2.6.5.5623).

Container contract: [LinuxServer documentation](https://docs.linuxserver.io/images/docker-prowlarr/).

Configuration/source review: [full comparison](https://github.com/Prowlarr/Prowlarr/compare/v2.3.5.5327...v2.6.5.5623). Helm lint, default rendering, opt-in configuration rendering and catalog consistency are checked locally; this does not verify a live upgraded workload.

### Chart changes

- Pin image/app metadata and image annotation consistently to 2.6.5; refresh schema defaults, chart install examples, repository table and generated catalog.
- Add a complete runtime configuration reference and commented opt-in values, including existing and newly introduced settings; preserve application-owned configuration.
- Support existing Secrets/ConfigMaps through optional envFrom without creating credentials.
- Set the health-probe Host header to localhost so explicit host allowlists do not reject kubelet probes.

Validation: Helm lint, default rendering, optional configuration/Secret rendering, schema checks and generated-catalog tests. No production workload was modified or live database migration performed.
