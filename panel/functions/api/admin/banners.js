// Admin banner API (password-protected, see _lib/banners.js requireAdmin):
//   GET  /api/admin/banners  -> all banners (incl. inactive/expired)
//   POST /api/admin/banners  -> add one banner { ...banner }
//   PUT  /api/admin/banners  -> replace the whole list { banners: [...] }
import {
  jsonResponse,
  optionsResponse,
  readBanners,
  readJsonBody,
  requireAdmin,
  sanitizeBanner,
  sanitizeList,
  writeBanners,
} from "../../_lib/banners.js";

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { banners, seeded, error } = await readBanners(env);
  if (error) return jsonResponse({ error }, 500);
  return jsonResponse({ banners, seeded: Boolean(seeded) });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { body, error: bodyError } = await readJsonBody(request);
  if (bodyError) return jsonResponse({ error: bodyError }, 400);
  const { banners, error } = await readBanners(env);
  if (error) return jsonResponse({ error }, 500);
  const { banner, error: bannerError } = sanitizeBanner(body, banners.length);
  if (bannerError) return jsonResponse({ error: bannerError }, 400);
  if (banners.some((item) => item.id === banner.id)) {
    banner.id = `${banner.id}-${Date.now().toString(36)}`;
  }
  const next = [...banners, banner];
  await writeBanners(env, next);
  return jsonResponse({ banners: next, banner }, 201);
}

export async function onRequestPut({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { body, error: bodyError } = await readJsonBody(request);
  if (bodyError) return jsonResponse({ error: bodyError }, 400);
  const { banners, error } = sanitizeList(body);
  if (error) return jsonResponse({ error }, 400);
  await writeBanners(env, banners);
  return jsonResponse({ banners });
}

export function onRequestOptions() {
  return optionsResponse();
}
