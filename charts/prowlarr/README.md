# Prowlarr Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Prowlarr](https://prowlarr.com) using the LinuxServer.io container image, with persistent configuration and optional Ingress or Gateway API HTTPRoute access.

> [!NOTE]
> This is an unofficial community Helm chart maintained by [harish2k01](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://harish2k01.github.io/helm-charts
helm repo update
helm install prowlarr harish2k01/prowlarr
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install prowlarr oci://ghcr.io/harish2k01/helm-charts/prowlarr --version 0.6.0
```

## Install With Gateway API HTTPRoute

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - prowlarr.example.com
```

## Persistence

Prowlarr configuration is stored at `/config`:

```yaml
persistence:
  config:
    enabled: true
    size: 5Gi
    storageClassName: ""
```

## FlareSolverr

If you deploy the `flaresolverr` chart in the same namespace, configure Prowlarr inside the application to use:

```text
http://flaresolverr.<namespace>.svc.cluster.local:8191
```

## Database

Prowlarr uses SQLite in `/config` by default. Enable exactly one `database` section to use PostgreSQL instead; the chart sets the application's PostgreSQL environment variables for you. PostgreSQL avoids SQLite locking and corruption on network or replicated storage and enables proper database backups. Prowlarr still runs as a single replica because it schedules background jobs in-process.

Switching backends does not copy existing data. The SQLite file stays in `/config`, so disabling PostgreSQL again returns to the previous SQLite state.

Bundled PostgreSQL StatefulSet:

```yaml
database:
  postgresql:
    enabled: true
    auth:
      existingSecret: prowlarr-postgres   # key: db-password
```

CloudNativePG (requires the [CloudNativePG operator](https://cloudnative-pg.io/) 1.25 or newer). The chart creates a `Cluster` and a `Database` for the log database; the operator generates the password in the `<cluster>-app` Secret:

```yaml
database:
  cnpg:
    enabled: true
    instances: 2          # streaming standby with automatic failover
    storage:
      size: 2Gi
      storageClass: longhorn
```

Existing PostgreSQL server (the role and `prowlarr-main` and `prowlarr-log` databases must already exist):

```yaml
database:
  external:
    enabled: true
    host: postgresql.database.svc
    username: prowlarr
    existingSecret: prowlarr-postgres
    passwordKey: password
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of Prowlarr replicas |
| `image.repository` | string | `lscr.io/linuxserver/prowlarr` | Container image repository |
| `image.tag` | string | `3.2.1` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `env.PUID` | string | `3000` | LinuxServer user ID |
| `env.PGID` | string | `3000` | LinuxServer group ID |
| `env.TZ` | string | `Asia/Kolkata` | Container timezone |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.port` | int | `9696` | Kubernetes Service port |
| `service.targetPort` | int | `9696` | Prowlarr container port |
| `persistence.config.enabled` | bool | `true` | Create or mount a config PVC |
| `persistence.config.existingClaim` | string | `""` | Existing PVC for `/config` |
| `persistence.config.size` | string | `5Gi` | Config PVC size |
| `persistence.config.storageClassName` | string | `""` | Config PVC storage class |
| `persistence.config.labels` | object | `{}` | Extra labels for the generated claim |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `resources` | object | `{}` | Container resource requests and limits |
| `nodeSelector` | object | `{}` | Pod node selector |
| `tolerations` | list | `[]` | Pod tolerations |
| `affinity` | object | `{}` | Pod affinity |
| `database.postgresql.enabled` | bool | `false` | Deploy a bundled PostgreSQL StatefulSet and use it |
| `database.postgresql.auth.existingSecret` | string | `""` | Existing Secret with the bundled database password |
| `database.postgresql.auth.database` | string | `prowlarr-main` | Main database name |
| `database.postgresql.auth.logDatabase` | string | `prowlarr-log` | Log database created on first initialisation |
| `database.postgresql.persistence.size` | string | `2Gi` | Bundled database volume size |
| `database.cnpg.enabled` | bool | `false` | Create a CloudNativePG Cluster and use it |
| `database.cnpg.instances` | int | `1` | PostgreSQL instances; 2+ adds failover |
| `database.cnpg.imageName` | string | `ghcr.io/cloudnative-pg/postgresql:16` | PostgreSQL operand image |
| `database.cnpg.storage.size` | string | `2Gi` | Storage per instance |
| `database.cnpg.backup` | object | `{}` | Cluster `spec.backup`, passed through |
| `database.cnpg.spec` | object | `{}` | Extra Cluster spec merged over the generated spec |
| `database.external.enabled` | bool | `false` | Connect to an existing PostgreSQL server |
| `database.external.host` | string | `""` | External server hostname |
| `database.external.existingSecret` | string | `""` | Existing Secret with the external password |
| `database.waitForDatabase.enabled` | bool | `true` | Wait for chart-managed PostgreSQL before starting |

### Additional configuration controls

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `envFrom` | list | `[]` | Existing Secret or ConfigMap environment sources; explicit `env` takes precedence. |

## Configuration and releases

See [runtime configuration](CONFIGURATION.md) for supported environment variables, upstream defaults, persisted settings and Secret examples. See [CHANGELOG.md](CHANGELOG.md) for application release changes, chart changes and upgrade notes.

## Multiple HTTPRoutes

Use `httpRoutes` to define one or more routes, each with its own Gateway
references, hostnames, annotations, and rules. The default `main` entry is disabled.

```yaml
httpRoutes:
  internal:
    parentRefs:
      - name: internal-gateway
        namespace: ingress
        sectionName: https
    hostnames: [app.internal.example.com]
  external:
    parentRefs:
      - name: external-gateway
        namespace: ingress
        sectionName: https
    hostnames: [app.example.com]
```

Each map key is a lowercase DNS label of up to 40 characters and becomes the
resource-name suffix (`<app-fullname>-internal`, for example). Long base names are
shortened to keep the suffix and stay within 63 characters; collisions fail rendering.

| Key | Default | Description |
|---|---|---|
| `httpRoutes` | Disabled `main` entry | Named HTTPRoutes; defaults create no routes. |
| `httpRoutes.<name>.enabled` | `true` | Set false to omit an entry, including its attachments. |
| `httpRoutes.<name>.parentRefs` | Required when enabled | Gateway references, with optional namespace and listener section. |
| `httpRoutes.<name>.hostnames` | Required when enabled | Independent explicit hostname list. |
| `httpRoutes.<name>.annotations` | `{}` | Per-route annotations. |
| `httpRoutes.<name>.rules` | Path prefix `/` | Gateway API matches and filters. Backend references are always supplied by the chart using its application Service and HTTP port. |

Each route has independent hostnames, attachments, annotations, and rules.
Chart-specific backend behavior is retained; Ghost also includes its ActivityPub
endpoints when enabled. Gateway API CRDs and a compatible controller
are required; the referenced Gateway must allow attachment from this namespace.

### Migration from the single-route option

`httpRoute` has been removed. Move its settings under `httpRoutes.main` and remove
the old key entirely, including `httpRoute.enabled: false`. Old values fail
rendering with a migration message instead of silently dropping traffic. The old
resource `<app-fullname>` is replaced by `<app-fullname>-main`; coordinate the
upgrade with your GitOps pruning policy to avoid overlapping or missing routes.
Multiple hostnames and parent references apply to the whole route; use separate
entries when each hostname group must attach to a different Gateway.

### Health probes

Liveness and readiness probes use the unauthenticated `/ping` endpoint on the
application HTTP port. They retain `Host: localhost` for compatibility with host
allowlists and avoid redirects to the login page. Override
`livenessProbe.httpGet.path` and `readinessProbe.httpGet.path` when using a custom
URL base.
