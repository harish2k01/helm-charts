# Changelog

## 0.3.2

### Chart changes

- The cron helper image is now `curlimages/curl:8.24.0` (from 8.23.0, [release notes](https://github.com/curl/curl/releases/tag/curl-8_24_0)). The CronJob runs the same `curl --fail --silent --show-error` request against the Firefly III cron endpoint, so behaviour is unchanged. The Firefly III application version is unchanged.

## 0.3.1

### Chart changes

- The default CloudNativePG image is now `ghcr.io/cloudnative-pg/postgresql:16-standard-trixie` instead of `ghcr.io/cloudnative-pg/postgresql:16`. The plain major tag is an older system image one minor release behind the bundled `postgres` image. Its `pg_dump` can export internal column options that the restore then rejects, which made bootstrap imports from the bundled database fail. Existing clusters that use the default image roll to the new image, which has a newer operating system base; set `imageName` explicitly to keep the current one.

## 0.3.0

### Chart changes

- Add `cnpg` to run PostgreSQL as a CloudNativePG `Cluster` (requires the CloudNativePG operator and CRDs). Credentials come from the operator-generated `<cluster>-app` Secret and `instances` > 1 adds automatic failover. Existing installs are unchanged.
- Add `cnpg.import` for a one-time operator import of the bundled `postgres` database (or another PostgreSQL server) during the cluster's first bootstrap. The bundled `postgres` database may stay enabled alongside `cnpg` only as the import source.
- Add `externalDatabase` for an existing PostgreSQL server. The password comes from `externalDatabase.existingSecret` or, when empty, `DB_PASSWORD` in `firefly.secrets`.
- `postgres.enabled=false` is now supported when `cnpg` or `externalDatabase` is enabled.

## 0.2.3

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.2.2

### Application changes

None. Firefly III and PostgreSQL images and database configuration are unchanged.

### Chart changes

Default the application deployment to `Recreate` and expose `deployment.strategy` for supported custom setups. Kubernetes' default rolling update can keep the old pod running while its replacement waits for the same `ReadWriteOnce` upload PVC on another node. Recreate stops the old pod first, so upgrades can briefly interrupt service while the volume moves. Existing upload and database PVCs are reused without replacement. Align the documented and schema image default with the existing pinned app version.

Source: [Kubernetes Deployment strategies](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/#strategy). Regression coverage checks the default rollout with an existing upload PVC and an explicit rolling-update override.

## 0.2.1

### Application changes

The cron helper moves from curl 8.21.0 to 8.23.0. SMB was removed, but this chart invokes curl only over HTTP with --fail, --silent and --show-error. The wrapper entrypoint and Secret-backed cron token remain compatible; Firefly III and PostgreSQL are unchanged.

Source: [upstream changes](https://curl.se/changes.html).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.
