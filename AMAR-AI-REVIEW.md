# Amar AI v6.1 — deep static review

Date: 2026-12-26. APK: `Amar-AI-v6.1_1_6dxq.apk`, 7,409,425 bytes,
SHA-256 `e17e549c707d755ea422bb3186523ed62b07f91cac829278a7e113622ee73b0f`.
Method: static only — zip/AXML/dex parsing and cert extraction inside
`run-sandboxed`; never installed or run. Public GETs only for the update
file and panel root; no POST, no auth probing. Const-strings were traced
per app method, so endpoint/JSON claims below come from the app's own code
paths, not just a string dump. Values that need execution (exact timeouts,
grace length, boolean WebView flags) are marked unknown rather than guessed.

## Verdict up front

- **Not open source.** No source, licence file, or public source repo was
  found. What is public is a compiled APK + `version.json` in a GitHub
  "updates" repo (raw files fetchable without auth) and a JS panel site.
  A downloadable APK is a binary, not open source.
- **It is more than a WebView wrapper.** It is a licence-gated product:
  activation code (`AMAR-XXXX-XXXX-XXXX` format in the UI), device-bound
  sync to the owner's panel, usage telemetry, remote content (notices,
  skills, tools catalog, branding, support number), YouTube channel alerts,
  reminders, and silent-ish self-update. The Facebook post says free; the
  app still gates on a code the UI describes as received "when you bought
  Amar AI" — so "free" presumably means a free code is handed out, and the
  owner can expire/block it server-side.
- **There is no banner/popup-ad system to copy.** `Notice` is a text-only
  dismissible card on Home. `MainActivity$Popup`/`popups` are WebView
  `window.open` popup windows, not marketing popups. ATIKUR's bottom-banner
  idea would be new design, richer than anything in this app.

## Manifest

- Package `com.sabbir.multiai`, versionName `6.1`, versionCode `610`,
  minSdk 29 (Android 10), target/compileSdk 35 (Android 15).
- `allowBackup=false`, `usesCleartextTraffic=false`, `supportsRtl=true`,
  `extractNativeLibs=false`. No native libs, single `classes.dex`
  (6.45 MB, 44,053 strings, 5,247 class defs, 345 app classes incl.
  lambdas/synthetics; 35 top-level app classes).
- Permissions: INTERNET, ACCESS_NETWORK_STATE, RECORD_AUDIO,
  MODIFY_AUDIO_SETTINGS, CAMERA, POST_NOTIFICATIONS,
  REQUEST_INSTALL_PACKAGES, UPDATE_PACKAGES_WITHOUT_USER_ACTION,
  RECEIVE_BOOT_COMPLETED, USE_BIOMETRIC, USE_FINGERPRINT, plus its own
  signature-level `DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`.
  Camera/microphone features declared `required=false`.
- Exported components: `MainActivity` (LAUNCHER + SEND `text/plain` +
  PROCESS_TEXT), `UpdateJob` JobService (protected by BIND_JOB_SERVICE),
  AndroidX ProfileInstallReceiver (protected by DUMP).
  Not exported: `InstallReceiver`, `ReminderReceiver`
  (BOOT_COMPLETED / MY_PACKAGE_REPLACED / TIMEZONE_CHANGED — reschedules
  reminder alarms), AndroidX startup provider.
- Build fingerprints: AGP 8.7.3, Gradle 8.9, Kotlin 2.0.21, Java 17,
  `version-control-info.textproto` carries a git revision hash
  (`7e6ab4b8…`) — built from a git checkout, but that repo is not public
  as far as search shows. R8-processed (synthetic lambda names), yet class
  and source-file names are retained (not heavily obfuscated).

## Signing certificate

APK Signature Scheme v2 only (no v1 JAR signing, no META-INF cert).
Sig block pairs: v2 `0x7109871a`, dependency-info `0x504b4453`,
verity padding `0x42726577`. One signer:

