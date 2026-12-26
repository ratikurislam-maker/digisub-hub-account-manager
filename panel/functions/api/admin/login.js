// POST /api/admin/login  { "password": "..." }  ->  { "ok": true }
// Checks the password against the ADMIN_PASSWORD secret. The admin UI
// then sends the same password as a Bearer token on admin API calls.
import { jsonResponse, optionsResponse, passwordMatches, readJsonBody } from "../../_lib/banners.js";

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_PASSWORD) {
    return jsonResponse({ error: "ADMIN_PASSWORD secret is not configured" }, 500);
  }
  const { body, error } = await readJsonBody(request);
  if (error) return jsonResponse({ error }, 400);
  const candidate = typeof body?.password === "string" ? body.password : "";
  if (!(await passwordMatches(candidate, env.ADMIN_PASSWORD))) {
    return jsonResponse({ error: "Wrong password" }, 401);
  }
  return jsonResponse({ ok: true });
}

export function onRequestOptions() {
  return optionsResponse();
}
