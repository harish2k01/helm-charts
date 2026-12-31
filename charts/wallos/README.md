# Wallos Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [Wallos](https://wallosapp.com), a personal tracker for subscriptions and recurring payments, using the official `bellamy/wallos` container image.

> [!NOTE]
> This is an unofficial Helm chart maintained by [Harish](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install wallos harish2k01/wallos
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install wallos oci://ghcr.io/harish2k01/helm-charts/wallos --version 0.2.0
```

## First Start

Open the Web UI and register. The first account becomes the administrator, so do this before exposing Wallos to others. Registration for more users is controlled on the Admin page.

## Persistence

One claim holds two folders: the SQLite database (`db`) and uploaded logos (`logos`). Back up both. Keep the claim on block storage, because SQLite can corrupt on NFS and SMB shares.

```yaml
persistence:
  data:
    size: 1Gi
    existingClaim: ""
```

Run a single replica. The chart uses the `Recreate` strategy, so an upgrade stops the old pod before the new one opens the database.

## Single Sign-On

Create an OIDC client with the callback URL `https://wallos.example.com/index.php`, then:

```yaml
env:
  OIDC_ENABLED: "true"
  OIDC_PROVIDER_NAME: Pocket ID
  OIDC_CLIENT_ID: wallos
  OIDC_ISSUER: https://id.example.com
  OIDC_REDIRECT_URL: https://wallos.example.com/index.php

secretEnv:
  existingSecret:
    name: wallos-oidc
    keys:
      - envName: OIDC_CLIENT_SECRET
        secretKey: client-secret
```

Wallos blocks webhook, SMTP and OIDC hosts that resolve to private addresses. Add them to `env.SSRF_ALLOWLIST`, or to the allowlist on the Admin page.

## Web UI Access

Expose Wallos with Gateway API:

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - wallos.example.com
```

Or with Ingress:

```yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: wallos.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: wallos-tls
      hosts:
        - wallos.example.com
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of pods (0 or 1) |
| `image.repository` | string | `bellamy/wallos` | Container image repository |
| `image.tag` | string | `6.2.1` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `imagePullSecrets` | list | `[]` | Image pull secrets |
| `nameOverride` | string | `""` | Override the chart name in resource names |
| `fullnameOverride` | string | `""` | Override the full resource name |
| `podAnnotations` | object | `{}` | Extra pod annotations |
| `podLabels` | object | `{}` | Extra pod labels |
| `podSecurityContext` | object | `{seccompProfile: {type: RuntimeDefault}}` | Pod security context |
| `securityContext` | object | `{allowPrivilegeEscalation: false}` | Container security context |
| `env.TZ` | string | `UTC` | Timezone used for reminders and scheduled jobs |
| `envFrom` | list | `[]` | Additional environment sources |
| `secretEnv.create` | bool | `false` | Create a Secret from `secretEnv.values` |
| `secretEnv.name` | string | `""` | Name of the chart-managed Secret |
| `secretEnv.values.OIDC_CLIENT_SECRET` | string | `""` | OIDC client secret |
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
| `startupProbe` | object | HTTP `GET /health.php`, every 5s, 60 failures | Startup probe |
| `livenessProbe` | object | HTTP `GET /health.php`, every 30s | Liveness probe |
| `readinessProbe` | object | HTTP `GET /health.php`, every 10s | Readiness probe |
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
