# DigiSub Hub — Banner Panel

Dashboard to control the promo banners at the bottom of the
**AI Agent Manager** app (Android + Windows). Built on Cloudflare
Pages (static admin page + Pages Functions) with one KV namespace.
Free tier is enough.

```
panel/
  public/index.html                     Admin page (login, edit banners)
  functions/api/app/banners.js          GET  /api/app/banners    (public, app reads this)
  functions/api/admin/login.js          POST /api/admin/login    (password check)
  functions/api/admin/banners.js        GET/POST/PUT /api/admin/banners
  functions/api/admin/banners/[id].js   PUT/DELETE one banner
  functions/_lib/banners.js             Shared logic, seed banners, auth
```

The app fetches `GET /api/app/banners` on launch, caches the last good
list, and falls back to bundled banners only until the panel is live.
An empty saved list means "show no banner" — your control wins.

---

## Deploy — step by step (ATIKUR, ~10 minutes, one time)

### 1. Create a Cloudflare account
Go to <https://dash.cloudflare.com/sign-up>, sign up with your email,
verify the email, and log in. No card needed for the free plan.

### 2. Create the KV namespace (banner storage)
1. In the left menu: **Storage & databases → KV**.
2. Click **Create a namespace**.
3. Name it `digisub-hub-banners` and create it.

### 3. Create the Pages project from this repo
1. Left menu: **Workers & Pages → Create → Pages → Connect to Git**.
2. Connect GitHub and pick the repo
   `ratikurislam-maker/digisub-hub-account-manager`.
3. Production branch: `digisub-english`.
4. Build settings:
   - **Root directory:** `panel`
   - **Build command:** *(leave empty)*
   - **Build output directory:** `public`
5. Click **Save and Deploy** and wait for the first deploy to finish.
   You get a URL like `https://digisub-hub-panel.pages.dev`
   (the exact name depends on what you name the project —
   name it `digisub-hub-panel` if you can).

> Note: do not use "Upload assets" / direct upload of only the
> `public/` folder — the `functions/` API would be missing.
> Git integration (above) deploys both together.

### 4. Bind the KV namespace
1. Open your Pages project → **Settings → Bindings → Add → KV namespace**.
2. Variable name: `BANNERS_KV`  ← exact name, capital letters.
3. KV namespace: `digisub-hub-banners`.
4. Save for **Production** (and Preview too, if asked).

### 5. Set the admin password secret
1. Same project → **Settings → Variables and Secrets → Add**.
2. Type: **Secret**. Name: `ADMIN_PASSWORD` ← exact name.
3. Value: a strong password only you know. **Never** put it in the
   repo, in chat, or in any file — only here in Cloudflare.
4. Save for **Production** (and Preview too, if asked).

### 6. Redeploy so the binding + secret take effect
Project → **Deployments** → latest deployment → **⋯ → Retry deployment**
(or push any small commit). Wait until it shows Success.

### 7. Check it works
1. Open `https://<your-project>.pages.dev/api/app/banners` —
   you should see JSON with the 3 starter banners.
2. Open `https://<your-project>.pages.dev/` — login with your
   `ADMIN_PASSWORD`. The 3 starter banners are already there.
   Edit anything and press **Save all**.

### 8. Tell Muse the panel URL
Send Muse your exact panel URL, e.g.
`https://digisub-hub-panel.pages.dev`.
Muse will set the one-line `BANNER_CONFIG_URL` in `src/banner.ts`
to `https://<your-project>.pages.dev/api/app/banners`, rebuild the
app, and give you a new APK + Windows installer. From then on,
banner changes you save in the panel appear in the app on next
launch — no app update needed.

---

## Using the panel

- **Add / edit / delete** banners, **↑ ↓** to reorder (top = first
  shown), **Show in app** on/off switch per banner.
- **Title / subtitle** in Bangla and English — the app shows the
  language the user picked.
- **Price badge** is optional free text, e.g. `৳499/month`.
- **Link when tapped** must start with `https://`
  (e.g. `https://facebook.com/digisubhub`).
- **Image URL** is optional; use a direct `https://` image link
  (upload the image anywhere public first). Square images look best.
- **Starts at / Expires at** are optional; outside that window the
  banner hides itself automatically.
- Press **Save all** after changes. Deleting every banner and saving
  hides the banner strip completely.
- Users can close the strip in the app; it comes back the next day.

## Seed banners (already built in)

Until you save for the first time, the panel serves these starter
banners (same as the app's bundled fallback — confirmed prices only):

```json
{
  "banners": [
    {
      "id": "google-ai-pro",
      "title_bn": "Google AI Pro",
      "title_en": "Google AI Pro",
      "subtitle_bn": "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
      "subtitle_en": "Get it from DigiSub Hub — tap to message us",
      "price_text": "৳299",
      "image_url": "",
      "link_url": "https://facebook.com/digisubhub",
      "active": true,
      "sort_order": 1,
      "starts_at": null,
      "expires_at": null
    },
    {
      "id": "capcut-pro",
      "title_bn": "CapCut Pro",
      "title_en": "CapCut Pro",
      "subtitle_bn": "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
      "subtitle_en": "Get it from DigiSub Hub — tap to message us",
      "price_text": "৳499/month",
      "image_url": "",
      "link_url": "https://facebook.com/digisubhub",
      "active": true,
      "sort_order": 2,
      "starts_at": null,
      "expires_at": null
    },
    {
      "id": "chatgpt-plus-shared",
      "title_bn": "ChatGPT Plus Shared",
      "title_en": "ChatGPT Plus Shared",
      "subtitle_bn": "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
      "subtitle_en": "Get it from DigiSub Hub — tap to message us",
      "price_text": "৳299",
      "image_url": "",
      "link_url": "https://facebook.com/digisubhub",
      "active": true,
      "sort_order": 3,
      "starts_at": null,
      "expires_at": null
    }
  ]
}
```

## Security notes

- The password lives only in the Cloudflare `ADMIN_PASSWORD` secret.
  Admin API calls send it as `Authorization: Bearer <password>` over
  HTTPS; the server compares SHA-256 digests (constant-time-ish).
- The admin page keeps the password in `sessionStorage` (this tab
  only, gone when the tab closes) — still, don't log in on shared
  computers, and change the secret in Cloudflare if it ever leaks.
- Public endpoint is read-only and returns only active, in-window
  banners. There is nothing secret in it.

## Optional: deploy with Wrangler CLI instead

```bash
cd panel
cp wrangler.toml.example wrangler.toml   # fill in your KV namespace id
npx wrangler kv namespace create digisub-hub-banners
npx wrangler pages secret put ADMIN_PASSWORD --project-name digisub-hub-panel
npx wrangler pages deploy
```

(`wrangler.toml` with a real namespace id is not a secret, but keep
the password out of files — use the `secret put` command above.)
