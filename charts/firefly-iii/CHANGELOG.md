# Changelog

## 0.5.1

### Application changes

Firefly III 6.7.23 → 6.7.25 ([6.7.24](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.24), [6.7.25](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.25)):

- Security: MFA token validation and webhook timeouts are fixed, MFA backup codes are deleted when MFA is disabled, and rule engine sanitization covers more fields.
- Creating a transaction no longer fails with PostgreSQL and webhooks enabled.
- Storing transactions and the budget overview need fewer database queries.
- Specific dashboard charts and items can be hidden, and the report page has a new account selector.
- Fixes for account order and group totals on the dashboard, yearly date ranges, and recurring transaction previews.

No database migrations or new environment variables.

## 0.5.0

### Chart changes

- Add `persistence.upload.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.4.2

### Application changes

Firefly III 6.7.20 → 6.7.23 ([6.7.21](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.21), [6.7.22](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.22), [6.7.23](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.23)):

- Security: search terms and piggy bank names in audit logs are escaped, rule engine sanitization and preference name filtering are corrected, and OAuth device grants are disabled. Clients that sign in with the device flow must use another grant or a personal access token.
- Rules set to "when a transaction is created" no longer run on edits, and rules can no longer change the amount of reconciled transactions.
- Monthly summaries update when a transaction moves to another month. Filters and sorting stay applied after a page refresh.
- Dashboard charts can be hidden.

No database migrations or new environment variables.

## 0.4.1

### Chart changes

- The cron CronJob now runs under the Pod Security "restricted" profile: non-root as the curl image's `curl_user` (UID 100, GID 101), `RuntimeDefault` seccomp, no privilege escalation, all capabilities dropped and a read-only root filesystem. It no longer mounts a service account token. Configure it with the new `cronjob.podSecurityContext` and `cronjob.securityContext` values.

## 0.4.0

### Application changes

Firefly III moves from 6.6.6 to [6.7.20](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.20). The 6.7 series ([6.7.0 release notes](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.0)) brings:

- A new user interface: new AdminLTE layout, Blade templates instead of Twig, new transaction forms and Bootstrap Icons. The old v1 and experimental v2 layouts are gone, so `FIREFLY_III_LAYOUT` no longer has any effect.
- The rule engine's expression engine is now off by default. Turn it on again under `/settings` if your rules use expressions.
- Cron jobs now run per user. The chart's CronJob uses `STATIC_CRON_TOKEN`, which still runs recurring transactions, auto-budgets, exchange rates, bill reminders and webhooks for every user.
- New features: an all-transactions view, category colours, grouped accounts and categories, a rule action that changes the transaction date, "payment processor" expense and revenue accounts, a dashboard Sankey chart and in-app release notes.
- Many security fixes, among them MFA bypasses, rule actions that could run commands on the server, preference overwrites, search-based denial of service and an access token being written to the log in full. The web UI now refuses to start with the public example `APP_KEY` values from `.env.example`.
- PostgreSQL fixes that matter for this chart: preferences with mixed-case names (for example the front-page accounts and the date range) now persist ([6.7.18](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.18), [6.7.20](https://github.com/firefly-iii/firefly-iii/releases/tag/v6.7.20)).

The container now runs PHP 8.6.0 (from 8.5.7) with a 512M PHP memory limit (from 256M) and larger OPcache settings. If you set a memory limit in `firefly.resources`, allow for the higher PHP limit. The user (`www-data`), port 8080 and the `/health` endpoint used by the probes are unchanged.

### Database

Firefly III runs its migrations when the new pod starts. The only schema change in this range adds a nullable `color` column to `categories`; the other migration changes only make existing migrations safe to re-run. PostgreSQL 16, used by the bundled `postgres` and default `cnpg` images, remains supported.

Take a database dump before upgrading. Going back to 6.6.6 is not supported by Firefly III: to roll back, restore the dump together with the previous chart version.

### Chart changes

- Remove `FIREFLY_III_LAYOUT` from `firefly.env` and `IPINFO_TOKEN` from `firefly.secrets.inline`. Firefly III no longer reads either value. Values you set yourself are still rendered.
- Document `CACHE_STORE`, the current name for the cache driver setting. `CACHE_DRIVER` keeps working and stays the chart default.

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
