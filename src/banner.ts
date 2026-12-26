// DigiSub Hub promo banners (v1.2.0).
//
// A slim, rotating offer strip shown above the mobile bottom navigation
// (and as a bottom bar on desktop). Content is controlled remotely by
// ATIKUR from the dashboard panel in `panel/` (Cloudflare Pages + KV).
//
// >>> ONE-LINE CHANGE AFTER THE PANEL IS DEPLOYED <<<
// Set BANNER_CONFIG_URL to the panel's public banners endpoint, e.g.
// "https://<your-panel>.pages.dev/api/app/banners", then rebuild.
// Until then the placeholder below simply fails to load and the app
// shows the bundled fallback banners (or the last cached remote list).
export const BANNER_CONFIG_URL =
  "https://digisub-hub-panel.pages.dev/api/app/banners";

import { escapeHtml, getLanguage, t } from "./i18n";

export interface PromoBanner {
  id: string;
  title_bn: string;
  title_en: string;
  subtitle_bn: string;
  subtitle_en: string;
  price_text: string;
  image_url: string;
  link_url: string;
  active: boolean;
  sort_order: number;
  starts_at: string | null;
  expires_at: string | null;
}

const CACHE_KEY = "maam_promo_banners_cache_v1";
const DISMISSED_KEY = "maam_promo_banner_dismissed_date";
const ROTATE_MS = 5000;
const FETCH_TIMEOUT_MS = 8000;
const MAX_BANNERS = 10;

// Bundled fallback: shown only until the remote config loads for the
// first time (and when offline with no cache). ONLY prices ATIKUR has
// confirmed are used here — invent no other price or offer.
const FALLBACK_BANNERS: PromoBanner[] = [
  {
    id: "fallback-google-ai-pro",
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
    id: "fallback-capcut-pro",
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
    id: "fallback-chatgpt-plus-shared",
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

let banners: PromoBanner[] = [];
let currentIndex = 0;
let openExternal: ((url: string) => void) | null = null;
let rotateTimer: number | null = null;
let initialized = false;
let dismissedThisSession = false;

function cleanString(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function cleanHttpsUrl(value: unknown): string {
  const raw = cleanString(value, 2048);
  if (!raw) return "";
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" ? parsed.toString() : "";
  } catch {
    return "";
  }
}

function cleanDate(value: unknown): string | null {
  const raw = cleanString(value, 64);
  if (!raw) return null;
  return Number.isNaN(Date.parse(raw)) ? null : raw;
}

function sanitizeBanner(raw: unknown, fallbackIndex: number): PromoBanner | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const titleBn = cleanString(item.title_bn, 120);
  const titleEn = cleanString(item.title_en, 120);
  if (!titleBn && !titleEn) return null;
  const sortOrder =
    typeof item.sort_order === "number" && Number.isFinite(item.sort_order)
      ? item.sort_order
      : fallbackIndex;
  return {
    id: cleanString(item.id, 80) || `banner-${fallbackIndex}`,
    title_bn: titleBn,
    title_en: titleEn,
    subtitle_bn: cleanString(item.subtitle_bn, 200),
    subtitle_en: cleanString(item.subtitle_en, 200),
    price_text: cleanString(item.price_text, 40),
    image_url: cleanHttpsUrl(item.image_url),
    link_url: cleanHttpsUrl(item.link_url),
    active: item.active !== false,
    sort_order: sortOrder,
    starts_at: cleanDate(item.starts_at),
    expires_at: cleanDate(item.expires_at),
  };
}

function sanitizeList(raw: unknown): PromoBanner[] | null {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { banners?: unknown }).banners)
      ? ((raw as { banners: unknown[] }).banners)
      : null;
  if (!list) return null;
  return list
    .map((item, index) => sanitizeBanner(item, index))
    .filter((item): item is PromoBanner => item !== null)
    .slice(0, MAX_BANNERS);
}

/** Active + inside the start/expiry window, in display order. */
function visibleBanners(list: PromoBanner[]): PromoBanner[] {
  const now = Date.now();
  return list
    .filter((banner) => banner.active)
    .filter((banner) => !banner.starts_at || Date.parse(banner.starts_at) <= now)
    .filter((banner) => !banner.expires_at || Date.parse(banner.expires_at) > now)
    .sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
}

function readCache(): PromoBanner[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { banners?: unknown };
    // A cached empty list is a real answer ("show nothing") — keep it.
    return sanitizeList(parsed.banners ?? parsed);
  } catch {
    return null;
  }
}

function writeCache(list: PromoBanner[]): void {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ fetched_at: new Date().toISOString(), banners: list })
    );
  } catch {
    // Cache is best-effort only.
  }
}

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function isDismissedToday(): boolean {
  if (dismissedThisSession) return true;
  try {
    return localStorage.getItem(DISMISSED_KEY) === todayKey();
  } catch {
    return false;
  }
}

function bannerTitle(banner: PromoBanner): string {
  return getLanguage() === "bn"
    ? banner.title_bn || banner.title_en
    : banner.title_en || banner.title_bn;
}

