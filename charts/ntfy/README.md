# ntfy Helm Chart

Browse the [Helm chart catalog](https://charts.harish2k01.in/) to explore available charts and installation commands.

This chart deploys [ntfy](https://ntfy.sh), a server that sends push notifications to phones and desktops over simple HTTP requests, using the official `binwiederhier/ntfy` container image.

> [!NOTE]
> This is an unofficial Helm chart maintained by [Harish](https://github.com/harish2k01). It is not affiliated with or endorsed by the upstream project. For chart issues, questions, or improvements, please open an issue in the [harish2k01/helm-charts](https://github.com/harish2k01/helm-charts) repository.

## Install

```bash
helm repo add harish2k01 https://charts.harish2k01.in
helm repo update
helm install ntfy harish2k01/ntfy
```

## Install From OCI

This chart is also published as an OCI chart in GHCR. Use the same values and namespace flags with the OCI reference:

```bash
helm install ntfy oci://ghcr.io/harish2k01/helm-charts/ntfy --version 0.2.0
```

## Users And Access

Topics are private by default (`NTFY_AUTH_DEFAULT_ACCESS: deny-all`), so create at least one user. The simplest way is the CLI, which stores users on the data volume:

```bash
kubectl exec -it deploy/ntfy -- ntfy user add --role=admin alice
kubectl exec -it deploy/ntfy -- ntfy token add alice
```

To manage users from a Secret instead, store the upstream list format and map it to the matching variable. Passwords are bcrypt hashes from `ntfy user hash`:

```yaml
secretEnv:
  existingSecret:
    name: ntfy-auth
    keys:
      - envName: NTFY_AUTH_USERS     # alice:$2a$10$...:admin
        secretKey: users
      - envName: NTFY_AUTH_TOKENS    # alice:tk_...:alertmanager
        secretKey: tokens
        optional: true
```

ntfy deletes a user that was once in this list and is later removed from it.

## Publishing

```bash
curl -H "Authorization: Bearer tk_..." -d "Backup finished" https://ntfy.example.com/homelab
```

Alertmanager and Grafana webhooks can use the built-in templates by adding `?template=alertmanager` or `?template=grafana` to the topic URL.

## iOS Notifications

iOS only delivers instant notifications through Apple's push service. Set both values below. ntfy.sh receives a poll request without the message text, and the phone then fetches the message from your server, so the phone must be able to reach `NTFY_BASE_URL`.

```yaml
env:
  NTFY_BASE_URL: https://ntfy.example.com
  NTFY_UPSTREAM_BASE_URL: https://ntfy.sh
  NTFY_BEHIND_PROXY: "true"
```

## Persistence

The claim at `/var/lib/ntfy` holds the user database, the message cache and attachments. Keep it on block storage and run a single replica: the SQLite databases cannot be shared between pods.

## Web UI Access

Expose ntfy with Gateway API:

```yaml
httpRoutes:
  main:
    enabled: true
    parentRefs:
      - name: gateway
        namespace: gateway-system
        sectionName: https
    hostnames:
      - ntfy.example.com
```

Or with Ingress:

```yaml
ingress:
  enabled: true
  className: nginx
  hosts:
    - host: ntfy.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: ntfy-tls
      hosts:
        - ntfy.example.com
```

## Values

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `replicaCount` | int | `1` | Number of pods (0 or 1) |
| `image.repository` | string | `binwiederhier/ntfy` | Container image repository |
| `image.tag` | string | `v2.39.0` | Container image tag |
| `image.pullPolicy` | string | `IfNotPresent` | Container pull policy |
| `imagePullSecrets` | list | `[]` | Image pull secrets |
| `nameOverride` | string | `""` | Override the chart name in resource names |
| `fullnameOverride` | string | `""` | Override the full resource name |
| `podAnnotations` | object | `{}` | Extra pod annotations |
| `podLabels` | object | `{}` | Extra pod labels |
| `podSecurityContext` | object | `{runAsNonRoot: true, runAsUser: 1000, runAsGroup: 1000, fsGroup: 1000, fsGroupChangePolicy: OnRootMismatch, seccompProfile: {type: RuntimeDefault}}` | Pod security context |
| `securityContext` | object | `{allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, capabilities: {drop: [ALL]}}` | Container security context |
| `env.TZ` | string | `UTC` | Container timezone |
| `env.NTFY_BASE_URL` | string | `""` | Public URL; needed for iOS push, attachments, e-mail and web push |
| `env.NTFY_LISTEN_HTTP` | string | `:8080` | Listen address; match `containerPorts` |
| `env.NTFY_CACHE_FILE` | string | `/var/lib/ntfy/cache.db` | Message cache database |
| `env.NTFY_AUTH_FILE` | string | `/var/lib/ntfy/user.db` | User and access database |
| `env.NTFY_AUTH_DEFAULT_ACCESS` | string | `deny-all` | Access for anonymous and unlisted users |
| `env.NTFY_ENABLE_LOGIN` | string | `true` | Allow login in the web app |
| `envFrom` | list | `[]` | Additional environment sources |
| `secretEnv.create` | bool | `false` | Create a Secret from `secretEnv.values` |
| `secretEnv.name` | string | `""` | Name of the chart-managed Secret |
| `secretEnv.values.NTFY_AUTH_USERS` | string | `""` | Users as name:bcrypt-hash:role, comma separated |
| `secretEnv.values.NTFY_AUTH_ACCESS` | string | `""` | Access rules as user:topic:permission, comma separated |
| `secretEnv.values.NTFY_AUTH_TOKENS` | string | `""` | Access tokens as user:token:label, comma separated |
| `secretEnv.values.NTFY_WEB_PUSH_PRIVATE_KEY` | string | `""` | Web push private key |
| `secretEnv.values.NTFY_SMTP_SENDER_PASS` | string | `""` | SMTP password |
| `secretEnv.existingSecret.name` | string | `""` | Existing Secret with sensitive values |
| `secretEnv.existingSecret.keys` | list | `[]` | Secret key mappings (`envName`, `secretKey`, `optional`) |
| `command` | list | `[]` | Override the image entrypoint |
| `args` | list | `["serve"]` | Container arguments |
| `service.type` | string | `ClusterIP` | Kubernetes Service type |
| `service.annotations` | object | `{}` | Service annotations |
| `service.port` | int | `80` | Service port |
| `service.targetPort` | string | `http` | Service target port |
| `service.extraPorts` | list | `[]` | Additional Service ports |
| `containerPorts` | list | `[{name: http, containerPort: 8080, protocol: TCP}]` | Container ports |
| `persistence.data.enabled` | bool | `true` | Create or mount the application data claim |
| `persistence.data.mountPath` | string | `/var/lib/ntfy` | Data mount path |
| `persistence.data.existingClaim` | string | `""` | Existing claim for application data |
| `persistence.data.accessModes` | list | `[ReadWriteOnce]` | Claim access modes |
| `persistence.data.size` | string | `1Gi` | Claim size |
| `persistence.data.storageClassName` | string | `""` | Claim storage class |
| `persistence.data.annotations` | object | `{}` | Claim annotations |
| `persistence.data.labels` | object | `{}` | Extra labels for the generated claim |
| `persistence.tmp.enabled` | bool | `true` | Mount an emptyDir at `/tmp` |
| `persistence.tmp.sizeLimit` | string | `""` | Optional emptyDir size limit |
| `extraVolumes` | list | `[]` | Additional pod volumes |
| `extraVolumeMounts` | list | `[]` | Additional container volume mounts |
| `ingress.enabled` | bool | `false` | Create a Kubernetes Ingress |
| `httpRoutes.main.enabled` | bool | `false` | Create a Gateway API HTTPRoute |
| `resources` | object | `{}` | Container resource requests and limits |
| `startupProbe` | object | HTTP `GET /v1/health`, every 5s, 30 failures | Startup probe |
| `livenessProbe` | object | HTTP `GET /v1/health`, every 30s | Liveness probe |
| `readinessProbe` | object | HTTP `GET /v1/health`, every 10s | Readiness probe |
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
