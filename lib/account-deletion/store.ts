import { get, list, put } from "@vercel/blob";
import { parseDeletionRequest, type DeletionRequest } from "./contract";

const PREFIX = "account-deletion/requests/";
export interface StoredDeletionRequest extends DeletionRequest {
  requestId: string;
  receivedAt: string;
}

export function storageConfigured(env: NodeJS.ProcessEnv = process.env) {
  return Boolean(env.BLOB_READ_WRITE_TOKEN || (env.BLOB_STORE_ID && env.VERCEL_OIDC_TOKEN));
}

export function createRequestStore(sdk = { get, list, put }) {
async function saveDeletionRequest(input: DeletionRequest, requestId: string, receivedAt: string) {
  if (!storageConfigured()) throw new Error("Private request storage is not configured");
  // Each request is immutable and independent: concurrent submissions cannot overwrite a shared JSON file.
  const pathname = `${PREFIX}${String(9_999_999_999_999 - Date.parse(receivedAt)).padStart(13, "0")}-${requestId}.json`;
  await sdk.put(pathname, JSON.stringify({ ...input, requestId, receivedAt }), {
    access: "private", addRandomSuffix: false, allowOverwrite: false,
    contentType: "application/json", cacheControlMaxAge: 60,
  });
}

async function listDeletionRequests(cursor?: string) {
  if (!storageConfigured()) throw new Error("Private request storage is not configured");
  const page = await sdk.list({ prefix: PREFIX, limit: 25, cursor });
  const requests = await Promise.all(page.blobs.map(async (blob): Promise<StoredDeletionRequest> => {
    const result = await sdk.get(blob.pathname, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200) throw new Error("A saved request could not be read");
    const raw = await new Response(result.stream).json();
    const input = parseDeletionRequest(raw);
    if (!input || typeof raw.requestId !== "string" || !/^[0-9a-f-]{36}$/.test(raw.requestId) ||
        typeof raw.receivedAt !== "string" || !Number.isFinite(Date.parse(raw.receivedAt))) throw new Error("Invalid stored request");
    return { ...input, requestId: raw.requestId, receivedAt: raw.receivedAt };
  }));
  requests.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  return { requests, cursor: page.hasMore ? page.cursor : null };
}
return { saveDeletionRequest, listDeletionRequests };
}

export const { saveDeletionRequest, listDeletionRequests } = createRequestStore();
