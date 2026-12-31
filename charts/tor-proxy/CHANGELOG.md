# Changelog

## 0.2.0 — Tor 0.4.9.18

### Application changes

- Switch the image from `peterdavehello/tor-socks-proxy:latest` (Tor 0.4.9.6) to `dockurr/tor:0.4.9.18`. The Tor releases in between include many security fixes; see the [Tor changelog](https://gitlab.torproject.org/tpo/core/tor/-/raw/main/ChangeLog).

### Chart changes

- Pin the image tag to a Tor version instead of `latest`.
- Add `sharedExit`, so client pods can leave from the same exit IP, and `extraArgs` for other Tor options.
- Run Tor as UID 1000 with a read-only root filesystem, no capabilities and no service account token.

### Upgrading

- The Service name and port are unchanged. Nothing is stored, so rolling back needs no other steps.
- Port 8853 (DNS), open inside the old image, is no longer served. Add it with `extraArgs`, `extraContainerPorts` and `service.extraPorts` if you used it.
- If you set `image.tag: latest`, remove it to follow the chart's pinned version. If you keep another image, check that it runs as UID 1000 or override the security contexts.

## 0.1.3

### Chart changes

Add a link to the web chart catalog near the top of the README. Application versions and workload configuration are unchanged.
