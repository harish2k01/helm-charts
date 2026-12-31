# Changelog

## 0.4.0

### Chart changes

- Add `persistence.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.3.3

### Application changes

AdGuard Home [v1.0.2 → v1.0.3](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.3) is a security and bug-fix release:

- Fixes the contents of the DNS upstream file leaking to the web UI and logs ([GHSA-m4q5-2f42-6fcx](https://github.com/AdguardTeam/AdGuardHome/security/advisories/GHSA-m4q5-2f42-6fcx)), and updates Go to 1.27.5 for its security fixes.
- ClientIDs in the allowed and disallowed client lists are no longer compared case-sensitively. Review these lists if entries differ from your clients only in letter case.
- Adds support for ML-DSA certificates.
- Fixes the blocked status of requests blocked by CNAME or IP, DNS rewrite switches, DHCP lease editing and IP address sorting in the web interface.

Configuration format, ports, data paths and the image entrypoint are unchanged.

## 0.3.2

### Application changes

AdGuard Home [v1.0.1 → v1.0.2](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.2) is a security and bug-fix release:

- Fixes an easily triggered panic and adds stronger protection against similar crashes ([GHSA-8xv2-p3c9-j63f](https://github.com/AdguardTeam/golibs/security/advisories/GHSA-8xv2-p3c9-j63f)).
- Fixes request statistics in parallel mode when a `SERVFAIL` is received, and sets the TLS handshake timeout for HTTPS upstreams.

Configuration format, ports, data paths and the image entrypoint are unchanged.

## 0.3.1

### Chart changes

The README installation examples now reference chart 0.3.1. Application versions and workload configuration are unchanged.

## 0.3.0

### Application changes

v0.107.80 → v1.0.1 is the first release of the new AdGuard Home release line: a redesigned web interface, Go security updates and many DNS, DHCP and client-settings fixes. Minor releases may now contain backward-incompatible changes, so review release notes before moving between minor versions.

- New installations default to Cloudflare DNS upstream/bootstrap servers instead of Quad9. Existing configurations are not changed; Quad9 restricts service in France from November 24, 2026, so affected users should change upstream, bootstrap and fallback servers.
- Client settings: *Use global settings* now covers protection only; blocked services have a separate switch.
- Removed deprecated HTTP APIs (for example `/control/querylog_info`, `/control/stats_info`, `/control/blocked_services/list`, `/control/safesearch/enable`) and deprecated response properties. API clients must use the current endpoints; adguardhome-sync v0.10.1 handles the v1.0 API changes.
- Removed command-line flags `--host`, `--port`/`-p`, `--no-mem-optimization` and `--no-etc-hosts`. They are ignored with a warning; `--no-etc-hosts` is migrated into `dns.hostsfile_enabled: false` and `clients.runtime_sources.hosts: false`. `-h` now only means help.
- Ports, data paths (`/opt/adguardhome/conf`, `/opt/adguardhome/work`) and the image entrypoint are unchanged.

Sources: [v1.0.0](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.0), [v1.0.1](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.1), [v1.0.0-b.1](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.0-b.1), [v1.0.0-b.2](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v1.0.0-b.2).

### Upgrade and rollback

On first start v1.0 rewrites `AdGuardHome.yaml` on the PVC from `schema_version: 34` to `35` ([migration](https://github.com/AdguardTeam/AdGuardHome/blob/v1.0.1/internal/configmigrate/v35.go)). Without `--no-etc-hosts` only the version number changes. v0.107.x refuses to start with schema 35 (`unknown current schema version 35`).

Before upgrading, back up `/opt/adguardhome/conf/AdGuardHome.yaml`. To roll back to v0.107.80, restore that backup, or set `schema_version` back to `34` in the file before starting the old image. Settings changed in the new web interface after upgrading remain in the file.

### Chart changes

Update the image, chart metadata, values schema and catalog. The deployment keeps the Recreate strategy, the existing PVC and probes.

## 0.2.2

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.2.1

### Application changes

v0.107.79 → v0.107.80 updates Go for security fixes and disables MPTCP. The macOS support change does not affect the Linux chart. DNS settings, persisted configuration and the container contract remain unchanged.

Source: [upstream changes](https://github.com/AdguardTeam/AdGuardHome/releases/tag/v0.107.80).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.1.3

### Application upgrade from v0.107.76 to v0.107.79

Review all three intervening patch releases: v0.107.77 fixes GLiNET-mode authorization and adds the query-log `reason` API filter; v0.107.78 hardens DNS transports and rule-list downloads; v0.107.79 hardens DNS-over-QUIC, supports bootstrap-server comments and installer language, and deprecates `tls.strict_sni_check`. The query-log `response_status` parameter is deprecated in favor of `reason`. These HTTP API fields do not require Kubernetes environment variables.

**Large filter lists:** downloads now default to a 256 MB limit. If an existing rule list exceeds that size, set `filtering.max_http_size` in the persisted `AdGuardHome.yaml` to a suitable nonzero size before refreshing the list. The upstream examples accept sizes such as `1 GB`. Filter update intervals can now be any integer from 0 through 8760 hours.

The application owns and rewrites `/opt/adguardhome/conf/AdGuardHome.yaml` on the writable configuration PVC. Stop the application before editing this file directly, preserve the rest of the file, and restart afterward; a read-only ConfigMap mounted over it is unsuitable. For example, the relevant application configuration is:

```yaml
filtering:
  max_http_size: 1 GB
  filters_update_interval: 24
```

Back up the work and conf PVC subdirectories before upgrading. Existing mounts, DNS Service ports, setup port 3000, optional encrypted-DNS ports, and command/args hooks remain compatible. The stable image tag does not opt into the separate upstream `edge` UI/versioning channel. If the admin UI was moved off port 3000 during setup, keep `containerPorts`, `service.ports`, and probe ports aligned with the configured address.

Sources: [full intervening changelog](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/CHANGELOG.md), [source comparison](https://github.com/AdguardTeam/AdGuardHome/compare/v0.107.76...v0.107.79), [filter-list size default](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/internal/filtering/rulelist/rulelist.go), and [application configuration](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/internal/home/config.go).

### Runtime configuration coverage

Audit all target CLI options and environment reads plus the image entrypoint/CMD and application configuration structs. The only application-specific production environment variable is the install-wizard suggested web port; the test-update URL is development-only. Values comments now document this distinction, complete argument replacement semantics, runtime/deprecated/one-shot flags, persisted application settings, and certificate Secret mounts. The chart does not replace application-managed YAML or introduce environment aliases for its config fields. The compared tags have no changes under `internal/configmigrate`; no external SQL database is deployed and the existing work/config data paths remain unchanged. Back up both subdirectories before rollout.

Sources: [runtime options](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/internal/home/options.go), [environment reads](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/internal/home/home.go), [image entrypoint](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/docker/build.Dockerfile), and [application-owned configuration](https://github.com/AdguardTeam/AdGuardHome/blob/v0.107.79/internal/home/config.go).
