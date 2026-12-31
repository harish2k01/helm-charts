# Changelog

## 0.2.4

### Application changes

adguardhome-sync [v0.10.3 → v0.10.4](https://github.com/bakito/adguardhome-sync/releases/tag/v0.10.4):

- Custom filtering rules are compared line by line.
- A disabled filter stays disabled when it is added to a replica.
- A change of the Ecosia safe search setting is synced.
- Statistics no longer crash when an instance returns fewer than 24 values.

Configuration, environment variables, the API port and the entrypoint are unchanged.

## 0.2.3

### Application changes

adguardhome-sync [v0.10.2 → v0.10.3](https://github.com/bakito/adguardhome-sync/releases/tag/v0.10.3):

- DHCP static lease updates are applied before additions, avoiding conflicts when a lease moves.
- `--api-dark-mode` is registered as a boolean flag.
- Release artifacts carry SLSA attestations; dependency updates.

Configuration, environment variables, the API port and the entrypoint are unchanged.

## 0.2.2

### Application changes

adguardhome-sync v0.10.1 → v0.10.2 ([release notes](https://github.com/bakito/adguardhome-sync/releases/tag/v0.10.2)): the blocked-services schedule is no longer re-sent to the first replica on every sync ([#1015](https://github.com/bakito/adguardhome-sync/pull/1015)); Go module dependency updates. No configuration, environment variable, port or probe changes.

## 0.2.1

### Chart changes

The readiness probe now allows 10 seconds every 30 seconds. `/readyz` logs in to the origin and each replica, which took longer than the previous 1-second timeout on slower replicas and kept the pod not ready. The application version is unchanged.

## 0.2.0

### Chart changes

Add `httpRoutes` for Gateway API HTTPRoutes to the web UI, disabled by default. Each named route sets its own Gateway references, hostnames, annotations and rules; backends point at the chart's Service. The application version is unchanged.

## 0.1.1

### Chart changes

Fix startup with metrics enabled: `api.metrics.scrapeInterval` now defaults to `30s` and is passed to adguardhome-sync as a duration, which upstream requires. A bare integer is still accepted and read as seconds. The application version is unchanged.

## 0.1.0

### Chart changes

Initial chart for [adguardhome-sync](https://github.com/bakito/adguardhome-sync) v0.10.1 (`ghcr.io/bakito/adguardhome-sync:v0.10.1`).

- Syncs an origin AdGuard Home instance to one or more replicas on a cron schedule, configured through environment variables.
- Logins from an existing Secret, a chart-created Secret or a SealedSecret (`origin-*`, `replicaN-*`, optional `api-*` keys).
- Per-feature sync toggles mirroring upstream's `FEATURES_*` settings.
- ClusterIP Service for the web UI, `/livez` and `/readyz` probes, and an optional ServiceMonitor for Prometheus metrics.
- Runs as non-root UID 1001 with a read-only root filesystem and all capabilities dropped.
- Renders no workload until `sync.origin.url` and at least one replica are set.
