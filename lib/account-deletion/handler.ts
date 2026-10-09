import { randomUUID } from "node:crypto";
import { parseDeletionRequest, type DeletionRequest } from "./contract";
import { getDeletionConfig } from "./config";

const MAX_BYTES = 12_288;
const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
const error = (code: string, status: number) => json({ status: "ERROR", error: { code } }, status);

async function readBody(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > MAX_BYTES) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); throw new RangeError(); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(parts).toString("utf8"));
}

export function createDeletionHandlers(deps: {
  config: typeof getDeletionConfig;
  send: (input: DeletionRequest, requestId: string, receivedAt: string) => Promise<void>;
  save: (input: DeletionRequest, requestId: string, receivedAt: string) => Promise<void>;
  allow: (phone: string) => boolean;
}) {
  return {
    async GET() {
      const { ready, processingDays } = deps.config();
      return json({ status: "SUCCESS", data: { available: ready, processingDays, processingStarts: "after_identity_verification" } }, 200);
    },
    async POST(request: Request) {
      // Native clients may omit Origin. Browser requests must be same-origin.
      const origin = request.headers.get("origin");
      if (origin && origin !== new URL(request.url).origin) return error("ORIGIN_NOT_ALLOWED", 403);
      if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error("UNSUPPORTED_MEDIA_TYPE", 415);
      let body: unknown;
      try { body = await readBody(request); }
      catch (cause) { return error(cause instanceof RangeError ? "PAYLOAD_TOO_LARGE" : "INVALID_JSON", cause instanceof RangeError ? 413 : 400); }
      const input = parseDeletionRequest(body);
      if (!input) return error("INVALID_REQUEST", 400);
      const { ready, processingDays } = deps.config();
      if (!ready) return error("SERVICE_UNAVAILABLE", 503);
      if (!deps.allow(input.phone)) return json({ status: "ERROR", error: { code: "RATE_LIMITED" } }, 429, { "Retry-After": "900" });
      const requestId = randomUUID();
      const receivedAt = new Date().toISOString();
      try { await deps.save(input, requestId, receivedAt); }
      catch {
        console.error("Account deletion storage failed", { requestId });
        return error("STORAGE_FAILED", 503);
      }
      try { await deps.send(input, requestId, receivedAt); }
      catch {
        // Do not log contact details, request bodies, credentials or raw SMTP errors.
        console.error("Account deletion delivery failed", { requestId });
        // The durable dashboard record is already accepted. Email is supplementary;
        // returning an error here would invite duplicate submissions.
      }
      return json({ status: "SUCCESS", data: {
        requestId, receivedAt, state: "REQUESTED", identityVerified: false,
        processingDays, processingStarts: "after_identity_verification",
      } }, 202);
    },
  };
}
