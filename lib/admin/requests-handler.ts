import { sessionFromRequest, validAdminSession } from "./auth";
import { listDeletionRequests } from "../account-deletion/store";

export function createAdminRequestsHandler(read = listDeletionRequests) {
  return async (request: Request) => {
    const headers = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex, nofollow", Vary: "Cookie" };
    if (!validAdminSession(sessionFromRequest(request))) return Response.json({ error: "Sign in to view requests." }, { status: 401, headers });
    const cursor = new URL(request.url).searchParams.get("cursor") || undefined;
    if (cursor && cursor.length > 2048) return Response.json({ error: "Invalid page cursor." }, { status: 400, headers });
    try { return Response.json(await read(cursor), { headers }); }
    catch { return Response.json({ error: "Request storage is unavailable. Check the private Blob store connection." }, { status: 503, headers }); }
  };
}
