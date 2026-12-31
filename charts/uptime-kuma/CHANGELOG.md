# Changelog

## 0.4.1

### Application changes

2.5.13-slim → 2.5.14-slim ([release](https://github.com/louislam/uptime-kuma/releases/tag/2.5.14), [source comparison](https://github.com/louislam/uptime-kuma/compare/2.5.13...2.5.14)).

- Uptime statistics are saved with a corrected upsert, which avoids errors when several heartbeats are stored at once ([#8366](https://github.com/louislam/uptime-kuma/pull/8366)).
- Dependency updates, including the glibc fix for rootless containers.

No configuration, port or data path changes.

## 0.4.0

### Chart changes

- Add `persistence.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.3.5

### Chart changes

The README installation examples now reference chart 0.3.5. Application versions and workload configuration are unchanged.

## 0.3.4

### Application changes

2.5.12-slim → 2.5.13-slim ([release](https://github.com/louislam/uptime-kuma/releases/tag/2.5.13), [source comparison](https://github.com/louislam/uptime-kuma/compare/2.5.12...2.5.13)).

- SNMPv3 monitors now save and reuse the configured username ([#8070](https://github.com/louislam/uptime-kuma/pull/8070)). Re-check SNMPv3 monitors created on earlier 2.5.x releases.
- Dependency security updates ([#8293](https://github.com/louislam/uptime-kuma/pull/8293), [#8226](https://github.com/louislam/uptime-kuma/pull/8226), [#8201](https://github.com/louislam/uptime-kuma/pull/8201)); the image's Chromium now rejects the distrusted eMudhra certificate, which mainly affects Real Browser monitors of sites using it.
- No environment variable, port, probe, data path or database migration changes. Rollback to 2.5.12-slim is an image downgrade.

### Chart changes

Align the image, chart metadata, values schema and catalog. The bundled mariadb:11 image is unchanged. The Deployment keeps the Recreate strategy.

## 0.3.3

### Application changes

2.5.9-slim → 2.5.12-slim. Release notes: [2.5.10](https://github.com/louislam/uptime-kuma/releases/tag/2.5.10), [2.5.11](https://github.com/louislam/uptime-kuma/releases/tag/2.5.11), [2.5.12](https://github.com/louislam/uptime-kuma/releases/tag/2.5.12) and the [source comparison](https://github.com/louislam/uptime-kuma/compare/2.5.9...2.5.12).

- 2.5.10: Docker image Node.js updated to 22.23.5 for upstream high-severity fixes; password reset fixed for embedded MariaDB ([#8138](https://github.com/louislam/uptime-kuma/pull/8138)). The slim image does not ship embedded MariaDB, so the latter does not apply to this chart's default.
- 2.5.11: dependency updates ([#8094](https://github.com/louislam/uptime-kuma/pull/8094)) and an admin-only RCE fix ([GHSA-437w-j82f-9vjh](https://github.com/louislam/uptime-kuma/security/advisories/GHSA-437w-j82f-9vjh)).
- 2.5.12: sandboxes the JSONata library used by JSON Query monitor expressions ([#8187](https://github.com/louislam/uptime-kuma/pull/8187)) and updates dependencies ([#8167](https://github.com/louislam/uptime-kuma/pull/8167)). Check JSON Query monitors after the upgrade: expressions that relied on unsafe behaviour may now fail.
- No environment variable, port, probe, data path or database migration changes. Rollback to 2.5.9-slim is an image downgrade, though it reintroduces the fixed vulnerabilities.

### Chart changes

Align the image, chart metadata, values schema and catalog. The bundled mariadb:11 image is unchanged. The Deployment already uses Recreate.

## 0.3.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.1

### Application changes

2.5.6-slim → 2.5.9-slim includes CA and security fixes for Apprise and RSS. Version 2.5.8 removes TLS/STARTTLS options from TCP Port monitors; existing ones become ordinary plaintext TCP checks. Audit these monitors and replace them with an appropriate TLS-aware monitor before rollout if coverage matters. No database migration was found in this range; keep the slim variant and existing backend.

Source: [upstream changes](https://github.com/louislam/uptime-kuma/compare/2.5.6...2.5.9).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.2.1

### Application changes

None. Application, database and init-image versions are unchanged.

### Chart changes

Use stable identity labels in StatefulSet claim templates instead of chart/app-version labels. Add the documented persistence.claimTemplateLabels maps (under each affected component's persistence settings) for deterministic preservation of existing immutable template labels. Existing installations must pin their current labels before the first upgrade; simply removing historical labels is also an immutable change. No StatefulSet/PVC replacement or database migration is performed. Regression tests compare complete claim templates across simulated chart/app version upgrades and verify legacy-label overrides.

## 0.2.0 — 2.5.6-slim

Upgrade from 2.2.1-slim, preserving the slim image variant. Reviewed every release 2.3.0, 2.3.1, 2.3.2, 2.4.0 and 2.5.0–2.5.6 and the [source comparison](https://github.com/louislam/uptime-kuma/compare/2.2.1...2.5.6).

2.3 removes status-page sorting because of performance problems and introduces UPTIME_KUMA_SQLITE_SINGLE_CONNECTION; 2.3.2 restores single-connection SQLite as the default, so no chart override is imposed. If you previously set this variable to false, reconsider it on constrained devices. 2.4–2.5 add notification providers, NTP/SFTP monitors, expanded authentication options, and fixes for SQL migrations, TCP memory use, badges and security dependencies. These are configured in the application and need no extra Kubernetes ports or default credentials. NTP monitoring makes outbound UDP123 requests; SFTP uses its configured target port.

Existing env accepts UPTIME_KUMA_SQLITE_SINGLE_CONNECTION (string true/false). UPTIME_KUMA_DEBUG_INSPECTOR=1 is an opt-in upstream debugging switch; it is deliberately not enabled or exposed. The slim image still omits browser-monitor dependencies; use the full image explicitly if real-browser monitors are required.

Back up /app/data and any external MariaDB before automatic schema migration, including widened status-stat columns and analytics-type fixes. Helm rollback cannot reverse database migrations; restore a matched data backup when downgrading.

Validation: Helm lint, default and SQLite-env/Ingress/HTTPRoute rendering, catalog regeneration/check and catalog tests. Monitor execution and persistent database upgrades were not tested live.

### Runtime configuration audit

Inspected target server/config.js, server/database.js, server runtime environment reads and docker/dockerfile. Added Secret-backed environment and volume hooks; no credentials/debug flags are enabled. The default database is image-bundled SQLite. Optional bundled MariaDB remains11; the target uses mysql2/Knex and explicit MariaDB support, but does not declare a precise tested server-major matrix in its release/source documentation. Treat MariaDB11 production compatibility as requiring a staging migration check; it is not proven by chart rendering. No database image is upgraded in this PR. Browser monitors still require a full image; settings inside monitor/notification/status-page forms remain application-managed.
