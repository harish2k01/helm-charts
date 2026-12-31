# Changelog

## 0.2.2

### Documentation

- The 0.2.1 entry now lists the user database change that comes with ntfy v2.41.0. Templates, values and the ntfy version are unchanged.

## 0.2.1

### Application changes

ntfy v2.39.0 → v2.41.0 ([v2.40.0](https://github.com/binwiederhier/ntfy/releases/tag/v2.40.0), [v2.41.0](https://github.com/binwiederhier/ntfy/releases/tag/v2.41.0)):

- Security: a crafted regular expression in a message template can no longer exhaust the server's memory ([GHSA-gmvg-72jh-7qq2](https://github.com/binwiederhier/ntfy/security/advisories/GHSA-gmvg-72jh-7qq2)), and password reset links stop working once the password or recovery address has changed ([GHSA-m9m8-2vc6-xgv4](https://github.com/binwiederhier/ntfy/security/advisories/GHSA-m9m8-2vc6-xgv4)).
- The web app can search notifications, asks for a login when a protected topic is opened by its URL, and shows the server version to admins.
- Web push works for long messages and in Firefox for Android.
- New optional settings `NTFY_TERMS_LAST_UPDATED` and `NTFY_TERMS_ACCEPT_DEADLINE` ask existing users to accept the terms of service. They are unset by default.
- On first start, ntfy adds two counter columns to the `device` table in its user database. This is automatic, and v2.39.0 still runs on the updated database if you roll back; it logs a warning about the newer schema version.

Ports, paths and existing settings are unchanged.

## 0.2.0

### Chart changes

- Add `persistence.data.labels` for extra labels on the generated PersistentVolumeClaim, for example to select it for a storage or backup policy. The default is empty, so existing claims are unchanged.

## 0.1.0

First release, with [ntfy v2.39.0](https://github.com/binwiederhier/ntfy/releases).