- Subject = Issuer = `CN = Multi AI` (self-signed, generic name)
- Serial `88F77D37B6618681`, RSA 2048, sha384WithRSAEncryption (cert) —
  note: openssl reports the cert signature algorithm; do not confuse with
  the APK v2 digest algorithm.
- Valid 2026-12-25 10:04 UTC → 2059-11-02 — i.e. the key was created the
  day before this review / same day as the Facebook post. Brand-new key,
  no track record; users must trust the sideload source.
- SHA-256 fingerprint:
  `5B:15:B3:AF:1C:92:08:C7:48:D0:DA:CB:B8:EE:BF:6A:17:74:47:08:A9:00:10:A1:7D:80:45:E1:21:6A:53:57`
- SHA-1 fingerprint:
  `23:1B:F3:22:06:BB:7F:EC:24:5D:02:CA:2D:42:EB:84:93:E4:72:AA`

Anyone verifying a future Amar AI APK should pin this fingerprint; a
different cert means a different signer, whatever the filename says.

## App structure (dex)

Top-level classes under `com/sabbir/multiai`, by source file:

- `MainActivity.kt` — `MainActivity` (+ `Client` WebViewClient, `Chrome`
  WebChromeClient, `Popup`, `Run`), shell, gate/lock screens, updater UI,
  split view, ask-all, biometric unlock.
- `Screens.kt` — `Screens`, `Tab` enum (HOME, ACCOUNTS, ASK, PROMPTS,
  MORE); all screens built programmatically (no Compose; AppCompat +
  hand-built views, 4 colour palettes, Plus Jakarta Sans fonts).
- `UiActivity.kt` — base activity, theming (`Palette` enum, `C` colours).
- `Store.kt` — `Store`, `Service`, `Account`, `Prompt` (local data).
- `License.kt` — `License`, `Notice`, `Skill`, `SkillField`, `Step`,
  `Tool` (panel client + remote content models).
- `Channel.kt` — `Channel`, `Brand`, `Video` (YouTube feed/alerts).
- `Updater.kt` — `Updater`, `Updater$Info`, `UpdateJob`, `InstallReceiver`.
- `Usage.kt`, `Reminders.kt` (`Reminder`, `ReminderReceiver`, `Notify`),
  `Library.kt` (`Library`, `Saved`, `Me`), `Files.kt` (downloads),
  `Pics.kt` (site icons/pictures), `BuildConfig` (has `PANEL` and `FEED`
  fields — panel/feed base URLs are build-time config).

No Firebase, Crashlytics, AdMob/ads SDK, Facebook SDK, Sentry, AppsFlyer,
OkHttp, Retrofit, Room, DataStore, WorkManager, Gson/Moshi — all absent
from the type table. Networking is raw `HttpURLConnection`; JSON is
`org.json`; storage is SharedPreferences only (below). That keeps the APK
small and means no third-party tracker SDKs — but the owner's own panel
telemetry (below) replaces them.

## Provider / account model and session isolation

- `Service(id, name, url, color)`; `Account(id, serviceId, name, note,
  color, lastUrl, group, pinned, lastAt)` with a computed `profile`
  property. Groups seeded Work/Personal/Team (Bangla labels migrated to
  English by `Store.toEnglish`).
- `Store.seed()` const-strings seed 7 services: Muse (`muse.ai`),
  Claude, Gemini, DeepSeek, Grok, Perplexity, Copilot. `chatgpt.com` /
  "ChatGPT" strings exist in dex but ChatGPT is **not** in the seed list
  traced — it presumably arrives via the panel tools catalog
  (`Store.adopt(Tool)`) or manual add, matching the Facebook screenshots
  showing ChatGPT accounts alongside Muse 10 / Claude 3 / Gemini 1.
- Isolation: `MainActivity.isolated` checks the AndroidX WebKit
  `MULTI_PROFILE` feature; `newWebView` uses `Account.profile` with
  profile-scoped cookie manager (`getCookieManager(...)`), third-party
  cookies accepted per profile, JS + DOM storage on, multiple windows on.
  `warnOldWebView`: "To keep accounts separate, update Android System
  WebView and Chrome from the Play Store." So per-account isolation
  depends on a recent WebView supporting multi-profile; on old WebView it
  warns rather than silently merging (good), but exact fallback behaviour
  needs a device to confirm.
