# Firefly III Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Firefly III](https://www.firefly-iii.org/) with an internal PostgreSQL database, upload storage, and the Firefly cron endpoint runner.

> [!NOTE]
> This is an unofficial community Helm chart maintained by [harish2k01](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://harish2k01.github.io/helm-charts
helm repo update
helm install firefly-iii harish2k01/firefly-iii
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install firefly-iii oci://ghcr.io/harish2k01/helm-charts/firefly-iii --version 0.5.1
```

The default inline secrets are placeholders for evaluation only. For persistent or public deployments, provide your own Kubernetes Secret and set `firefly.secrets.existingSecret`.

Minimum secret keys:

```text
APP_KEY
DB_PASSWORD
STATIC_CRON_TOKEN
```

`APP_KEY` and `STATIC_CRON_TOKEN` must each be exactly 32 characters.

## Install With Ingress

```yaml
firefly:
  env:
    APP_URL: https://firefly.example.com

ingress:
  enabled: true
  className: nginx
  hosts:
    - host: firefly.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: firefly-iii-tls
      hosts:
        - firefly.example.com
```

## Install With Gateway API HTTPRoute

```yaml
firefly:
  env:
    APP_URL: https://firefly.example.com

httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - firefly.example.com
```

## Database

Firefly III requires PostgreSQL. Enable exactly one of `postgres` (bundled StatefulSet, the default), `cnpg` or `externalDatabase`.

### External PostgreSQL

```yaml
postgres:
  enabled: false
externalDatabase:
  enabled: true
  host: postgresql.database.svc
  database: firefly
  username: firefly
  existingSecret: firefly-db   # empty uses DB_PASSWORD from firefly.secrets
  passwordKey: password
```

### CloudNativePG

Set `cnpg.enabled=true` to run the database as a [CloudNativePG](https://cloudnative-pg.io/) `Cluster` (the operator and its CRDs must already be installed). The operator generates the application password in the `<cluster>-app` Secret, which the chart wires into Firefly III; `instances` greater than 1 adds a streaming standby with automatic failover.

```yaml
postgres:
  enabled: false
cnpg:
  enabled: true
  instances: 2
  storage:
    size: 8Gi
    storageClass: longhorn
```

The default `imageName` is `ghcr.io/cloudnative-pg/postgresql:16-standard-trixie`: the same major version as the bundled PostgreSQL image, on a tag that tracks the current minor release. The operator imports with this image's `pg_dump`, which must be the same or a newer minor release than the source server. An older one can emit options that the restore rejects. Avoid the plain `ghcr.io/cloudnative-pg/postgresql:16` tag, which is an older system image that lags a minor release behind.

#### Moving from the bundled PostgreSQL to CloudNativePG

The operator can copy the bundled database into the new cluster once, during its first bootstrap:

1. Back up the bundled database.
2. Enable `cnpg` with `cnpg.import.enabled=true` and keep `postgres.enabled=true`. The bundled database keeps running as the import source while Firefly III switches to the `<cluster>-rw` service and waits for the import to finish.
3. After Firefly III works on CloudNativePG, set `postgres.enabled=false`. The bundled StatefulSet is removed; its PVC is kept until you delete it. Leaving `cnpg.import` enabled afterwards is harmless because the operator only reads it at bootstrap.

```bash
helm upgrade firefly-iii harish2k01/firefly-iii --reuse-values \
  --set cnpg.enabled=true --set cnpg.import.enabled=true
```

Set `cnpg.import.source=external` with `host`, `database`, `username` and `existingSecret` to import from another PostgreSQL server instead.

With `cnpg` or an `externalDatabase.existingSecret`, `DB_PASSWORD` in `firefly.secrets` is no longer used by the application.

## Upgrading

Firefly III migrates its database when the new pod starts and does not support going back to an older version. Take a dump first, for example with CloudNativePG:

```bash
kubectl exec -n firefly-iii firefly-iii-cnpg-1 -c postgres -- pg_dumpall > firefly-iii.sql
```

To roll back, restore the dump and install the previous chart version. See the [CHANGELOG](CHANGELOG.md) for the changes in each release.

### 0.4.0 (Firefly III 6.7)

- Firefly III 6.7 has a new user interface. `FIREFLY_III_LAYOUT` no longer has an effect and was removed from the defaults.
- The rule engine's expression engine is off by default after the upgrade. Turn it on again under `/settings` if your rules use expressions.
- The image raises the PHP memory limit to 512M. Keep a `firefly.resources` memory limit above that, or set `PHP_MEMORY_LIMIT` in `firefly.env`.

## Values

The application uses `Recreate` upgrades so the old pod releases its upload PVC before its replacement starts. This avoids a rolling update waiting indefinitely when a `ReadWriteOnce` volume must move between nodes. Upgrades have a brief interruption. Change `deployment.strategy` only when your storage and application setup support overlapping pods. Keep one replica with the default single-writer storage.

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of Firefly III replicas |
| `deployment.strategy.type` | string | `Recreate` | Release the upload PVC before starting replacement pods |
| `image.repository` | string | `fireflyiii/core` | Firefly III image repository |
| `image.tag` | string | `version-6.7.25` | Firefly III image tag |
| `service.port` | int | `80` | Kubernetes Service port |
| `service.targetPort` | int | `8080` | Firefly III container port |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `persistence.upload.enabled` | bool | `true` | Create upload storage PVC |
| `persistence.upload.labels` | object | `{}` | Extra labels for the generated claim |
| `postgres.enabled` | bool | `true` | Deploy the internal PostgreSQL StatefulSet |
| `cnpg.enabled` | bool | `false` | Use a CloudNativePG Cluster instead |
| `cnpg.instances` | int | `1` | PostgreSQL instances; 2+ adds failover |
| `cnpg.import.enabled` | bool | `false` | Import an existing database at first bootstrap |
| `externalDatabase.enabled` | bool | `false` | Use an existing PostgreSQL server |
| `externalDatabase.host` | string | `""` | External server hostname |
| `postgres.persistence.enabled` | bool | `true` | Create PostgreSQL storage |
| `cronjob.enabled` | bool | `true` | Enable the Firefly III cron endpoint runner |
| `cronjob.podSecurityContext` | object | restricted, UID 100 | CronJob pod security context |
| `cronjob.securityContext` | object | restricted | CronJob container security context |
| `firefly.secrets.existingSecret` | string | `""` | Existing Secret containing Firefly secret keys |
| `firefly.env.APP_URL` | string | `http://localhost` | External Firefly III URL |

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
