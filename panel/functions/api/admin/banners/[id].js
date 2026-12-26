// Admin single-banner API (password-protected):
//   PUT    /api/admin/banners/<id>  -> update one banner { ...banner }
//   DELETE /api/admin/banners/<id>  -> delete one banner
import {
  jsonResponse,
  optionsResponse,
  readBanners,
  readJsonBody,
  requireAdmin,
  sanitizeBanner,
  writeBanners,
} from "../../../_lib/banners.js";

export async function onRequestPut({ request, env, params }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { body, error: bodyError } = await readJsonBody(request);
  if (bodyError) return jsonResponse({ error: bodyError }, 400);
  const { banners, error } = await readBanners(env);
  if (error) return jsonResponse({ error }, 500);
  const index = banners.findIndex((item) => item.id === params.id);
  if (index === -1) return jsonResponse({ error: "Banner not found" }, 404);
  const { banner, error: bannerError } = sanitizeBanner(
    { ...body, id: params.id },
    banners[index].sort_order
  );
  if (bannerError) return jsonResponse({ error: bannerError }, 400);
  const next = [...banners];
  next[index] = banner;
  await writeBanners(env, next);
  return jsonResponse({ banners: next, banner });
}

export async function onRequestDelete({ request, env, params }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const { banners, error } = await readBanners(env);
  if (error) return jsonResponse({ error }, 500);
  const next = banners.filter((item) => item.id !== params.id);
  if (next.length === banners.length) {
    return jsonResponse({ error: "Banner not found" }, 404);
  }
  await writeBanners(env, next);
  return jsonResponse({ banners: next });
}

export function onRequestOptions() {
  return optionsResponse();
}
