// Shared helpers for the DigiSub Hub banner panel (Cloudflare Pages Functions).
//
// Storage: one KV key "banners" in the BANNERS_KV namespace holding a
// JSON array of banner objects (schema below). If the key does not
// exist yet, the seed banners are returned so deploying the panel
// never blanks the app; the first admin save writes the real list.
// Saving an empty list is honoured (app shows no banner).
//
// Banner schema:
// {
//   id, title_bn, title_en, subtitle_bn, subtitle_en, price_text,
//   image_url, link_url, active, sort_order, starts_at, expires_at
// }

export const KV_KEY = "banners";
export const MAX_BANNERS = 50;

// Seed = the same confirmed-price offers bundled in the app.
// Only prices ATIKUR confirmed; invent no other price or offer.
export const SEED_BANNERS = [
  {
    id: "google-ai-pro",
    title_bn: "Google AI Pro",
    title_en: "Google AI Pro",
    subtitle_bn: "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
    subtitle_en: "Get it from DigiSub Hub — tap to message us",
    price_text: "৳299",
    image_url: "",
    link_url: "https://facebook.com/digisubhub",
    active: true,
    sort_order: 1,
    starts_at: null,
    expires_at: null,
  },
  {
    id: "capcut-pro",
    title_bn: "CapCut Pro",
    title_en: "CapCut Pro",
    subtitle_bn: "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
    subtitle_en: "Get it from DigiSub Hub — tap to message us",
    price_text: "৳499/month",
    image_url: "",
    link_url: "https://facebook.com/digisubhub",
    active: true,
    sort_order: 2,
    starts_at: null,
    expires_at: null,
  },
  {
    id: "chatgpt-plus-shared",
    title_bn: "ChatGPT Plus Shared",
    title_en: "ChatGPT Plus Shared",
    subtitle_bn: "DigiSub Hub থেকে নিন — মেসেজ করতে ট্যাপ করুন",
    subtitle_en: "Get it from DigiSub Hub — tap to message us",
    price_text: "৳299",
    image_url: "",
    link_url: "https://facebook.com/digisubhub",
    active: true,
    sort_order: 3,
    starts_at: null,
    expires_at: null,
  },
];

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      ...extraHeaders,
    },
  });
}

export function optionsResponse() {
  return jsonResponse({ ok: true });
}

function cleanString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanHttpsUrl(value) {
  const raw = cleanString(value, 2048);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

function cleanDate(value) {
  if (value === null || value === undefined || value === "") return null;
  const raw = cleanString(value, 64);
  if (!raw || Number.isNaN(Date.parse(raw))) return undefined;
  return new Date(raw).toISOString();
}

/** Returns { banner } or { error }. */
export function sanitizeBanner(raw, fallbackIndex = 0) {
  if (!raw || typeof raw !== "object") return { error: "Banner must be an object" };
  const titleBn = cleanString(raw.title_bn, 120);
  const titleEn = cleanString(raw.title_en, 120);
  if (!titleBn && !titleEn) return { error: "A Bangla or English title is required" };
  const imageUrl = cleanHttpsUrl(raw.image_url);
  if (imageUrl === null) return { error: "image_url must be an https:// URL or empty" };
  const linkUrl = cleanHttpsUrl(raw.link_url);
  if (linkUrl === null) return { error: "link_url must be an https:// URL or empty" };
  const startsAt = cleanDate(raw.starts_at);
  if (startsAt === undefined) return { error: "starts_at must be a valid date or empty" };
  const expiresAt = cleanDate(raw.expires_at);
  if (expiresAt === undefined) return { error: "expires_at must be a valid date or empty" };
  if (startsAt && expiresAt && Date.parse(expiresAt) <= Date.parse(startsAt)) {
    return { error: "expires_at must be after starts_at" };
  }
  const sortOrder =
    typeof raw.sort_order === "number" && Number.isFinite(raw.sort_order)
      ? raw.sort_order
      : fallbackIndex;
  const id =
    cleanString(raw.id, 80).replace(/[^a-zA-Z0-9_-]/g, "-") ||
    `banner-${crypto.randomUUID().slice(0, 8)}`;
  return {
    banner: {
      id,
      title_bn: titleBn,
      title_en: titleEn,
      subtitle_bn: cleanString(raw.subtitle_bn, 200),
      subtitle_en: cleanString(raw.subtitle_en, 200),
      price_text: cleanString(raw.price_text, 40),
      image_url: imageUrl,
      link_url: linkUrl,
      active: raw.active !== false,
      sort_order: sortOrder,
      starts_at: startsAt,
      expires_at: expiresAt,
    },
  };
}

/** Returns { banners } or { error }. */
export function sanitizeList(raw) {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray(raw.banners)
      ? raw.banners
      : null;
  if (!list) return { error: "Expected a JSON array or { banners: [...] }" };
  if (list.length > MAX_BANNERS) return { error: `Too many banners (max ${MAX_BANNERS})` };
  const banners = [];
  const seenIds = new Set();
  for (let index = 0; index < list.length; index += 1) {
    const { banner, error } = sanitizeBanner(list[index], index);
    if (error) return { error: `Banner ${index + 1}: ${error}` };
    if (seenIds.has(banner.id)) banner.id = `${banner.id}-${index + 1}`;
    seenIds.add(banner.id);
    banners.push(banner);
  }
  return { banners };
}

export async function readBanners(env) {
  if (!env.BANNERS_KV) return { error: "BANNERS_KV binding is not configured" };
  const raw = await env.BANNERS_KV.get(KV_KEY);
  if (raw === null) return { banners: SEED_BANNERS, seeded: true };
  try {
    const { banners, error } = sanitizeList(JSON.parse(raw));
    if (error) return { error: `Stored banners are invalid: ${error}` };
    return { banners, seeded: false };
  } catch {
    return { error: "Stored banners are not valid JSON" };
  }
}

export async function writeBanners(env, banners) {
  await env.BANNERS_KV.put(KV_KEY, JSON.stringify(banners));
}

/** Banners the app should show right now, in display order. */
export function visibleBanners(banners) {
  const now = Date.now();
  return banners
    .filter((banner) => banner.active)
    .filter((banner) => !banner.starts_at || Date.parse(banner.starts_at) <= now)
    .filter((banner) => !banner.expires_at || Date.parse(banner.expires_at) > now)
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return new Uint8Array(digest);
}

/** Constant-time-ish password check (compares SHA-256 digests). */
export async function passwordMatches(candidate, expected) {
  if (!candidate || !expected) return false;
  const [a, b] = await Promise.all([sha256(candidate), sha256(expected)]);
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) diff |= a[index] ^ b[index];
  return diff === 0;
}

/**
 * Admin guard. Returns an error Response, or null when authorized.
 * Password comes from the ADMIN_PASSWORD secret (never hardcoded) and
 * is sent by the admin UI as `Authorization: Bearer <password>`.
 */
export async function requireAdmin(request, env) {
  if (!env.ADMIN_PASSWORD) {
    return jsonResponse({ error: "ADMIN_PASSWORD secret is not configured" }, 500);
  }
  const header = request.headers.get("Authorization") || "";
  const candidate = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!(await passwordMatches(candidate, env.ADMIN_PASSWORD))) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }
  return null;
}

export async function readJsonBody(request) {
  try {
    return { body: await request.json() };
  } catch {
    return { error: "Request body must be valid JSON" };
  }
}
