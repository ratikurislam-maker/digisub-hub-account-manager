# AI Agent Manager by DigiSub Hub

**AI Agent Manager** (launcher / window name) — *AI Agent Manager by DigiSub Hub*
in-app. Manage your Muse accounts in one place / আপনার সব Muse অ্যাকাউন্ট এক জায়গায়.

A simple, Bangla + English edition of the open-source Diehao multi-agent
account manager, made for DigiSub Hub customers: add many Muse accounts,
switch with one tap, group chat, and copy accounts between phone and
computer with same-Wi-Fi QR sync or an encrypted backup file — no server
or extra account needed.

Follow DigiSub Hub: https://facebook.com/digisubhub

**Learn. Create. Grow.**

## Downloads

Android APK and Windows setup are published on the
[Releases page](https://github.com/ratikurislam-maker/digisub-hub-account-manager/releases).

## What changed in this edition

- Simple customer UI: Chats, My Accounts, Add Muse Account, Groups, Sync,
  Help, Settings. Advanced customization (Built-in Brain, MCP, Computer Use,
  proxy pools, browser extension, notebook, IM channels, custom sites,
  API/CLI members) lives in a separate Advanced section.
- No server features in the customer UI: no cloud sign-in/register, no
  server address, no relay, no remote control, no WebDAV. Sync is same-Wi-Fi
  QR or encrypted backup file only.
- Bangla / English language toggle with a first-launch picker
  (বাংলা / English); the bilingual Help guide follows the selected language.
- DigiSub Hub branding and DH icon (`com.digisubhub.accountmanager`)
- Original author's community groups, sponsor QR codes and links removed
- In-app updates point to this repository's releases, not the upstream app
- No default connection to the original author's servers, and anonymous
  usage statistics are off by default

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
