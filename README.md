# DigiSub Hub - AI Account Manager

DigiSub Hub is a full-English, DigiSub Hub-branded edition of the open-source
Diehao multi-agent account manager. Manage multiple AI accounts in one app:
isolated sessions per account, multi-account group chat, per-account proxies
and proxy pools, quota tracking, encrypted multi-device sync, and a browser
companion extension.

**Learn. Create. Grow.**

## Downloads

Android APK and Windows setup are published on the
[Releases page](https://github.com/ratikurislam-maker/digisub-hub-account-manager/releases).

## What changed in this edition

- Full English interface (forced English, no Chinese UI option)
- DigiSub Hub branding, name and icon (`com.digisubhub.accountmanager`)
- Original author's community groups, sponsor QR codes and links removed
- In-app updates point to this repository's releases, not the upstream app
- No default connection to the original author's servers: the official
  sync server / relay endpoints are empty unless you configure your own,
  and anonymous usage statistics are off by default

## Build

Built with Tauri 2 (Rust + Vite). Installers are built by GitHub Actions
(`.github/workflows/release.yml`) for Android, Windows, macOS and iOS.

```bash
npm ci
npm run build        # frontend
npm run tauri dev    # desktop app (requires Rust toolchain)
```

## Attribution and license

This project is a fork of
[Diehao (multi-agent-account-manager)](https://github.com/ldjx7/multi-agent-account-manager)
by ldjx7, based on the v0.9.5 release, used under the Apache License 2.0.
See [LICENSE](LICENSE) and [NOTICE](NOTICE). DigiSub Hub branding and the
DigiSub Hub logo belong to DigiSub Hub.
