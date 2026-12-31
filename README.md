# Harish's Helm Charts

[![Artifact Hub](https://img.shields.io/endpoint?url=https://artifacthub.io/badge/repository/kubernetes-homelab-helm-charts)](https://artifacthub.io/packages/search?repo=kubernetes-homelab-helm-charts)
[![Release Charts](https://github.com/harish2k01/helm-charts/actions/workflows/release.yaml/badge.svg)](https://github.com/harish2k01/helm-charts/actions/workflows/release.yaml)
[![Lint Charts](https://github.com/harish2k01/helm-charts/actions/workflows/lint.yaml/badge.svg)](https://github.com/harish2k01/helm-charts/actions/workflows/lint.yaml)

Reliable Helm charts for self-hosted Kubernetes applications. This repository provides practical, versioned charts for media automation, analytics, dashboards, networking, monitoring, finance, storage, security, and homelab services.

Every chart is published through both the classic Helm repository format and as an OCI chart in GHCR, so users can install through the workflow they already prefer.

Browse the [chart catalog](https://charts.harish2k01.in/) to search applications, filter by category, and copy versioned Helm or OCI installation commands. Charts are created and maintained by [Harish](https://github.com/harish2k01).

## Highlights

- Dual publishing: GitHub Pages `index.yaml` and GHCR OCI charts.
- Signed packages: chart archives are published with Helm provenance files.
- Portable defaults: no personal domains, namespaces, storage classes, or cluster-specific controllers assumed.
- Versioned releases: chart packages are attached to GitHub Releases and available from the public repository index.
- Homelab friendly: charts are small, readable, and easy to customize with values files.

## Distribution

| Channel | Location | Best for |
| --- | --- | --- |
| Helm repository | `https://charts.harish2k01.in` | Classic Helm workflows with `helm repo add`, `helm search repo`, and `index.yaml`. |
| OCI registry | `oci://ghcr.io/harish2k01/helm-charts/<chart-name>` | Direct registry installs without adding a Helm repository first. |
| GitHub Releases | Per-chart version tags | Release notes and downloadable `.tgz` chart assets. |

## Quick Start

Install from the Helm repository:

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install bentopdf harish2k01/bentopdf --version 0.1.3
```

Install the same chart from GHCR OCI:

```bash
helm install bentopdf oci://ghcr.io/harish2k01/helm-charts/bentopdf --version 0.1.3
```

Customize with your own values:

```bash
helm install bentopdf harish2k01/bentopdf -f values.yaml
```

Browse every published version:

```bash
helm search repo harish2k01 --versions
```

## Requirements

- Helm 3
- Access to a Kubernetes cluster
- A configured `kubectl` context for the target cluster
- Optional: an Ingress controller or Gateway API implementation for external HTTP access

## Chart Catalog

The catalog is intentionally focused on deployable self-hosted services. Each chart keeps cluster assumptions out of defaults so it can be reused across different Kubernetes environments.

| Chart | Chart Version | App Version | Category | Description |
| --- | ---: | ---: | --- | --- |
| [`adguard-home`](charts/adguard-home) | `0.4.0` | `v1.0.3` | Network | Deploys AdGuard Home DNS filtering with persistent configuration and DNS service ports. |
| [`adguardhome-sync`](charts/adguardhome-sync) | `0.2.4` | `v0.10.4` | Network | Synchronizes AdGuard Home configuration from an origin instance to replicas. |
| [`bazarr`](charts/bazarr) | `0.5.0` | `1.6.3` | Media | Deploys Bazarr subtitle automation on Kubernetes. |
| [`bentopdf`](charts/bentopdf) | `0.3.4` | `2.8.12` | Documents | Deploys BentoPDF document conversion on Kubernetes. |
| [`byparr`](charts/byparr) | `0.1.1` | `3.1.1` | Media | Deploys Byparr, a FlareSolverr-compatible challenge solver for Prowlarr. |
| [`cloudflared`](charts/cloudflared) | `0.2.6` | `2026.12.2` | Network | Deploys Cloudflare Tunnel cloudflared connectors on Kubernetes. |
| [`feishin`](charts/feishin) | `0.2.1` | `1.17.0` | Media | Deploys Feishin music streaming client on Kubernetes. |
| [`filebrowser-quantum`](charts/filebrowser-quantum) | `0.2.0` | `2.1.1-stable` | Storage | Deploys the FileBrowser Quantum web file manager for existing file shares. |
| [`firefly-iii`](charts/firefly-iii) | `0.5.1` | `version-6.7.25` | Finance | Deploys Firefly III with PostgreSQL for personal finance tracking. |
| [`flaresolverr`](charts/flaresolverr) | `0.2.1` | `v3.5.2` | Media | Deploys FlareSolverr request solving for automation stacks. |
| [`freshrss`](charts/freshrss) | `0.2.0` | `1.31.1` | Reading | Deploys the FreshRSS feed reader with scheduled refresh and mobile app APIs. |
| [`ghost`](charts/ghost) | `0.4.1` | `6.85.2-alpine` | Publishing | Deploys Ghost publishing platform with persistent content storage and MySQL. |
| [`homepage`](charts/homepage) | `0.5.0` | `2.11.0` | Dashboard | Deploys Homepage dashboard with Kubernetes discovery support. |
| [`jellyfin`](charts/jellyfin) | `0.3.1` | `10.11.11` | Media | Deploys Jellyfin media server with library mount support. |
| [`k8s-debug-pod`](charts/k8s-debug-pod) | `0.1.2` | `0.1.1` | Operations | Deploys an Ubuntu-based Kubernetes troubleshooting pod. |
| [`navidrome`](charts/navidrome) | `0.6.0` | `0.66.0` | Media | Deploys Navidrome music streaming with separate app data and music PVCs. |
| [`ntfy`](charts/ntfy) | `0.2.2` | `v2.41.0` | Notifications | Deploys the ntfy push notification server with private topics by default. |
| [`owncloud`](charts/owncloud) | `0.4.1` | `11.1.0` | Storage | Deploys ownCloud Server with persistent file storage, MariaDB, and Redis. |
| [`pocket-id`](charts/pocket-id) | `0.4.3` | `v3.6.0` | Security | Deploys Pocket ID passkey-based OIDC provider on Kubernetes. |
| [`profilarr`](charts/profilarr) | `0.3.0` | `2.3.1` | Media | Deploys Profilarr profile management with optional release parsing for Radarr and Sonarr. |
| [`prowlarr`](charts/prowlarr) | `0.6.0` | `3.2.1` | Media | Deploys Prowlarr indexer management for media automation. |
| [`pve-exporter`](charts/pve-exporter) | `0.3.1` | `3.12.0` | Monitoring | Deploys the prometheus-pve-exporter for Proxmox VE metrics. |
| [`qbittorrent`](charts/qbittorrent) | `0.4.1` | `5.3.2` | Media | Deploys qBittorrent with persistent configuration and media mounts. |
| [`qbittorrent-exporter`](charts/qbittorrent-exporter) | `0.1.2` | `v2.0.4` | Monitoring | Deploys the martabal qBittorrent Prometheus exporter. |
| [`radarr`](charts/radarr) | `0.6.1` | `7.1.2` | Media | Deploys Radarr movie automation with reusable release values. |
| [`scrutiny`](charts/scrutiny) | `0.4.0` | `v0.11.0-web` | Monitoring | Deploys Scrutiny web and API components for S.M.A.R.T. collectors. |
| [`seerr`](charts/seerr) | `0.5.0` | `v3.5.2` | Media | Deploys Seerr media request management for shared libraries. |
| [`sonarr`](charts/sonarr) | `0.5.0` | `4.0.20` | Media | Deploys Sonarr TV automation with PVC and ingress options. |
| [`speedtest-tracker`](charts/speedtest-tracker) | `0.6.1` | `1.19.0` | Monitoring | Deploys Speedtest Tracker for scheduled network performance checks. |
| [`syncthing`](charts/syncthing) | `0.4.0` | `2.2.0` | Storage | Deploys Syncthing continuous file synchronization with persistent state and sync ports. |
| [`tailscale`](charts/tailscale) | `0.2.1` | `v1.106.6` | Network | Deploys Tailscale as a Kubernetes subnet router and exit node. |
| [`tor-proxy`](charts/tor-proxy) | `0.2.0` | `0.4.9.18` | Network | Deploys a Tor SOCKS proxy for workloads that need routed egress. |
| [`umami`](charts/umami) | `0.5.3` | `3.5.1` | Analytics | Deploys Umami privacy-focused web analytics with PostgreSQL. |
| [`uptime-kuma`](charts/uptime-kuma) | `0.4.1` | `2.5.14-slim` | Monitoring | Deploys Uptime Kuma for self-hosted uptime monitoring. |
| [`vaultwarden`](charts/vaultwarden) | `0.5.0` | `1.38.0` | Security | Deploys Vaultwarden password management on Kubernetes. |
| [`wallos`](charts/wallos) | `0.2.0` | `6.2.1` | Finance | Deploys Wallos subscription tracking with persistent data and optional OIDC login. |

## Media Automation Pattern

Media charts are designed to be installed independently. Install the same chart more than once by using different release names and values files:

```bash
helm install radarr harish2k01/radarr
helm install radarr4k harish2k01/radarr -f radarr4k-values.yaml
helm install sonarr-anime harish2k01/sonarr -f sonarr-anime-values.yaml
```

For qBittorrent and the media automation apps, mount the same existing PVC at the same path to preserve hardlinks and atomic moves:

```yaml
media:
  enabled: true
  existingClaim: media-vault-pvc
  mountPath: /vault
  readOnly: false
```

Jellyfin can mount selected folders from the same PVC as read-only libraries:

```yaml
media:
  enabled: true
  existingClaim: media-vault-pvc
  readOnly: true
  mounts:
    - mountPath: /movies
      subPath: Movies
    - mountPath: /tv
      subPath: Shows
```

## Common Commands

Install into a namespace:

```bash
helm install bentopdf harish2k01/bentopdf --namespace apps --create-namespace
```

Upgrade a release:

```bash
helm repo update
helm upgrade bentopdf harish2k01/bentopdf -f values.yaml
```

Upgrade from OCI:

```bash
helm upgrade bentopdf oci://ghcr.io/harish2k01/helm-charts/bentopdf --version 0.1.3 -f values.yaml
```

Uninstall a release:

```bash
helm uninstall bentopdf
```

## Repository URLs

```text
Helm repository: https://charts.harish2k01.in
Index file:      https://charts.harish2k01.in/index.yaml
OCI registry:   oci://ghcr.io/harish2k01/helm-charts/<chart-name>
```

## Chart Signing

Release builds sign every chart package with Helm provenance. The public key is published at:

```text
https://charts.harish2k01.in/chart-signing-key.asc
```

To verify a downloaded package:

```bash
curl -fsSLO https://charts.harish2k01.in/chart-signing-key.asc
curl -fsSLO https://charts.harish2k01.in/bentopdf-0.1.3.tgz
curl -fsSLO https://charts.harish2k01.in/bentopdf-0.1.3.tgz.prov
gpg --dearmor < chart-signing-key.asc > chart-signing-key.gpg
helm verify bentopdf-0.1.3.tgz --keyring ./chart-signing-key.gpg
```

## Release Publishing

Published chart versions are immutable. Changes anywhere inside a chart directory, including its README and schema, require a chart version bump. CI checks this on pull requests and pushes to main: on pull requests it is the `release-ready` check, separate from `lint`.

The release workflow reuses existing signed archives, packages new versions, and repairs incomplete GitHub release assets. Historical packages remain available through the Helm index. History downloads run four at a time, and any failed restoration stops deployment.

Successful OCI checks and publications are recorded by archive SHA-256 in the site's `release-state.json`. Later releases skip confirmed versions; a missing state file triggers a full check. The state is deployed only after OCI publishing and GitHub release creation succeed. Chart source fingerprints also prevent an existing version from being reused after its source changes.

To repair OCI versions removed outside the workflow, run **Release Charts** manually with **reconcile** enabled. This checks all historical versions even when publication receipts exist. The first optimized release performs that same full OCI check to establish the initial state.

## Catalog Website

The catalog is a static website served by GitHub Pages at `https://charts.harish2k01.in`. It includes app logos from chart metadata, light and dark themes, search/category filters, and installation details for every chart in one scrolling list. The H/home/server mark identifies Harish's homelab and serves as the favicon.

Application logos come from the [selfh.st icon collection](https://github.com/selfhst/icons) where available, using the `icon` URL in each chart's metadata. Charts without a suitable logo display app initials.

`docs/catalog.json` is generated from chart metadata in `charts/*/Chart.yaml` and categories in the chart table above. To refresh it locally with Node.js 24:

```bash
npm ci --ignore-scripts
npm run build:catalog
npm run check:catalog
npm run test:catalog
```

Serve `docs/` with a local HTTP server to preview the site; the catalog loads its JSON over HTTP. CI checks that the committed catalog matches the charts, and the release workflow regenerates it before publishing the Pages artifact. The website itself needs no Node.js server or frontend framework.
