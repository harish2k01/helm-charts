# FileBrowser Quantum Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [FileBrowser Quantum](https://filebrowserquantum.com), a web file manager with search, previews and share links for folders you already have, using the official `gtstef/filebrowser` container image.

> [!NOTE]
> This is an unofficial Helm chart maintained by [Harish](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install filebrowser-quantum harish2k01/filebrowser-quantum
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install filebrowser-quantum oci://ghcr.io/harish2k01/helm-charts/filebrowser-quantum --version 0.2.0
```

## Administrator Password

Always set the administrator password before first use; the upstream default is `admin`. FileBrowser Quantum applies this value at every start, so change it in the Secret and not in the UI:

```yaml
secretEnv:
  existingSecret:
    name: filebrowser-admin
    keys:
      - envName: FILEBROWSER_ADMIN_PASSWORD
        secretKey: password
```

## Files

Mount an existing claim at `/srv`. Start read-only and allow changes once you need them:

```yaml
persistence:
  files:
    enabled: true
    existingClaim: nas-files
    readOnly: true
```

Set `readOnly: true` on the matching source as well, so the UI hides actions that would fail:

```yaml
config:
  server:
    sources:
      - path: /srv
        name: Files
        config:
          defaultEnabled: true
          readOnly: true
```

Use `extraVolumes` and `extraVolumeMounts` for more shares, and list each mount path under `config.server.sources`. The pod runs as UID/GID 1000, which must be able to read the files.

## Persistence

`persistence.data` holds the SQLite database with users, shares and settings: back it up. Keep it on block storage, because SQLite can corrupt on NFS and SMB shares. `persistence.cache` holds thumbnails, uploads in progress and the search index. It is an emptyDir by default and is rebuilt after a restart; use a claim for large libraries. Run a single replica.

## Single Sign-On

Create an OIDC client with the callback URL `https://files.example.com/api/auth/oidc/callback`, then:

```yaml
config:
  auth:
    methods:
      oidc:
        enabled: true
        issuerUrl: https://id.example.com
        scopes: openid email profile groups
        adminGroup: filebrowser_admin

secretEnv:
  existingSecret:
    name: filebrowser-oidc
    keys:
      - envName: FILEBROWSER_OIDC_CLIENT_ID
        secretKey: client-id
      - envName: FILEBROWSER_OIDC_CLIENT_SECRET
        secretKey: client-secret
```

## Web UI Access

Expose FileBrowser Quantum with Gateway API:

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - files.example.com
```

Or with Ingress:

```yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: files.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: filebrowser-quantum-tls
      hosts:
        - files.example.com
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of pods (0 or 1) |
| `image.repository` | string | `gtstef/filebrowser` | Container image repository |
| `image.tag` | string | `2.1.1-stable` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `imagePullSecrets` | list | `[]` | Image pull secrets |
| `nameOverride` | string | `""` | Override the chart name in resource names |
| `fullnameOverride` | string | `""` | Override the full resource name |
| `podAnnotations` | object | `{}` | Extra pod annotations |
| `podLabels` | object | `{}` | Extra pod labels |
| `podSecurityContext` | object | `{runAsNonRoot: true, runAsUser: 1000, runAsGroup: 1000, fsGroup: 1000, fsGroupChangePolicy: OnRootMismatch, seccompProfile: {type: RuntimeDefault}}` | Pod security context |
| `securityContext` | object | `{allowPrivilegeEscalation: false, capabilities: {drop: [ALL]}}` | Container security context |
| `env.TZ` | string | `UTC` | Container timezone |
| `config` | object | See `values.yaml` | FileBrowser Quantum `config.yaml`, stored in a ConfigMap |
| `config.http.port` | int | `8080` | Listen port; match `containerPorts` |
| `config.server.sources` | list | `/srv` as `Files` | Folders shown in the UI |
| `config.server.cacheDir` | string | `/cache` | Thumbnail, upload and index folder |
| `config.auth.methods.password.adminUsername` | string | `admin` | Administrator username |
| `envFrom` | list | `[]` | Additional environment sources |
| `secretEnv.create` | bool | `false` | Create a Secret from `secretEnv.values` |
| `secretEnv.name` | string | `""` | Name of the chart-managed Secret |
| `secretEnv.values.FILEBROWSER_ADMIN_PASSWORD` | string | `""` | Administrator password, applied again at every start |
| `secretEnv.values.FILEBROWSER_JWT_TOKEN_SECRET` | string | `""` | Key that signs login sessions |
| `secretEnv.values.FILEBROWSER_TOTP_SECRET` | string | `""` | Key that protects two-factor secrets |
| `secretEnv.values.FILEBROWSER_OIDC_CLIENT_ID` | string | `""` | OIDC client ID |
| `secretEnv.values.FILEBROWSER_OIDC_CLIENT_SECRET` | string | `""` | OIDC client secret |
| `secretEnv.existingSecret.name` | string | `""` | Existing Secret with sensitive values |
| `secretEnv.existingSecret.keys` | list | `[]` | Secret key mappings (`envName`, `secretKey`, `optional`) |
| `command` | list | `[]` | Override the image entrypoint |
| `args` | list | `[]` | Container arguments |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.annotations` | object | `{}` | Service annotations |
| `service.port` | int | `80` | Service port |
| `service.targetPort` | string | `http` | Service target port |
| `service.extraPorts` | list | `[]` | Additional Service ports |
| `containerPorts` | list | `[{name: http, containerPort: 8080, protocol: TCP}]` | Container ports |
| `persistence.data.enabled` | bool | `true` | Create or mount the application data claim |
| `persistence.data.mountPath` | string | `/home/filebrowser/data` | Data mount path |
| `persistence.data.existingClaim` | string | `""` | Existing claim for application data |
| `persistence.data.accessModes` | list | `[ReadWriteOnce]` | Claim access modes |
| `persistence.data.size` | string | `1Gi` | Claim size |
| `persistence.data.storageClassName` | string | `""` | Claim storage class |
| `persistence.data.annotations` | object | `{}` | Claim annotations |
| `persistence.data.labels` | object | `{}` | Extra labels for the generated claim |
| `persistence.files.enabled` | bool | `false` | Mount a claim with the files to browse |
| `persistence.files.mountPath` | string | `/srv` | Files mount path |
| `persistence.files.existingClaim` | string | `""` | Claim with the files; required when enabled |
| `persistence.files.subPath` | string | `""` | Folder of the claim to mount |
| `persistence.files.readOnly` | bool | `true` | Mount the files read-only |
| `persistence.cache.enabled` | bool | `true` | Mount a cache volume at `/cache` |
| `persistence.cache.existingClaim` | string | `""` | Existing claim for the cache; empty uses an emptyDir |
| `persistence.cache.sizeLimit` | string | `""` | Optional emptyDir size limit |
| `persistence.tmp.enabled` | bool | `true` | Mount an emptyDir at `/tmp` |
| `persistence.tmp.sizeLimit` | string | `""` | Optional emptyDir size limit |
| `extraVolumes` | list | `[]` | Additional pod volumes |
| `extraVolumeMounts` | list | `[]` | Additional container volume mounts |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `resources` | object | `{}` | Container resource requests and limits |
| `startupProbe` | object | HTTP `GET /health`, every 5s, 60 failures | Startup probe |
| `livenessProbe` | object | HTTP `GET /health`, every 30s | Liveness probe |
| `readinessProbe` | object | HTTP `GET /health`, every 10s | Readiness probe |
| `nodeSelector` | object | `{}` | Pod node selector |
| `tolerations` | list | `[]` | Pod tolerations |
| `affinity` | object | `{}` | Pod affinity |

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
Gateway API CRDs and a compatible controller
are required; the referenced Gateway must allow attachment from this namespace.