function bannerSubtitle(banner: PromoBanner): string {
  return getLanguage() === "bn"
    ? banner.subtitle_bn || banner.subtitle_en
    : banner.subtitle_en || banner.subtitle_bn;
}

function renderBannerInnerHtml(): string {
  if (isDismissedToday() || banners.length === 0) return "";
  if (currentIndex >= banners.length) currentIndex = 0;
  const banner = banners[currentIndex];
  const title = bannerTitle(banner);
  const subtitle = bannerSubtitle(banner);
  const dots =
    banners.length > 1
      ? `<span class="promo-banner-dots">${banners
          .map(
            (_, index) =>
              `<button class="promo-banner-dot ${index === currentIndex ? "active" : ""}" data-promo-dot="${index}" type="button" aria-label="${escapeHtml(t("Show offer {0}", index + 1))}"></button>`
          )
          .join("")}</span>`
      : "";
  return `
    <div class="promo-banner" role="region" aria-label="${escapeHtml(t("Offers from DigiSub Hub"))}">
      <button class="promo-banner-main" data-promo-open="1" type="button" ${banner.link_url ? "" : "disabled"} aria-label="${escapeHtml(t("View offer: {0}", title))}">
        ${banner.image_url ? `<img class="promo-banner-img" src="${escapeHtml(banner.image_url)}" alt="" loading="lazy" />` : ""}
        <span class="promo-banner-text">
          <span class="promo-banner-title">${escapeHtml(title)}</span>
          ${subtitle ? `<span class="promo-banner-subtitle">${escapeHtml(subtitle)}</span>` : ""}
        </span>
        ${banner.price_text ? `<span class="promo-banner-price">${escapeHtml(banner.price_text)}</span>` : ""}
      </button>
      ${dots}
      <button class="promo-banner-close" data-promo-close="1" type="button" aria-label="${escapeHtml(t("Close offer"))}" title="${escapeHtml(t("Close offer"))}">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>
      </button>
    </div>
  `;
}

/**
 * Slot rendered by main.ts in the layout flow (above the mobile bottom
 * nav / below the desktop workspace). Empty slot takes no space, so
 * content is never covered and the layout adjusts on its own.
 */
export function renderPromoBannerHtml(variant: "mobile" | "desktop"): string {
  return `<div class="promo-banner-slot promo-banner-slot--${variant}" data-promo-slot="${variant}">${renderBannerInnerHtml()}</div>`;
}

function refreshBannerDom(): void {
  document.querySelectorAll<HTMLElement>("[data-promo-slot]").forEach((slot) => {
    slot.innerHTML = renderBannerInnerHtml();
  });
}

function restartRotation(): void {
  if (rotateTimer !== null) window.clearInterval(rotateTimer);
  rotateTimer = window.setInterval(() => {
    if (document.hidden || isDismissedToday() || banners.length <= 1) return;
    if (!document.querySelector("[data-promo-slot] .promo-banner")) return;
    currentIndex = (currentIndex + 1) % banners.length;
    refreshBannerDom();
  }, ROTATE_MS);
}

async function fetchRemoteBanners(): Promise<void> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(BANNER_CONFIG_URL, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return;
    const remote = sanitizeList(await response.json());
    if (!remote) return;
    // Remote wins, even when it is an empty list (his control: show
    // nothing). Cache it so offline launches keep the same answer.
    writeCache(remote);
    banners = visibleBanners(remote);
    currentIndex = 0;
    refreshBannerDom();
  } catch {
    // Offline / panel not deployed yet: keep cache or bundled fallback.
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * Call once on launch. `openUrl` must open the link in the external
 * browser (main.ts passes the existing open_external_url command).
 */
export function initPromoBanners(openUrl: (url: string) => void): void {
  openExternal = openUrl;
  if (initialized) return;
  initialized = true;

  const cached = readCache();
  banners = visibleBanners(cached ?? FALLBACK_BANNERS);
  currentIndex = 0;

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    if (!target?.closest) return;
    if (target.closest("[data-promo-close]")) {
      dismissedThisSession = true;
      try {
        localStorage.setItem(DISMISSED_KEY, todayKey());
      } catch {
        // Dismiss still applies to this session via the DOM refresh.
      }
      refreshBannerDom();
      return;
    }
    const dot = target.closest<HTMLElement>("[data-promo-dot]");
    if (dot) {
      const index = Number(dot.dataset.promoDot);
      if (Number.isInteger(index) && index >= 0 && index < banners.length) {
        currentIndex = index;
        refreshBannerDom();
        restartRotation();
      }
      return;
    }
    if (target.closest("[data-promo-open]")) {
      const banner = banners[currentIndex];
      if (banner?.link_url && openExternal) openExternal(banner.link_url);
    }
  });

  // Broken remote image: hide it instead of showing a broken icon.
  document.addEventListener(
    "error",
    (event) => {
      const target = event.target as HTMLElement | null;
      if (target?.classList?.contains("promo-banner-img")) {
        target.style.display = "none";
      }
    },
    true
  );

  restartRotation();
  void fetchRemoteBanners();
}
