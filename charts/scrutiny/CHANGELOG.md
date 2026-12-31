# Changelog

## 0.4.0

### Chart changes

- Add `persistence.scrutiny.labels` and `persistence.influxdb.labels` for extra labels on the generated PersistentVolumeClaims, for example to select them for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.3.3

### Application changes

Scrutiny [v0.10.0 → v0.11.0](https://github.com/AnalogJ/scrutiny/releases/tag/v0.11.0) ([source diff](https://github.com/AnalogJ/scrutiny/compare/v0.10.0...v0.11.0)):

- SMART attribute thresholds can be overridden per device with `devices[].attribute_overrides` in `scrutiny.yaml`. The drive's own SMART failure verdict is never suppressed.
- The default duration of the dashboard temperature chart is configurable in the dashboard settings, and the chart now opens on that range (default: week) instead of the whole history.
- Collector errors count as uploads for missed-upload notifications, SCSI temperatures are read from environmental reports, and unknown temperatures no longer add a history point.
- A `scrutiny_uuid` listed twice under `devices` is rejected at startup.

One automatic SQLite migration adds the temperature chart setting. Back up the config volume before upgrading. InfluxDB is unchanged.

To use attribute overrides, edit `/opt/scrutiny/config/scrutiny.yaml` in the config volume: the chart only seeds this file on first startup and keeps an existing one.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

v0.9.2-web → v0.10.0-web adds friendly device names, upload-period estimation and notification controls. Two automatic application SQLite migrations add estimated_upload_period and friendly_name. Take a consistent config PVC/SQLite backup and restore matched data for rollback. Existing seeded YAML is not replaced: edit persisted configuration for device scrutiny_uuid, notifications.disabled/on_missed_upload/on_smartctl_error/upload_period. Collector allow_listed_devices applies to its scanning configuration. InfluxDB stays at 2.9.1.

Source: [upstream changes](https://github.com/AnalogJ/scrutiny/compare/v0.9.2...v0.10.0).

### Chart changes

Document opt-in notification settings; explicitly clear RollingUpdate settings when using Recreate to keep an existing Deployment transition valid.

## 0.2.4 — BusyBox 1.38.0

### App changes

The init image is pinned to BusyBox 1.38.0 (previously 1.36). [Upstream release notes](https://busybox.net/) explicitly label 1.38.0 **unstable**; review this release status before production use. [Official image metadata](https://github.com/docker-library/official-images/blob/master/library/busybox) confirms the version and architectures. This update does not change the application image beyond the prerequisite app/dependency PR.

Reviewed all intervening 1.37 and 1.38 release notes and the init script: it uses only sh -c, test -f and plain cp. Shell changes include stricter unknown options, heredoc fixes and removal of the nonstandard chdir builtin; none is used here. The cp -aT symlink fix does not affect plain file copy. Existing persisted scrutiny.yaml is intentionally preserved.

### Chart changes

Merge InfluxDB PR #20 before BusyBox PR #19. PR #19 includes both prerequisites and uses distinct chart versions to avoid publishing two different packages under the same version. Its GitHub Actions smoke job runs both charts' actual rendered init scripts in isolated Linux containers, including copy/preserve-existing-file behavior and both forwarding keys. Helm rendering alone does not prove shell behavior; check that job before merging. Existing production data and nodes are not touched by that smoke test.

## 0.2.3 — InfluxDB 2.9.1

### App changes

Compatibility review: Scrutiny v0.9.2 uses the InfluxDB v2 Go client and v2 onboarding, bucket, task, write and Flux query APIs. The 2.8-to-2.9 upgrade retains those APIs; no InfluxDB 3 upgrade is involved. An isolated GitHub Actions smoke job starts the actual Scrutiny image against InfluxDB 2.8, writes disposable metrics, upgrades the same disposable database to 2.9.1, and checks authenticated queries plus Scrutiny health/summary. Its result is required evidence before merging. Upstream config/source compatibility alone is not proof that a production dataset will migrate.

The InfluxDB sidecar moves from 2.8 to the verified 2.9.1 patch release. Scrutiny stays at v0.9.2-web; its HTTP API and sidecar port 8086 are unchanged. Back up both PVCs and export any API tokens you need before upgrading.

InfluxDB 2.9 enables token hashing by default and automatically migrates stored raw tokens to hashes. Existing client token strings remain valid, but the server can no longer reveal them. Preserve token strings securely outside the database. Rolling back to pre-2.8 requires a manual database downgrade and token recreation; restoring a pre-upgrade backup is the recovery route. Disabling hashing later does not recover plaintext tokens. To explicitly retain raw token storage during a planned compatibility window, set:

```yaml
influxdb:
  env:
    INFLUXD_USE_HASHED_TOKENS: "false"
```

The new `influxdb.env`, `influxdb.envFrom` and `influxdb.args` hooks expose upstream configuration without replacing the image entrypoint. For example, use `INFLUXD_STORAGE_MAX_CONCURRENT_COMPACTIONS` to tune compaction concurrency, or `args: ["--log-level=debug"]`. Leave these empty to use upstream defaults. The 2.9 release also improves environment override handling and backup gzip compression configuration; backup command flags belong in your backup job, not the long-running server arguments. The 2.9.1 patch fixes compaction queue behavior.

### Chart changes

The chart now includes a complete commented reference for launcher runtime environment flags and the container bootstrap settings, plus Scrutiny runtime configuration. New envFrom/extraEnv and mount hooks support Secret-backed credentials without copying them into plain values. The Deployment now defaults to `deploymentStrategy.type: Recreate` so old and new database processes cannot share a writable PVC during rollout. Expect brief downtime. The existing first-start-only Scrutiny config seeding is retained: edits to the ConfigMap do not overwrite an existing PVC configuration.

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `influxdb.env` | object | `{}` | Additional InfluxDB environment settings |
| `influxdb.envFrom` | list | `[]` | Secret/ConfigMap environment sources |
| `influxdb.args` | list | `[]` | influxd command-line flags |
| `deploymentStrategy.type` | string | `Recreate` | Stop old database writers before starting a replacement |

Sources reviewed: [2.9.0 release notes](https://github.com/influxdata/influxdb/releases/tag/v2.9.0), [2.9.1 release notes](https://github.com/influxdata/influxdb/releases/tag/v2.9.1), [2.8.0 to 2.9.1 source comparison](https://github.com/influxdata/influxdb/compare/v2.8.0...v2.9.1), [token storage compatibility](https://github.com/influxdata/influxdb/blob/v2.9.1/authorization/storage.go), [container entrypoint](https://github.com/influxdata/influxdata-docker/blob/master/influxdb/2.9/entrypoint.sh), and [official image tags](https://github.com/docker-library/official-images/blob/master/library/influxdb).

Helm rendering verifies chart wiring; it does not validate a migration of your production database. Test a restored backup before production rollout.