- Deleted accounts queue their profile in `pendingDelete`;
  `purgeDeletedProfiles()` runs at startup; delete also wipes cookies /
  WebStorage for that profile. Live WebViews are capped (`MAX_LIVE`,
  value not extracted) in a `live` LinkedHashMap — LRU-style keep-alive,
  plus a side-by-side second account (`side`, slotA/slotB).
- Login help: `pasteLink` ("Paste sign-in link"), `LOGIN_PATH` regex
  (`login|logout|signin|…`) and `resumable` URL logic — it avoids
  restoring a half-finished login URL as the account's last page.
- Downloads: `Files` injects a JS bridge over WebMessagePort to save
  `blob:` downloads (chunked base64 `start/data/end`) into MediaStore;
  `MainActivity.download` forwards the account's `Cookie` header and
  User-Agent to the download URL — needed for authenticated downloads,
  but it means session cookies leave the WebView for whatever host the
  download points at. Worth not copying blindly.
- Extras: prompts library, saved texts/folders, "Me" profile fields
  (name/business/sells/place/style) injected into skill prompts, speech
  recognition, file chooser, camera/mic permission prompts per origin,
  biometric app lock with relock timer, share/process-text intake.

## Panel system mechanics (the important part)

Base: `https://amar-ai-panel.pages.dev/api/app/` + action suffix.
Traced actions — all **POST** JSON via `License.call(...)`:

| Endpoint | Called from | Purpose |
|---|---|---|
| `POST /api/app/activate` | `License.activate` | redeem activation code |
| `POST /api/app/sync` | `License.sync` | refresh licence + all remote content |
| `POST /api/app/usage` | `License.reportUsage` | report usage minutes |

Every call body includes: `key` (licence key, empty before activation),
`device` (hash of `Settings.Secure.ANDROID_ID` salted with an app prefix —
a stable per-device identifier, hashed but linkable by the owner),
`model` (phone model string), `version` (`6.1`), and `usage`
(per-day minutes, Asia/Dhaka day boundaries, from `Usage.report()`).
Activate additionally sends `code`. There is no GET config endpoint in the
app; the earlier "notices/popups from /api/app/" reading is corrected:
everything rides the sync response.

Sync response is one JSON object cached whole into SharedPreferences
(file `license`, key `data`, plus `okAt`, `seen`, `hidden`, `key`,
`upgraded`). Fields the app reads:

- Licence: `state` (`active` / `expired` / `blocked` / `too_many` /
  `full` / `none` seen in UI handling), `plan`, `expires`, `owner`
  (boolean), `more`, `support` (WhatsApp number — app normalises a
  leading `01…` to `https://wa.me/88…`), `key`.
- `notices[]`: `{id:int, title, body}` → `Notice(id, title, body)`.
  Rendered as a dismissible Home card (`Screens.noticeCard`); dismiss
  stores the id in a local `hidden` string-set, so it never reappears on
  that device. No image, link, CTA, schedule, priority, or expiry fields
  — text only.
- `skills[]`: `{id, title, summary, category, fields[{id,label,type,
  hint,required,options[]}], template, tools[], steps, chain[{title,
  tools[], template}]}` — remote prompt-workflow definitions.
- `tools[]`: `{id, name, url, category, free, color}` — remote catalog of
  AI sites the user can adopt as services.
- `brand`: `{name, site, channel, links[{title,url}]}` — owner branding;
  `channel` is a YouTube channel id (validated against a `UC…` regex),
  `site` is scheme-checked (`brand$safe` requires `https://`).

