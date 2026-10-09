import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "carna_admin";
export const SESSION_SECONDS = 8 * 60 * 60;

function equal(left: string, right: string) {
  return timingSafeEqual(createHash("sha256").update(left).digest(), createHash("sha256").update(right).digest());
}

export function adminConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(env.ADMIN_USERNAME && env.ADMIN_PASSWORD && (env.ADMIN_SESSION_SECRET?.length ?? 0) >= 32);
}

export function validCredentials(username: unknown, password: unknown, env: NodeJS.ProcessEnv = process.env) {
  if (!adminConfigured(env) || typeof username !== "string" || typeof password !== "string" || username.length > 256 || password.length > 256) return false;
  const nameMatches = equal(username, env.ADMIN_USERNAME!);
  const passwordMatches = equal(password, env.ADMIN_PASSWORD!);
  return nameMatches && passwordMatches;
}

function signature(payload: string, env: NodeJS.ProcessEnv) {
  // Changing either credential invalidates existing sessions.
  return createHmac("sha256", env.ADMIN_SESSION_SECRET!)
    .update(JSON.stringify([payload, env.ADMIN_USERNAME, env.ADMIN_PASSWORD])).digest("base64url");
}

export function createAdminSession(env: NodeJS.ProcessEnv = process.env, now = Date.now()) {
  if (!adminConfigured(env)) throw new Error("Admin access is not configured");
  const payload = Buffer.from(JSON.stringify({ expires: now + SESSION_SECONDS * 1000 })).toString("base64url");
  return `${payload}.${signature(payload, env)}`;
}

export function validAdminSession(value: string | undefined, env: NodeJS.ProcessEnv = process.env, now = Date.now()): boolean {
  if (!adminConfigured(env) || !value || value.length > 512) return false;
  const parts = value.split(".");
  if (parts.length !== 2 || !equal(parts[1], signature(parts[0], env))) return false;
  try {
    const { expires } = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    return Number.isSafeInteger(expires) && expires > now && expires <= now + SESSION_SECONDS * 1000;
  } catch { return false; }
}

export function sessionFromRequest(request: Request) {
  return request.headers.get("cookie")?.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length + 1);
}
