# Tor Proxy Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Tor](https://www.torproject.org) as a SOCKS proxy on Kubernetes, using the community [dockurr/tor](https://github.com/dockur/tor) image. Tor runs as a non-root user with a read-only root filesystem.

> [!NOTE]
> This is an unofficial community Helm chart maintained by [harish2k01](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install tor-proxy harish2k01/tor-proxy
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install tor-proxy oci://ghcr.io/harish2k01/helm-charts/tor-proxy --version 0.2.0
```

By default, this chart creates an internal `ClusterIP` Service only.

## In-Cluster URL

Applications in the same namespace can use:

```text
socks5h://tor-proxy:9150
```

Applications in other namespaces can use:

```text
socks5h://tor-proxy.<namespace>.svc.cluster.local:9150
```

Use `socks5h` when the client supports it so DNS resolution also goes through the proxy.

## Sharing One Exit IP

Tor keeps clients apart by default, so two pods usually reach a site from different exit IPs. When one app reuses another's cookies, such as Prowlarr with a challenge solver, let them share:

```yaml
sharedExit: true
```

Tor still changes the exit IP from time to time. Sites can link apps that share one.

## Tor Options

Pass options as arguments:

```yaml
extraArgs: ["--ExitNodes", "{de},{nl}", "--StrictNodes", "1"]
```

Or mount a `torrc` at `/etc/tor/torrc` with `extraVolumes` and `extraVolumeMounts`. The SOCKS port, log and data directory stay set by the chart.

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of Tor proxy replicas |
| `image.repository` | string | `dockurr/tor` | Container image repository |
| `image.tag` | string | `0.4.9.18` | Container image tag, which is the Tor version |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `sharedExit` | bool | `false` | Let all client pods share circuits and leave from the same exit IP |
| `extraArgs` | list | `[]` | Extra Tor options appended to the default command |
| `podSecurityContext` | object | non-root, UID/GID 1000 | Pod security context |
| `securityContext` | object | read-only root, no capabilities | Container security context |
| `env` | object | `{}` | Environment variables passed to the container |
| `envFrom` | list | `[]` | `envFrom` entries for ConfigMaps or Secrets |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.port` | int | `9150` | Kubernetes Service port |
| `service.targetPort` | int | `9150` | Tor SOCKS container port |
| `service.annotations` | object | `{}` | Service annotations |
| `extraContainerPorts` | list | `[]` | Additional container ports |
| `command` | list | `[]` | Replaces the chart's Tor command, including `sharedExit` and `extraArgs` |
| `args` | list | `[]` | Replaces the chart's Tor arguments; set `command` as well |
| `extraVolumes` | list | `[]` | Additional pod volumes |
| `extraVolumeMounts` | list | `[]` | Additional container volume mounts |
| `resources` | object | `{}` | Container resource requests and limits |
| `livenessProbe` | object | TCP probe on `socks` | Liveness probe configuration |
| `readinessProbe` | object | TCP probe on `socks` | Readiness probe configuration |
| `nodeSelector` | object | `{}` | Pod node selector |
| `tolerations` | list | `[]` | Pod tolerations |
| `affinity` | object | `{}` | Pod affinity |
