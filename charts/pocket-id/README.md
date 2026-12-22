# Pocket ID Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Pocket ID](https://pocket-id.org), a simple passkey-based OIDC provider, using the official `ghcr.io/pocket-id/pocket-id` container image.

> [!NOTE]
> This is an unofficial community Helm chart maintained by [harish2k01](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://harish2k01.github.io/helm-charts
helm repo update
helm install pocket-id harish2k01/pocket-id
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install pocket-id oci://ghcr.io/harish2k01/helm-charts/pocket-id --version 0.4.2
```

## Required Configuration

Pocket ID needs a stable public `APP_URL` and an encryption key. For passkey flows, the public URL should be HTTPS.

```yaml
env:
  APP_URL: https://id.example.com
  TRUST_PROXY: "true"

secretEnv:
  existingSecret:
    name: pocket-id-secret
    keys:
      - envName: ENCRYPTION_KEY
        secretKey: encryption-key
```

For a simple test install, the chart can create the Secret:

```yaml
secretEnv:
  create: true
  values:
    ENCRYPTION_KEY: "replace-with-openssl-rand-base64-32"
```

## Web UI Access

Expose Pocket ID with Gateway API:

```yaml
env:
  APP_URL: https://id.example.com
  TRUST_PROXY: "true"

httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - id.example.com
```

Or with Ingress:

```yaml
env:
  APP_URL: https://id.example.com
  TRUST_PROXY: "true"

ingress:
  enabled: true
  className: nginx
  hosts:
    - host: id.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: pocket-id-tls
      hosts:
        - id.example.com
```

Create the first admin account at `https://id.example.com/setup`.

## Persistence

Pocket ID stores application data under `/app/data` by default:

```yaml
persistence:
  data:
    enabled: true
    size: 5Gi
    storageClassName: ""
```

To reuse an existing claim:

```yaml
persistence:
  data:
    existingClaim: pocket-id-data
```

The SQLite databases (`pocket-id.db` and, since v3, `francis.db`) and uploads live in `/app/data`; back up the whole folder while Pocket ID is stopped. Keep it on block storage: Pocket ID warns that NFS, SMB and FUSE mounts can corrupt SQLite.

`/app/cache` holds files Pocket ID can download or render again and is an emptyDir by default. It must allow running programs, because the v2 → v3 upgrade tool runs from it. `/tmp` is an emptyDir because the root filesystem is read-only.

## Upgrading from Pocket ID v2

Chart 0.4.0 moves to Pocket ID v3, which cannot be rolled back except by restoring a backup. Read the [upstream upgrade guide](https://pocket-id.org/docs/setup/upgrade-to-v3) first.

1. **Back up `/app/data`** (scale the Deployment to 0 and copy the volume) and keep the same `ENCRYPTION_KEY`; v3 re-encrypts stored secrets with it.
2. **File owner:** v3 runs as UID/GID 65532 and no longer changes file owners. The default `podSecurityContext.fsGroup: 65532` lets Kubernetes give that group write access to data written by v2 (as 1000:1000) on the first start. Volumes that ignore `fsGroup` (some hostPath or NFS setups) need `chown -R 65532:65532` first, or set `runAsUser`, `runAsGroup` and `fsGroup` to `1000` to keep the old owner.
3. **First start:** v3 downloads the one-time upgrade tool from GitHub, checks its checksum and upgrades the database. The pod needs outbound HTTPS to GitHub (or mount the tool for offline clusters, see the guide). Until it finishes, `/healthz` returns 503 and the pod stays unready; `/livez` keeps liveness green, so the upgrade is not interrupted.
4. **Environment variables:** `PUID`/`PGID` are removed (this chart no longer sets them). Renamed: `AUTO_CREATE_OIDC_CLIENT_SECRET` → `AUTO_CREATE_CLIENT_SECRET`, `EMAIL_VERIFICATION_ENABLED` → `EMAIL_VERIFICATION`, `EMAIL_ONE_TIME_ACCESS_AS_UNAUTHENTICATED_ENABLED` → `EMAIL_LOGIN_CODES`. Removed: `ACCENT_COLOR` and `EMAIL_ONE_TIME_ACCESS_AS_ADMIN_ENABLED`; `EMAIL_LOGIN_NOTIFICATION_MODE`, `EMAIL_LOGIN_NOTIFICATION_ENABLED` and `EMAIL_API_KEY_EXPIRATION_ENABLED` become user preferences (leave them set for the first start so the choice carries over, then remove them). `DB_CONNECTION_STRING` for SQLite now names a folder (`data`), not a file.
5. **Settings from env:** every app-setting variable that is set now always wins over the UI and locks that field, even without `UI_CONFIG_DISABLED`. Remove any you do not mean to pin. With `UI_CONFIG_DISABLED=true`, set `SMTP_ENABLED=true` explicitly if you send email.
6. **Callbacks and API:** plain `http://` callback URLs to non-loopback hosts are refused unless `ALLOW_INSECURE_CALLBACK_URLS=true`. Admin API paths moved under `/api/admin/`; sign-in endpoints such as `/api/oidc/token` are unchanged.
7. After the first start, check the log for `Upgraded to Pocket ID v3` and for accounts that share an email address apart from letter case.

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of Pocket ID replicas |
| `image.repository` | string | `ghcr.io/pocket-id/pocket-id` | Container image repository |
| `image.tag` | string | `v3.3.0` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `podSecurityContext` | object | `{runAsNonRoot: true, runAsUser: 65532, runAsGroup: 65532, fsGroup: 65532, fsGroupChangePolicy: OnRootMismatch, seccompProfile: {type: RuntimeDefault}}` | Pod security context; Pocket ID v3 runs as 65532 |
| `securityContext` | object | `{allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: {drop: [ALL]}}` | Container security context |
| `env.APP_URL` | string | `http://localhost:1411` | Public URL where users access Pocket ID |
| `env.TRUST_PROXY` | string | `false` | Trust reverse proxy forwarding headers |
| `env.TZ` | string | `Asia/Kolkata` | Container timezone |
| `env.ANALYTICS_DISABLED` | string | `false` | Disable analytics heartbeat |
| `env.VERSION_CHECK_DISABLED` | string | `false` | Disable automatic version checks |
| `envFrom` | list | `[]` | Additional environment sources |
| `secretEnv.create` | bool | `false` | Create a Kubernetes Secret from `secretEnv.values` |
| `secretEnv.name` | string | `""` | Override generated Secret name |
| `secretEnv.values.ENCRYPTION_KEY` | string | `""` | Encryption key for Pocket ID |
| `secretEnv.existingSecret.name` | string | `""` | Existing Secret containing sensitive values |
| `secretEnv.existingSecret.keys` | list | `[]` | Existing Secret key mappings |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.port` | int | `1411` | Kubernetes Web UI/OIDC Service port |
| `service.targetPort` | string | `http` | Service target port |
| `service.extraPorts` | list | `[]` | Additional Service ports |
| `containerPorts` | list | `[{name: http, containerPort: 1411, protocol: TCP}]` | Container ports |
| `persistence.data.enabled` | bool | `true` | Create or mount an app data PVC |
| `persistence.data.existingClaim` | string | `""` | Existing PVC for `/app/data` |
| `persistence.data.size` | string | `5Gi` | App data PVC size |
| `persistence.data.storageClassName` | string | `""` | App data PVC storage class |
| `persistence.cache.enabled` | bool | `true` | Mount a cache volume at `/app/cache` |
| `persistence.cache.existingClaim` | string | `""` | Existing PVC for the cache; empty uses an emptyDir |
| `persistence.cache.sizeLimit` | string | `""` | Optional emptyDir size limit |
| `persistence.tmp.enabled` | bool | `true` | Mount an emptyDir at `/tmp` (the root filesystem is read-only) |
| `persistence.tmp.sizeLimit` | string | `""` | Optional emptyDir size limit |
| `extraVolumes` | list | `[]` | Additional pod volumes |
| `extraVolumeMounts` | list | `[]` | Additional container volume mounts |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `resources` | object | `{}` | Container resource requests and limits |
| `startupProbe` | object | HTTP `GET /livez`, every 5s, 60 failures | Startup probe; `/livez` answers during migrations |
| `livenessProbe` | object | HTTP `GET /livez`, every 30s | Liveness probe |
| `readinessProbe` | object | HTTP `GET /healthz`, every 10s | Readiness probe; `/healthz` answers once requests are served |
| `nodeSelector` | object | `{}` | Pod node selector |
| `tolerations` | list | `[]` | Pod tolerations |
| `affinity` | object | `{}` | Pod affinity |

## Optional process and application configuration

`values.yaml` lists commented process/runtime settings and UI-backed application settings from the exact target source. Keep UI-backed examples commented to preserve settings stored in the database. Use `env` for non-secret settings, `envFrom` for existing Secret/ConfigMap sources, and `secretEnv.existingSecret.keys` for individual Secret key mappings. TLS file paths and projected JWT files use `extraVolumes` and `extraVolumeMounts`. The public Service exposes only the OIDC/web listener; high availability (`HA_ENABLED`, UDP port 1414) needs a shared database and file backend, which this single-replica SQLite chart does not set up. See [CHANGELOG.md](CHANGELOG.md) for compatibility and migration details.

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
