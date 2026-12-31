# Byparr Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Byparr](https://github.com/ThePhaseless/Byparr), a Firefox-based service that solves browser challenges and answers on the same API as FlareSolverr. Prowlarr and similar apps can use it in place of FlareSolverr, or beside it.

> [!NOTE]
> This is an unofficial Helm chart maintained by [Harish](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install byparr harish2k01/byparr
```

## Install From OCI

```bash
helm install byparr oci://ghcr.io/harish2k01/helm-charts/byparr --version 0.1.1
```

The chart creates only an internal ClusterIP Service. Byparr has no login and fetches any URL it is sent, so do not expose it outside the cluster.

Each new container downloads a GeoIP database from GitHub before it opens its port, so the pod can take a minute or more to become ready.

## Use With Prowlarr

1. In **Settings → Indexers**, add a **FlareSolverr** indexer proxy. Prowlarr has no separate Byparr type.
2. Set **Host** to `http://byparr:8191`, or `http://byparr.<namespace>.svc.cluster.local:8191` from another namespace.
3. Give the proxy a tag, and add the same tag to the indexers that need it.

Set the request timeout to at least 60 seconds. A challenge can take 40 seconds or more.

### Proxies

Prowlarr repeats each request itself with the cookies Byparr returns, and sites accept those cookies only from the same public IP address. Prowlarr and Byparr must therefore leave through the same address:

- Byparr ignores the proxy that Prowlarr sends with a request. If Prowlarr has a global proxy, set `env.PROXY_SERVER` to the same one.
- To reach an indexer without the proxy instead, leave `env.PROXY_SERVER` unset and add the indexer's domain to the proxy's ignored addresses in Prowlarr.
- Tor works, for example `socks5://tor-proxy:9150`, but some sites refuse Tor addresses. If the exit address changes during a request, Byparr stops that request and it has to be tried again.

A proxy that needs a login can take its credentials from a Secret:

```yaml
env:
  PROXY_SERVER: http://proxy.example.com:8080
envFrom:
  - secretRef:
      name: byparr-credentials # PROXY_USERNAME and PROXY_PASSWORD
```

## Memory

Each request starts its own browser. Browser profiles and shared memory are kept in RAM by default and count toward the container's memory limit:

```yaml
resources:
  requests:
    cpu: 500m
    memory: 512Mi
  limits:
    memory: 4Gi
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of Byparr replicas |
| `image.repository` | string | `ghcr.io/thephaseless/byparr` | Container image repository |
| `image.tag` | string | `3.1.1` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `imagePullSecrets` | list | `[]` | Pull secrets for a private registry |
| `nameOverride` | string | `""` | Override the chart name in resource names |
| `fullnameOverride` | string | `""` | Override the full resource name |
| `podAnnotations` | object | `{}` | Extra pod annotations |
| `podLabels` | object | `{}` | Extra pod labels |
| `podSecurityContext` | object | UID/GID 1000, non-root | Pod security context |
| `securityContext` | object | No privilege escalation, no capabilities | Container security context |
| `env.LOG_LEVEL` | string | `info` | Byparr log level |
| `env.TZ` | string | `UTC` | Fallback timezone when it cannot be found from the public IP |
| `envFrom` | list | `[]` | Secret or ConfigMap environment sources |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.port` | int | `8191` | Kubernetes Service port |
| `service.targetPort` | int | `8191` | Port Byparr listens on |
| `service.portName` | string | `http` | Name of the port; the default probes use it |
| `tmp.enabled` | bool | `true` | Mount an emptyDir at `/tmp` for browser profiles |
| `tmp.medium` | string | `Memory` | `Memory` for RAM, or empty for node disk |
| `tmp.sizeLimit` | string | `1Gi` | Size limit of `/tmp` |
| `shm.enabled` | bool | `true` | Mount an emptyDir at `/dev/shm` |
| `shm.medium` | string | `Memory` | `Memory` for RAM, or empty for node disk |
| `shm.sizeLimit` | string | `1Gi` | Size limit of `/dev/shm` |
| `extraVolumes` | list | `[]` | Extra pod volumes |
| `extraVolumeMounts` | list | `[]` | Extra container mounts |
| `resources` | object | `{}` | Container resource requests and limits |
| `startupProbe` | object | TCP, up to 10 minutes | Startup probe |
| `livenessProbe` | object | TCP | Liveness probe |
| `readinessProbe` | object | TCP | Readiness probe |
| `nodeSelector` | object | `{}` | Pod node selector |
| `tolerations` | list | `[]` | Pod tolerations |
| `affinity` | object | `{}` | Pod affinity |

## Upgrade history

See [CHANGELOG.md](CHANGELOG.md) for application changes and compatibility notes.
