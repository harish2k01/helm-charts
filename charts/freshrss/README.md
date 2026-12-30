# FreshRSS Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [FreshRSS](https://freshrss.org), a self-hosted RSS and Atom feed reader with APIs for mobile apps, using the official `freshrss/freshrss` container image.

> [!NOTE]
> This is an unofficial Helm chart maintained by [Harish](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install freshrss harish2k01/freshrss
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install freshrss oci://ghcr.io/harish2k01/helm-charts/freshrss --version 0.2.0
```

## First Start

Open the Web UI and follow the setup page. Choose SQLite unless you already run an external PostgreSQL or MySQL server. The first account becomes the administrator, so finish the setup before exposing FreshRSS to others.

## Mobile Apps

FreshRSS offers a Google Reader compatible API and the Fever API. Turn on **Allow API access** under Settings → Authentication, set an API password on your profile page, and use `https://rss.example.com/api/greader.php` as the server address in the app.

## Persistence

One claim holds two folders: `data` (settings, users and SQLite databases) and `extensions`. Back up both. Keep the claim on block storage, because SQLite can corrupt on NFS and SMB shares.

Run a single replica: the feed refresh runs inside the pod, and the volume is mounted by one pod at a time.

## Single Sign-On

Create an OIDC client with the callback URL `https://rss.example.com/i/oidc/`. The FreshRSS username must match the `OIDC_REMOTE_USER_CLAIM` value.

```yaml
env:
  OIDC_ENABLED: "1"
  OIDC_PROVIDER_METADATA_URL: https://id.example.com/.well-known/openid-configuration
  OIDC_CLIENT_ID: freshrss
  OIDC_SCOPES: openid profile email
  OIDC_X_FORWARDED_HEADERS: X-Forwarded-Host X-Forwarded-Port X-Forwarded-Proto

secretEnv:
  existingSecret:
    name: freshrss-oidc
    keys:
      - envName: OIDC_CLIENT_SECRET
        secretKey: client-secret
      - envName: OIDC_CLIENT_CRYPTO_KEY
        secretKey: crypto-key
```

## Web UI Access

Expose FreshRSS with Gateway API:

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - rss.example.com
```

Or with Ingress:

```yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: rss.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: freshrss-tls
      hosts:
        - rss.example.com
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of pods (0 or 1) |
| `image.repository` | string | `freshrss/freshrss` | Container image repository |
| `image.tag` | string | `1.31.1` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `imagePullSecrets` | list | `[]` | Image pull secrets |
| `nameOverride` | string | `""` | Override the chart name in resource names |
| `fullnameOverride` | string | `""` | Override the full resource name |
| `podAnnotations` | object | `{}` | Extra pod annotations |
| `podLabels` | object | `{}` | Extra pod labels |
| `podSecurityContext` | object | `{seccompProfile: {type: RuntimeDefault}}` | Pod security context |
| `securityContext` | object | `{allowPrivilegeEscalation: false}` | Container security context |
| `env.TZ` | string | `UTC` | Server timezone |
| `env.CRON_MIN` | string | `13,43` | Minutes of each hour when feeds refresh |
| `envFrom` | list | `[]` | Additional environment sources |
| `secretEnv.create` | bool | `false` | Create a Secret from `secretEnv.values` |
| `secretEnv.name` | string | `""` | Name of the chart-managed Secret |
| `secretEnv.values.OIDC_CLIENT_SECRET` | string | `""` | OIDC client secret |
| `secretEnv.values.OIDC_CLIENT_CRYPTO_KEY` | string | `""` | Random key that protects the OIDC session |
| `secretEnv.existingSecret.name` | string | `""` | Existing Secret with sensitive values |
| `secretEnv.existingSecret.keys` | list | `[]` | Secret key mappings (`envName`, `secretKey`, `optional`) |
| `command` | list | `[]` | Override the image entrypoint |
| `args` | list | `[]` | Container arguments |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.annotations` | object | `{}` | Service annotations |
| `service.port` | int | `80` | Service port |
| `service.targetPort` | string | `http` | Service target port |
| `service.extraPorts` | list | `[]` | Additional Service ports |
| `containerPorts` | list | `[{name: http, containerPort: 80, protocol: TCP}]` | Container ports |
| `persistence.data.enabled` | bool | `true` | Create or mount the application data claim |
| `persistence.data.existingClaim` | string | `""` | Existing claim for application data |
| `persistence.data.accessModes` | list | `[ReadWriteOnce]` | Claim access modes |
| `persistence.data.size` | string | `1Gi` | Claim size |
| `persistence.data.storageClassName` | string | `""` | Claim storage class |
| `persistence.data.annotations` | object | `{}` | Claim annotations |
| `persistence.data.labels` | object | `{}` | Extra labels for the generated claim |
| `extraVolumes` | list | `[]` | Additional pod volumes |
| `extraVolumeMounts` | list | `[]` | Additional container volume mounts |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `resources` | object | `{}` | Container resource requests and limits |
| `startupProbe` | object | HTTP `GET /api/`, every 5s, 60 failures | Startup probe |
| `livenessProbe` | object | HTTP `GET /api/`, every 30s | Liveness probe |
| `readinessProbe` | object | HTTP `GET /api/`, every 10s | Readiness probe |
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
