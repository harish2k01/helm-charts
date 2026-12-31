# Changelog

## 0.6.0

### Chart changes

- Add `persistence.config.labels` and `persistence.music.labels` for extra labels on the generated PersistentVolumeClaims, for example to select them for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.5.0

### Application changes

Navidrome [v0.66.0](https://github.com/navidrome/navidrome/releases/tag/v0.66.0) fixes nine security vulnerabilities, two of them rated High (memory exhaustion without a login through the Subsonic login limiter and through compressed responses). Upgrade promptly.

**Back up the complete `/data` volume before upgrading.** The first start converts every date in the database to a new format, which can take some time on a large library. Older versions cannot read the converted database, so rollback to 0.65.x requires restoring that backup.

Behaviour changes:

- Behind a reverse proxy, `X-Forwarded-For` now wins over `X-Real-IP` and `True-Client-IP`. If your proxy sets only one of these headers, set `env.ND_CLIENTIPHEADER` to that header (it only takes effect with `env.ND_EXTAUTH_TRUSTEDSOURCES`).
- Remote artwork and plugins can no longer reach addresses that are not routable on the internet, including `100.64.0.0/10` (used by Tailscale).
- `ND_ENABLEDOWNLOADS: "false"` now also blocks downloads through the Jellyfin API.
- Smart playlists sorted by title, album, artist or date added may change order.
- Run a full scan after the upgrade to correct artist sizes, codec names and tags that are not valid UTF-8.
- Deezer may close its public API as soon as January 2027. It is first in the default `Agents` and is the only built-in source of artist images.

New optional settings, all via `env`: `ND_HIDEPASSWORDLOGIN`, `ND_AUTOCREATEUSERS`, `ND_CLIENTIPHEADER`, `ND_ENABLEREPORTREALPATHS`.

### Chart changes

Add the new options to the commented configuration reference. Workload templates, ports, probes and persistence paths are unchanged.

## 0.4.0

### Application changes

Navidrome [v0.65.0](https://github.com/navidrome/navidrome/releases/tag/v0.65.0) fixes ten security vulnerabilities (reverse-proxy auth CSRF, stored XSS via artwork, SQL injection via user IDs, memory exhaustion via playlist import and Jellyfin WebSocket, and others). Upgrade promptly.

**Back up the complete `/data` volume before upgrading.** Six new database migrations run on first start (player API keys, per-library Persistent ID columns, API grants, folder lyrics files, recently-added scan time). Rollback to 0.64.x requires restoring the matching database backup.

Behaviour changes:

- `lastfm` is removed from the default `Agents` (now `deezer,listenbrainz`). Last.fm scrobbling is unaffected. Set `env.ND_AGENTS` to re-add it if your key still has metadata access.
- "Recently Added" now uses scan time by default (`ND_RECENTLYADDEDBY`: `scan`, `birth` or `modtime`). `ND_RECENTLYADDEDBYMODTIME` is deprecated; `true` maps to `modtime`.
- The default album Persistent ID drops `releasedate` for new libraries only; existing libraries keep their album IDs.
- Movement number/count tags need a full scan; `setRating` rejects values outside 0-5.
- Images are also published as `navidrome/navidrome`; the chart keeps `deluan/navidrome`, which receives the same tags.

New optional settings, all via `env`: `ND_RECENTLYADDEDBY`, `ND_UIAPPENDREMIXERS`, `ND_SCANNER_RESPECTNOMEDIA`, `ND_LASTFM_MINSCROBBLEDURATION`, `ND_PLUGINS_MAXTASKDURATION`.

### Chart changes

Update the commented configuration reference for the new and changed options. Workload templates, ports, probes and persistence paths are unchanged.

## 0.3.1

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.

## 0.2.0 - 2026-10-21

### Application changes

**Back up the complete `/data` volume before upgrading.** 0.64 re-encodes all internal IDs and migrates every table; cached/offline clients may need a full resync. Rollback requires restoring the matching database backup. The startup probe permits 15 minutes for migration; increase it for large libraries or slow storage. 0.64.2 fixes scanner lock contention and 32-bit invalid-number migrations; 0.64.0/0.64.1 also contain authentication/SSRF/ownership/security fixes.

The chart corrects the scan setting to `ND_SCANNER_SCHEDULE` (default `1h`) and leaves sharing application-owned. Upstream 0.63 changes the unset `EnableSharing` default from false to true. To retain disabled sharing, explicitly set `env.ND_ENABLESHARING: "false"`; an existing config-file choice is otherwise preserved. Remove old `ND_SCANSCHEDULE` overrides and use the new key. Existing user choices in config files should be reviewed because explicit environment values override the config.

All new options are available through `env` (string values); no chart template additions are required for app settings:

| Release | Environment settings | Behavior |
| --- | --- | --- |
| 0.62 | `ND_ENFORCENONROOTUSER`, `ND_TRANSCODING_MAXCONCURRENT`, `ND_TRANSCODING_MAXCONCURRENTPERUSER`, `ND_MATCHER_PREFERSTARRED`, `ND_UIPLAYBACKREPORTINTERVAL` | Optional non-root enforcement, transcode limits, matching and UI reporting. Preserve upstream defaults unless needed. |
| 0.62 | `ND_TRANSCODING_ENABLECANCELLATION`, `ND_MATCHER_FUZZYTHRESHOLD` | Replacements for deprecated `ND_ENABLETRANSCODINGCANCELLATION` and `ND_SIMILARSONGSMATCHTHRESHOLD`. |
| 0.63 | `ND_SCANNER_ARTISTSPLITEXCEPTIONS`, `ND_SCANNER_IGNOREDOTFOLDERS`, `ND_LYRICSPRIORITY` | Artist split exceptions, dot-folder scanning, and added sidecar lyric formats. |
| 0.64 | `ND_JELLYFIN_ENABLED`, `ND_JELLYFIN_SERVERNAME`, `ND_JELLYFIN_EXPOSEDPUBLICUSERS`, `ND_JELLYFIN_MAXCONCURRENTSTREAMS` | Experimental Jellyfin Music API stays disabled. Public user advertisement is empty by default. |
| 0.64 | `ND_ENABLENATURALSORTING`, `ND_MAXIMAGESIZE`, `ND_ENABLESCHEDULEDDBANALYZE` | Natural ordering, image safety limit and query-planner maintenance. |
| 0.64.1 | `ND_JELLYFIN_AUTODISCOVERY`, `ND_JELLYFIN_QUICKCONNECT` | UDP discovery defaults off; Quick Connect defaults on only for the optional Jellyfin API. Discovery additionally needs deliberate UDP 7359 exposure using existing `service.extraPorts`/`extraContainerPorts` and suitable LAN routing. |

Plugin authors must replace Extism built-in HTTP with host HTTP services; private/loopback HTTP/WebSocket targets need explicit manifest IP/CIDR permissions. Negative durations now fail startup; unknown options warn. Existing `/data`, `/music`, read-only library mounts and HTTP port 4533 remain unchanged. New API and lyric capabilities are client/application features; they do not require another container.

Reviewed upstream release sequence: [v0.62.0](https://github.com/navidrome/navidrome/releases/tag/v0.62.0), [v0.63.0](https://github.com/navidrome/navidrome/releases/tag/v0.63.0), [v0.63.1](https://github.com/navidrome/navidrome/releases/tag/v0.63.1), [v0.63.2](https://github.com/navidrome/navidrome/releases/tag/v0.63.2), [v0.64.0](https://github.com/navidrome/navidrome/releases/tag/v0.64.0), [v0.64.1](https://github.com/navidrome/navidrome/releases/tag/v0.64.1), [v0.64.2](https://github.com/navidrome/navidrome/releases/tag/v0.64.2).

Configuration/source review: [full comparison](https://github.com/navidrome/navidrome/compare/v0.61.2...v0.64.2). Helm lint, default rendering, opt-in configuration rendering and catalog consistency are checked locally; this does not verify a live upgraded workload.

### Chart changes

- Pin image/app metadata and image annotation consistently to 0.64.2; refresh schema defaults, chart install examples, repository table and generated catalog.
- Add a complete runtime configuration reference and commented opt-in values, including existing and newly introduced settings; preserve application-owned configuration.
- Support existing Secrets/ConfigMaps through optional envFrom without creating credentials.
- Add a configurable startup probe allowing up to 15 minutes for migrations before liveness restarts begin.
- Correct the scanner environment key; sharing remains unset so persisted settings are not overridden.

Validation: Helm lint, default rendering, optional configuration/Secret rendering, schema checks and generated-catalog tests. No production workload was modified or live database migration performed.
