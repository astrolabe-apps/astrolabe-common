# Change Log - @astroapps/quill-editor

This log was last generated on Mon, 30 Nov 2026 22:55:44 GMT and should not be manually modified.

## 15.0.1
Mon, 30 Nov 2026 22:55:44 GMT

### Patches

- Update rimraf dependency from 5.0.5 to 6.1.4. For consistency with other Astrolabe packages.

## 15.0.0
Thu, 17 Sep 2026 05:09:18 GMT

### Breaking changes

- The peer dependency on `@react-typed-forms/core` moves from `^4.6.0` to `^5.0.0`. v5 folds the `@astroapps/controls` engine in and is ESM-only, and a consuming app must mount `<ControlContextProvider value={getCompatContext()}>` above its tree — v5 has no implicit control context and no no-provider fallback

## 14.0.3
Thu, 30 Jul 2026 23:33:06 GMT

_Version update only_

## 14.0.2
Wed, 29 Jul 2026 23:41:04 GMT

_Version update only_

## 14.0.1
Fri, 08 May 2026 00:59:16 GMT

_Version update only_

## 11.0.1
Tue, 25 Feb 2025 09:07:22 GMT

_Initial release_

