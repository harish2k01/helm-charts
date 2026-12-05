# AdGuard Home Sync Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [adguardhome-sync](https://github.com/bakito/adguardhome-sync), which copies AdGuard Home configuration from an origin instance to one or more replicas on a schedule: filter lists and custom rules, DNS rewrites, clients, blocked services, DNS and DHCP settings, and general settings. Query logs and statistics are not synced.

It runs `adguardhome-sync run` with configuration from environment variables, and reads the AdGuard Home logins from a Kubernetes Secret. The chart can reference a Secret managed outside Helm, create a normal Secret from private values, or create a Bitnami SealedSecret. Nothing is deployed until `sync.origin.url` and at least one `sync.replicas` entry are set.

> [!NOTE]
> This is an unofficial community Helm chart maintained by [harish2k01](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

Both the origin and the replicas must already be set up through the AdGuard Home installation wizard, unless `autoSetup` is enabled for a replica.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update

kubectl create secret generic adguardhome-sync-credentials \
  --namespace adguard-home \
  --from-literal=origin-username=admin \
  --from-literal=origin-password='...' \
  --from-literal=replica1-username=admin \
  --from-literal=replica1-password='...'

helm install adguardhome-sync harish2k01/adguardhome-sync --namespace adguard-home \
  --set sync.origin.url=http://adguard-home:3000 \
  --set 'sync.replicas[0].url=http://192.168.1.3' \
  --set credentials.secretName=adguardhome-sync-credentials
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install adguardhome-sync oci://ghcr.io/harish2k01/helm-charts/adguardhome-sync --version 0.2.1
```

## Credentials

The Secret holds one key per login. Replica keys are numbered from 1 in the order of `sync.replicas`:

| Key | Used for |
| --- | --- |
| `origin-username`, `origin-password` | The origin instance |
| `replica1-username`, `replica1-password` | The first replica, then `replica2-…` and so on |
| `api-username`, `api-password` | Optional login for the sync web UI and API |

Without `api-username`/`api-password` the sync web UI is unauthenticated, so keep the Service internal. Health checks (`/livez`, `/readyz`) never need a login.

For GitOps with Bitnami Sealed Secrets, seal the keys and let the chart create the SealedSecret:

```yaml
credentials:
  secretName: adguardhome-sync-credentials
  sealedSecret:
    enabled: true
    encryptedData:
      origin-username: Ag...
      origin-password: Ag...
      replica1-username: Ag...
      replica1-password: Ag...
```

## Choosing what to sync

Everything is synced by default, as upstream does. Turn off what must differ per instance. DHCP and TLS usually do: only one DHCP server should run per network, and certificate paths differ between hosts.

```yaml
sync:
  features:
    tlsConfig: false
    dhcp:
      serverConfig: false
      staticLeases: false
```

## Web UI

The web UI on the API port shows the last sync result and log, and can start a sync. It is served by the ClusterIP Service; to reach it through a Gateway API controller, enable a named route:

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: internal-gateway
        namespace: ingress
        sectionName: https
    hostnames:
      - adguardhome-sync.internal.example.com
```

Add `api-username` and `api-password` to the credentials Secret to require a login, or keep the route on an internal Gateway.

## Metrics

Set `api.metrics.enabled=true` to expose Prometheus metrics on the API port, and `serviceMonitor.enabled=true` to create a Prometheus Operator ServiceMonitor. Metrics require the `api-…` keys to be unset or the scraper to authenticate.

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Sync pods; keep 1 |
| `image.repository` | string | `ghcr.io/bakito/adguardhome-sync` | Container image repository |
| `image.tag` | string | `v0.10.1` | Versioned container image tag, suitable for Renovate updates |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `podSecurityContext` | object | non-root UID 1001, RuntimeDefault seccomp | Pod security context |
| `securityContext` | object | read-only root, no privilege escalation, all capabilities dropped | Container security context |
| `sync.cron` | string | `*/10 * * * *` | Sync schedule; empty syncs once at startup |
| `sync.runOnStart` | bool | `true` | Sync when the pod starts |
| `sync.continueOnError` | bool | `false` | Continue with other replicas/features after an error |
| `sync.origin.url` | string | `""` | AdGuard Home instance to copy from (required) |
| `sync.origin.webURL` | string | `""` | Browser URL shown in the sync web UI |
| `sync.origin.insecureSkipVerify` | bool | `false` | Accept a self-signed certificate |
| `sync.replicas` | list | `[]` | Replicas: `url` (required), `webURL`, `insecureSkipVerify`, `autoSetup`, `interfaceName`, `dhcpServerEnabled` |
| `sync.features.*` | bool | `true` | What to sync: `generalSettings`, `protectionStatus`, `queryLogConfig`, `statsConfig`, `clientSettings`, `services`, `theme`, `tlsConfig`, `dns.{accessLists,serverConfig,rewrites}`, `dhcp.{serverConfig,staticLeases}`, `filters.{blacklist,whitelist,userRules}` |
| `sync.extraEnv` | object | `{}` | Extra upstream environment variables (not credentials) |
| `sync.envFrom` | list | `[]` | Extra env from ConfigMaps/Secrets |
| `credentials.secretName` | string | `""` | Secret with the logins; empty uses `<fullname>-credentials` |
| `credentials.create` | bool | `false` | Create a plain Secret from `originUsername`, `originPassword`, `replicas[]` |
| `credentials.sealedSecret.enabled` | bool | `false` | Create a SealedSecret from `encryptedData` |
| `api.port` | int | `8080` | Web UI, health and metrics port |
| `api.metrics.enabled` | bool | `false` | Expose Prometheus metrics |
| `api.metrics.scrapeInterval` | string | `30s` | Metric refresh interval as a duration (`30s`, `2m`); a bare integer is read as seconds |
| `service.enabled` | bool | `true` | Create the ClusterIP Service |
| `service.port` | int | `8080` | Service port |
| `httpRoutes.<name>` | object | `main` disabled | Gateway API HTTPRoutes to the web UI: `enabled`, `annotations`, `parentRefs`, `hostnames`, `rules` (backends are set by the chart) |
| `serviceMonitor.enabled` | bool | `false` | Create a ServiceMonitor (needs metrics and the Service) |
| `serviceMonitor.interval` | string | `1m` | Scrape interval |
| `serviceMonitor.labels` | object | `{}` | Labels your Prometheus selects on |
| `resources` | object | `{}` | Container resources |
| `livenessProbe` / `readinessProbe` | object | `/livez` / `/readyz` on `http` | Health probes; readiness logs in to every instance, so it allows 10 s every 30 s |
| `extraVolumes` / `extraVolumeMounts` | list | `[]` | Extra mounts, e.g. a CA bundle |
| `nodeSelector`, `tolerations`, `affinity` | | empty | Scheduling controls |
