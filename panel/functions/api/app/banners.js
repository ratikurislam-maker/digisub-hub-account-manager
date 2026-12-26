// Public endpoint the app fetches on launch:
//   GET /api/app/banners  ->  { "banners": [ ...active, in-window... ] }
// No auth. CORS open so the app WebView can read it from any origin.
import { jsonResponse, optionsResponse, readBanners, visibleBanners } from "../../_lib/banners.js";

export async function onRequestGet({ env }) {
  const { banners, error } = await readBanners(env);
  if (error) return jsonResponse({ error }, 500);
  return jsonResponse(
    { banners: visibleBanners(banners) },
    200,
    { "Cache-Control": "public, max-age=60" }
  );
}

export function onRequestOptions() {
  return optionsResponse();
}
