# Changelog

## 0.4.1

### Application changes

Ghost 6.85.0 → 6.85.2 ([6.85.1](https://github.com/TryGhost/Ghost/releases/tag/v6.85.1), [6.85.2](https://github.com/TryGhost/Ghost/releases/tag/v6.85.2)):

- Member one-time sign-in codes are handled more strictly: after 4 free retries the wait is now 24 hours instead of 1 hour. Adjust it with the `spam__otc_verification__*` settings if needed.
- Member comment input is validated more strictly.
- Dependency updates, including a security update of Hono.

No database or content path changes.

## 0.4.0

### Chart changes

- Add `persistence.content.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.3.12

### Application changes

Ghost 6.84.1 → 6.85.0 ([6.84.2](https://github.com/TryGhost/Ghost/releases/tag/v6.84.2), [6.85.0](https://github.com/TryGhost/Ghost/releases/tag/v6.85.0)):

- Node.js moves to 26.15.1, which fixes a `JSON.parse` vulnerability.
- Portal sign-up and sign-in support Cloudflare challenges.
- Staff sign-in attempts are now also limited per email address: 9 free retries, then a wait of at least 10 minutes. Adjust it with the `spam__user_login_email__*` settings if needed.

No database or content path changes.

## 0.3.11

### Application changes

Ghost [6.84.0 → 6.84.1](https://github.com/TryGhost/Ghost/releases/tag/v6.84.1) ([compare](https://github.com/TryGhost/Ghost/compare/v6.84.0...v6.84.1)): fixes for minor bugs. No configuration, database or content path changes.

## 0.3.10

### Application changes

Ghost 6.81.2 → 6.84.0 ([6.82.0](https://github.com/TryGhost/Ghost/releases/tag/v6.82.0), [6.83.0](https://github.com/TryGhost/Ghost/releases/tag/v6.83.0), [6.84.0](https://github.com/TryGhost/Ghost/releases/tag/v6.84.0)):

- Security: the staff session is rotated when a device is verified; Node.js is updated to the December security releases.
- New: member segments for emailing posts, up to four images in social web notes and replies, a "label added" automation trigger, changeable delivery details for scheduled gifts, editor presence and the editor lease.
- Unknown API routes now always return 404, and API responses no longer vary on `Accept-Version`. Integrations that relied on other status codes for unknown routes should be checked.
- Fixes for milestone emails, bulk unpublish, duplicate members with spaces around their email, Stripe donations, tag search ordering and subscriptions after a 3D Secure plan change.

The database requirements, content path, port and environment variables are unchanged. Ghost runs its database migrations on start; back up the database before upgrading.

## 0.3.9

### Chart changes

The README installation examples now reference chart 0.3.9. Application versions and workload configuration are unchanged.

## 0.3.8

### Application changes

Ghost 6.77.0-alpine → 6.81.2-alpine ([full comparison](https://github.com/TryGhost/Ghost/compare/v6.77.0...v6.81.2)).

- [6.78.0](https://github.com/TryGhost/Ghost/releases/tag/v6.78.0): shipping address and phone collection in Stripe Checkout; fixes for gift redemption, card links, feature image captions and Analytics date presets.
- [6.79.0](https://github.com/TryGhost/Ghost/releases/tag/v6.79.0): web/email visibility settings on media and content cards; fixes for sign-in emails after paid checkout, password reset not clearing the staff sign-in block, and invite-only site upgrades and gifts.
- [6.80.0](https://github.com/TryGhost/Ghost/releases/tag/v6.80.0): comment analytics, social web Replies tab, site domain as Bluesky handle, negated filter groups; fixes for Stripe Checkout settings and custom fields missing from site exports, paid signups, partial Stripe refunds and animated PNG uploads.
- [6.81.0](https://github.com/TryGhost/Ghost/releases/tag/v6.81.0): Node.js 26 added to the supported engines (`^22.23.5 || ^24.22.3 || ^26.13.1`; the image stays on Node 22), new Admin colours, Source theme 1.7.7; fixes for bulk unscheduling, recursive theme layouts and members keeping paid access after a gift ended.
- [6.81.1](https://github.com/TryGhost/Ghost/releases/tag/v6.81.1) and [6.81.2](https://github.com/TryGhost/Ghost/releases/tag/v6.81.2): a scheduled post with an invalid date no longer stops Ghost from booting; fixes for `{{#get}}`/`{{recommendations}}` filters built with `concat` and repeated API filters.

Database migrations run automatically on first start ([migrations](https://github.com/TryGhost/Ghost/tree/v6.81.2/ghost/core/server/data/migrations/versions)):

- 6.78 adds `label_id` to automation trigger rules.
- 6.79 adds the new authentication tables and copies every staff password hash into `user_accounts`, which becomes the password store; adds a `segments` table and moves saved member views into it; adds app installation manifest columns and clears the app installation tables; adds a comments index.
- 6.80 adds member subscription browse indexes, a `members_products` expiry index, segment slugs, OAuth provider tables, automation step priority and a `pending_checkouts` table.
- 6.81 adds a `(member_id, email_id, opened_at)` index on `email_recipients`, a `posts_segments` table, and moves members whose gift has ended to free.

Index builds use online `ALGORITHM=INPLACE` DDL and can take a while on sites with large member or email histories. They are standard MySQL 8 DDL; 6.81.0 also fixes the 6.80 upgrade on Percona XtraDB Cluster ([#33689](https://github.com/TryGhost/Ghost/pull/33689)). The bundled/external `mysql:8` image is unchanged. Because 6.79 moves staff passwords to a new store, a downgrade is not possible after migrations: take a database and content backup first and restore both to roll back.

Runtime config ([defaults.json](https://github.com/TryGhost/Ghost/blob/v6.81.2/ghost/core/shared/config/defaults.json)) adds `updateCheck.enabled` (default `true`), `bulkEmail.resumeMaxAgeMs` (24 hours) and the `presence_block`/`presence_leave_block` spam limiters. Nothing is removed or renamed.

The official image ([6.81.2](https://github.com/docker-library/ghost/commit/a18515b4)) moved to `node:22-alpine3.24` ([Alpine 3.24](https://github.com/docker-library/ghost/commit/56ccd31c)) and Ghost CLI 1.35.0 ([6.80.0](https://github.com/docker-library/ghost/commit/731f82cd)). Entrypoint, port 2368, UID 1000 and `/var/lib/ghost/content` are unchanged. amd64 and arm64 are published.

### Chart changes

Synchronize app image metadata, schema default, README, catalog and the upstream defaults link. Add commented `updateCheck__enabled` and `bulkEmail__resumeMaxAgeMs` examples and list the new spam limiters in `values.yaml`. Recreate rollout and content PVC are unchanged; no new chart options.

## 0.3.7

### Application changes

The optional ActivityPub proxy upgrades Caddy 2.11.8-alpine → 2.11.9-alpine ([release](https://github.com/caddyserver/caddy/releases/tag/v2.11.9), [full comparison](https://github.com/caddyserver/caddy/compare/v2.11.8...v2.11.9)). It fixes the 2.11.8 PHP directory-index regression, placeholder path-matcher case handling and several FastCGI security issues (GHSA-q34h-28rj-5hjm, GHSA-9cr8-wmhh-39pm), rejects conflicting Caddyfile `client_auth`, and updates go-jose (GHSA-mgcc-cww5-fp2q). The breaking changes affect FastCGI and mTLS policy merging only; this chart's generated reverse-proxy Caddyfile uses neither, so no configuration change is needed.

The [official image](https://github.com/caddyserver/caddy-docker/commit/d322e668) only changes the Caddy version and binary checksums; Alpine base, file capability, `/data` and `/config` are unchanged.

### Chart changes

Update proxy image metadata, schema default, README and catalog. The proxy keeps port 8080, all capabilities dropped, UID/GID 1000 and a read-only root filesystem. Rollback: set `activityPub.image` back to `caddy:2.11.8-alpine`; the proxy is stateless.

## 0.3.6

### Application changes

Ghost 6.75.0-alpine → 6.77.0-alpine.

- [6.76.0](https://github.com/TryGhost/Ghost/releases/tag/v6.76.0): custom member fields, large Google Discover images, inline-code typing shortcut, fixes for deadlocks when saving tiers and under concurrent post edits, offer context lost during sign-in, and Admin UI fixes. Minimum Node.js raised to the October security releases.
- [6.77.0](https://github.com/TryGhost/Ghost/releases/tag/v6.77.0): file support in welcome/automation emails, member creation source in activity feeds, fixes for "Unknown setting" after theme upload and for importing Ghost(Pro) self-serve export zips. Minimum Node.js raised to `^22.23.5 || ^24.22.3`.

Database migrations run automatically on first start ([full comparison](https://github.com/TryGhost/Ghost/compare/v6.75.0...v6.77.0)): 6.76 de-duplicates `products_benefits` and adds a unique `(product_id, benefit_id)` index, and adds a `rate_limits` table; 6.77 adds tier-requirement tables, drops unused Stripe checkout config columns/tables and replaces the `email_recipients` member index with a `(member_id, opened_at, email_id)` index. The index rebuild can take a while on sites with large email histories. These are standard MySQL 8 DDL; Ghost's supported database remains MySQL 8 and the bundled/external `mysql:8` image is unchanged. Ghost does not support downgrading after migrations: take a database and content backup first and restore it to roll back.

Runtime config: [defaults.json](https://github.com/TryGhost/Ghost/blob/v6.77.0/ghost/core/shared/config/defaults.json) adds `member_email_update`, `user_verification_challenge` and `send_verification_code_user` spam limiters and an internal `auth.engine` (`legacy`), and removes the `support_request_block` limiter. Config is now parsed through a [zod schema](https://github.com/TryGhost/Ghost/tree/v6.77.0/ghost/core/shared/config/schema); in production an invalid value only logs and the raw value is used. `database__connection__port` given as a quoted string is still accepted. An all-digit `database__connection__password` from a plain env var is read as a number — use `database__connection__password_FILE` for such passwords.

The [official image](https://github.com/docker-library/ghost/commit/a235302a) only changes `GHOST_VERSION`: `node:22-alpine3.23`, Ghost CLI 1.34.1, entrypoint, port 2368, UID 1000 and `/var/lib/ghost/content` are unchanged. amd64 and arm64 are published.

### Chart changes

Synchronize app image metadata, schema default, README and catalog. Update the spam-limiter comment in `values.yaml` (remove `support_request_block`, list the new limiters). Recreate rollout and content PVC are unchanged; no new chart options.

## 0.3.5

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.3.4

### Application changes

Ghost 6.74.0-alpine → 6.75.0-alpine adds the paid-subscription-changed automation trigger and video thumbnail selection from frames, and fixes upcoming YouTube livestream embeds in emails. The full source comparison also includes app-frame navigation/log-redaction hardening, SVG/PNG/WebP app-icon validation (JPEG/GIF no longer accepted), Portal/Admin automation refinements and GA lifecycle automation triggers. Private Labs flags and editor features are managed by the application, not enabled through chart defaults.

The complete runtime config, database schema and migration directories are identical between these two tags; no database migration or new environment default is introduced by this release. The official Alpine image changes only the Ghost version; Node 22.23.4, Ghost CLI 1.34.1, entrypoint, port 2368 and content path remain unchanged. Keep mysql:8; this app update supplies no evidence for a datastore version bump. Normal database/content backups remain recommended; custom apps/themes still need their own compatibility review.

Sources: [release notes](https://github.com/TryGhost/Ghost/releases/tag/v6.75.0), [all application changes](https://github.com/TryGhost/Ghost/compare/v6.74.0...v6.75.0), [runtime defaults](https://github.com/TryGhost/Ghost/blob/v6.75.0/ghost/core/shared/config/defaults.json), [production defaults](https://github.com/TryGhost/Ghost/blob/v6.75.0/ghost/core/shared/config/env/config.production.json).

### Chart changes

Synchronize app image metadata/schema/docs and catalog. Add commented examples for previously supported shutdown, HTTP compression/preload, Admin/device/webhook protections, image resizing/srcsets, theme archive expansion limits, file-log rotation, bulk email sizing, analytics/email branding, listing limits, exact trusted app origins and tips/donations options. Document the supported mounted-secret _FILE mechanism and its conflict with simultaneously supplied inline/chart-owned credentials. All remain opt-in overrides through existing env/Secret/volume hooks; persisted app configuration and optional integrations are not activated. Trusted app origins bypass ownership checks and must be selected carefully; development-only aliases and settings overridden by Ghost's mandatory overrides are not advertised as production options. This chart includes the independently reviewed Caddy 2.11.8 proxy changes from 0.3.3; merge PR #136 before PR #139.

Validation: Helm lint/default and optional routing/Secret renders and repository regression tests. Runtime Caddy proxy checks are recorded in 0.3.3. Ghost admin/editor, email delivery, theme/custom-app behavior and production data were not exercised.

## 0.3.3

### Application changes

The optional ActivityPub proxy upgrades Caddy 2.11.7-alpine → 2.11.8-alpine. This maintenance/security release fixes reverse-proxy informational-response header filtering (GHSA-8qx7-j2v2-x6q5), HTTP/2 upload timeouts, escaped URI handling and connection leaks. It rejects invalid/dots-only Host values. Stricter TLS/Caddyfile validation and PHP/file-server fixes do not require changes to this chart's generated reverse-proxy configuration. New log/TLS matcher directives are Caddyfile features, not Ghost environment settings; no new runtime environment defaults are required.

Sources: [release and full change list](https://github.com/caddyserver/caddy/releases/tag/v2.11.8), [official image change](https://github.com/caddyserver/caddy-docker/commit/8338ec8d). The official image moves Alpine 3.23 → 3.24 and changes the binary file capability from effective+permitted to permitted-only. Ghost 6.74.0-alpine and MySQL 8 remain unchanged.

### Chart changes

Update proxy image metadata/schema/docs and remove the proxy's added NET_BIND_SERVICE capability: port 8080 now runs with all capabilities dropped, UID/GID 1000, no privilege escalation and a read-only root filesystem. Retain original Host+port forwarding, trailing-slash normalization, disabled admin/automatic TLS and writable ephemeral /data and /config. ActivityPub remains opt-in. Older Caddy image overrides may require their former capability setup; use the previous chart when reverting the proxy image.

Validation: disposable Kubernetes test with the exact published image and chart security context passed Caddy validation/startup, Host+port, encoded percent paths, query strings, slash normalization and POST-body forwarding, and invalid Host rejection. Synthetic HTTP upstream only; hosted Social Web/TLS federation was not exercised. Existing Ghost content/database persistence is unaffected.

## 0.3.2

### Application changes

6.71.0-alpine → 6.74.0-alpine introduces automatic checkout, automation, metafield, app-install and job-outbox migrations. Back up the MySQL database and content together; an image downgrade alone does not undo migrations. New runtime options include upgrade adapter, listing limits and spam blocks. Keep the documented MySQL 8 series and existing content/port configuration.

Source: [upstream changes](https://github.com/TryGhost/Ghost/compare/v6.71.0...v6.74.0).

### Chart changes

Align the image, chart metadata, values schema and catalog. Existing deployment options, persistence and datastore images are unchanged.

## 0.3.1

### Application changes

Caddy 2.10.2-alpine → 2.11.7-alpine hardens timeouts and header handling and fixes HTTP/2/SSE regressions. Caddy 2.11 automatically rewrites Host for HTTPS upstreams; explicitly pass the original public Host and port for the ActivityPub proxy. Ghost and MySQL are unchanged.

Source: [upstream changes](https://github.com/caddyserver/caddy/releases/tag/v2.11.1).

### Chart changes

Preserve the ActivityPub proxy's documented public Host and request-path behavior when upgrading Caddy.

## 0.2.5

### Application changes

None. Application, database and init-image versions are unchanged.

### Chart changes

Use stable identity labels in StatefulSet claim templates instead of chart/app-version labels. Add the documented persistence.claimTemplateLabels maps (under each affected component's persistence settings) for deterministic preservation of existing immutable template labels. Existing installations must pin their current labels before the first upgrade; simply removing historical labels is also an immutable change. No StatefulSet/PVC replacement or database migration is performed. Regression tests compare complete claim templates across simulated chart/app version upgrades and verify legacy-label overrides.

## 0.2.4 — 6.71.0-alpine

Upgrade from 6.39.0-alpine. Reviewed every published release from6.40.0 through6.71.0 (including patch releases and6.66.0's failed npm publication), the [source comparison](https://github.com/TryGhost/Ghost/compare/v6.39.0...v6.71.0), and exact old/new defaults.json and overrides.json. The official image retains port2368 and /var/lib/ghost/content.

Application changes include gift subscriptions, threaded/pinned comments, Admin toolbar, IndexNow, llms.txt/Markdown responses, configurable Admin session lifetime, automations/email sequences, React Admin migration, export improvements and security/dependency fixes. These are upstream application/theme features; they do not require new Services or enabling chart-side feature flags.

Configuration changes are accessible through the existing generic env, extraEnv, secretEnv, extraVolumes and extraVolumeMounts hooks. New deployment-relevant keys include admin__sessionMaxAgeMs, klipy__apiKey/contentFilter (Tenor is removed), adapters__jobs, adapters__redirects, adapters__route-settings, storage__imports, externalRequest settings, remoteFlags, disableMigrationBackups and custom adapter paths. The target defaults also change asset content hashing and client-error logging, add signup/checkout spam controls, import/member limits, llms cache policy, request-integrity verification, query-parameter filtering and machine-payment adapter settings. These upstream defaults are deliberately inherited rather than hard-coded into user values. Removed lazyRouting and emailAnalytics.openedJobLagWarningMinutes overrides should be removed from installation values.

Custom adapter packages must satisfy the new boot-time validation contract. Docker _FILE secret support is available in6.58; existing Kubernetes secretKeyRef injection remains supported. For mounted secret files use extraEnv and extraVolumes. Keep secrets such as Klipy/payment keys out of plain env. Machine payment integrations require their own upstream setup and are not provisioned by this chart.

Ghost6 production uses MySQL8; the existing mysql:8 image family is retained. The [6.59 release](https://github.com/TryGhost/Ghost/releases/tag/v6.59.0) fixes migrations on MySQL older than8.0.28. Back up the database and content together before automatic startup migrations; do not rely on Helm rollback for database downgrade. Node24 support added in6.63 is handled inside the published image. Social Web proxy settings remain opt-in.

Validation: Helm lint, default and session/Klipy-Secret/Ingress/HTTPRoute rendering plus catalog regeneration/check/tests. No production database migrations, theme compatibility or external integration calls were executed.