Gate logic (`License.verdict`): states surfaced to UI include
`connect` (never synced / offline first run), `required` (no code),
`active`, `expired`, `open`, with a `GRACE` period and a monotonic
`seen` clock (`License.now` persists max-seen time — anti clock-rollback
for expiry). `due()` decides when to re-sync based on `okAt`. Exact grace
and intervals are numeric constants not extracted — unknown.
In-app privacy text (Settings): "Amar AI's owner sees your phone model,
app version and minutes used per day. Your accounts, passwords and chats
are never sent." That matches the traced payload — credit where due, it
discloses the telemetry; the device hash and licence key are not named
in that sentence.

YouTube: `Channel.refresh` GETs
`https://www.youtube.com/feeds/videos.xml?channel_id=<brand.channel>`,
caches videos in prefs, thumbnails from `i.ytimg.com`, unseen-video card
on Home + optional notifications. This is a second remote-content channel
(owner's channel promotion) independent of the panel.

## Updater flow

- `Updater.check` GETs
  `https://raw.githubusercontent.com/sabbirahmadrayhan9694-lgtm/amar-ai-updates/main/version.json`
  → `{code, name, notes[], url, sha256, size}` (`Updater$Info`).
- Live check 2026-12-26: version.json already points to **6.3**
  (code 630, `amar-ai-630.apk`, sha256 `25b1f578…`, 7,414,689 bytes,
  note "Clearer update page") — so 6.1 users are being updated already.
- `download`: to cache dir as `update-<code>.apk.part`, `Accept-Encoding:
  identity`, size + SHA-256 verified (`checksum` failure path), then
  renamed. `install`: PackageInstaller session, `setRequireUserAction`,
  commit with `InstallReceiver` PendingIntent (statuses incl. `ask` →
  launches the system confirm intent). Periodic `UpdateJob`
  (persisted, network-required) checks, downloads, and can install when
  `canRequestPackageInstalls` is granted; `installSoon` schedules a
  one-off job on app stop. UI walks the user to
  MANAGE_UNKNOWN_APP_SOURCES ("Allow Amar AI, then come back").
- Trust note: sha256 in version.json protects against a corrupted/mirrored
  APK, but version.json itself is unsigned — whoever controls that GitHub
  account controls the update feed. Android still requires the new APK to
  be signed with the same key (`CN=Multi AI` above) to install as an
  update, which is the real backstop.

## Storage

SharedPreferences only — no Room/SQLite/DataStore in app code (SQLite
types present are AndroidX internals). Files: `multi_ai` (services,
accounts, prompts, pending deletes, lock/theme/palette/speech/work as one
JSON blob under `data`), `license`, `usage`, `channel`, `library`,
`reminders`, `me`. Plaintext prefs (no EncryptedSharedPreferences seen);
`allowBackup=false` limits extraction. Account metadata (names/notes/
last URLs) sits unencrypted in app-private storage — normal for this
class of app, but the biometric lock is a UI gate, not encryption.

## What is public vs closed

- Public: `version.json` and the release APK in the GitHub updates repo
  (raw URLs fetch without auth, verified); panel root
  `https://amar-ai-panel.pages.dev` returns 200 with a JS app shell (no
  readable text extracted — consistent with a login/dashboard SPA; not
  probed further).
- Closed: app source, panel/dashboard source, licence database, signing
  key. Search found no public source repo for this app (only the Facebook
  post and unrelated "amar" projects). The git revision in the APK proves
  a repo exists somewhere; it is not published as far as can be seen.
- Therefore: **closed-source freeware with a licence gate**, not open
  source. Decompiling it further for code reuse would be copying, not
  "using an open-source project".

## Architecture

```
                 ┌────────────────────────────────────────────┐
                 │ Owner dashboard (amar-ai-panel.pages.dev)  │
                 │ licences · notices · skills · tools ·      │
                 │ brand/support · usage stats   [closed]     │
                 └───────────────▲────────────────────────────┘
              POST /api/app/{activate,sync,usage}
              {key, device-hash, model, version, usage}
                                 │
┌────────────────────────────────┴─────────────────────────────────┐
│ Amar AI app (Kotlin, single activity, hand-built views)          │
│  gate/lock → Home(notice card, videos, update card) · Accounts · │
│  Ask · Prompts · More     SharedPreferences JSON stores          │
└───┬──────────────────┬──────────────────────┬────────────────────┘
    │ per-account      │ YouTube RSS + thumbs │ version.json + APK
    │ WebView profiles ▼                      ▼ (GitHub raw)
    ▼            youtube.com/feeds      amar-ai-updates repo
 chatgpt/claude/gemini/deepseek/grok/perplexity/copilot/muse.ai
 (user logs in directly; sessions stay in WebView profiles)
```

## Adopt / do not adopt for AI Agent Manager

Adopt (ideas/flows, reimplemented in ATIKUR's own Apache-2.0 fork):

1. **One sync payload, cached whole** — notices + catalog + branding +
   support in a single JSON the app caches and renders offline. For
   ATIKUR: a `GET /api/app/config` on his own panel (Cloudflare Pages
   free tier is exactly what Amar uses) returning
   `{notices[], banners[], support, version}`; cache last-good copy.
2. **Dismissible notice card with local hidden-id set** — simple,
   respectful, no server round-trip to dismiss.
3. **Richer banner schema than Amar's** (his original idea): 
   `{id, image, title, ctaText, ctaUrl, startsAt, endsAt, priority}` for
   the bottom rotating strip — Amar proves the delivery channel; the
   banner itself is ATIKUR's addition. Validate CTA URLs to https and
   his own domains/WhatsApp before opening.
4. **Remote tools catalog + adopt-as-service**, remote skills/prompts —
   content updates without an app release.
5. **Honest telemetry disclosure** in Settings, if any telemetry exists;
   better: collect none by default (ATIKUR's app currently has no server
   — keep it that way unless a feature needs it; a read-only config GET
   needs no device id, no usage, no key).
6. **Multi-profile WebView isolation + old-WebView warning**, pending-
   delete profile purge, login-URL resumable check, blob-download bridge.
7. **Update check with sha256 + size in version.json** — as a *notice*
   ("new version available") linking to his own download page.

Do not adopt:

1. **REQUEST_INSTALL_PACKAGES self-update / silent install jobs** —
   Play-policy and trust risk, sideload friction, and a compromised feed
   becomes code execution on customer phones. Notify, don't install.
2. **Licence gate + device binding + usage telemetry** for a free
   customer app — server dependency, support burden ("code not valid"),
   owner-can-block risk, privacy cost. Amar's "free" still needs his
   server alive and his permission per device.
3. **Closed-source session custody** — users log their AI accounts into
   an app they cannot inspect, signed by a day-old generic cert, updated
   from a personal GitHub. ATIKUR's fork being Apache-2.0 with his own
   signing key kept safe is the differentiator; say so in marketing.
4. **Boot receiver / exact-alarm reminders** unless a feature truly
   needs them; each permission is install friction and review risk.
5. **Forwarding session cookies to download hosts** without host checks.
6. **Any code, assets, text, icons, name, or branding** from Amar AI.
   Ideas and flows only. His app stays a clean Apache-2.0 fork with its
   own identity ("AI Agent Manager by DigiSub Hub").

## Risks summary (for ATIKUR / customers)

- Trust: sideloaded, closed source, new self-signed cert, personal-GitHub
  update feed, install-packages permission, licence server can block or
  expire any device, device-hash + model + daily-minutes telemetry.
- Mitigations present: https-only, no backup, no tracker/ads SDKs,
  sha256-verified updates, same-signer update enforcement, per-profile
  session isolation with old-WebView warning, disclosed telemetry,
  passwords/chats not sent per traced payload (panel calls carry only
  key/device/model/version/usage; AI logins go to the providers).
- Unknown without running it: exact grace/sync intervals, WebView flag
  values, panel dashboard auth, server-side data retention. Static
  analysis cannot prove a negative about future updates — the updater
  can replace the app with anything the same key signs.
