import { ADMIN_COOKIE, SESSION_SECONDS, adminConfigured, createAdminSession, validCredentials } from "./auth";

const json = (body: unknown, status: number, headers: Record<string, string> = {}) => Response.json(body, {
  status, headers: { "Cache-Control": "no-store, private", ...headers },
});
let attempts = 0;
let resetAt = 0;

export async function login(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "Request not allowed." }, 403);
  if (!adminConfigured()) return json({ error: "Admin access is not configured on this deployment." }, 503);
  if (Date.now() >= resetAt) { attempts = 0; resetAt = Date.now() + 60_000; }
  if (++attempts > 20) return json({ error: "Too many attempts. Try again in a minute." }, 429, { "Retry-After": "60" });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return json({ error: "Send JSON." }, 415);
  // Login body is tiny; bound the stream, including requests without Content-Length.
  const reader = request.body?.getReader();
  if (!reader) return json({ error: "Invalid login." }, 400);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 2048) { await reader.cancel(); return json({ error: "Invalid login." }, 413); }
      chunks.push(value);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!validCredentials(body?.username, body?.password)) return json({ error: "Incorrect username or password." }, 401);
  } catch { return json({ error: "Invalid login." }, 400); }
  finally { reader.releaseLock(); }
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return json({ success: true }, 200, {
    "Set-Cookie": `${ADMIN_COOKIE}=${createAdminSession()}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_SECONDS}${secure}`,
  });
}

export async function logout(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "Request not allowed." }, 403);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return json({ success: true }, 200, { "Set-Cookie": `${ADMIN_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure}` });
}
