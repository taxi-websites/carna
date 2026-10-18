import { normalizeMobile } from "@/lib/driver-signup/phone";
const MARKET = "SY";
export const maxDuration = 100;
export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const url = process.env.RECRUITMENT_SERVICE_URL;
  const key = process.env.RECRUITMENT_INTAKE_KEY;
  if (!url || !key)
    return Response.json(
      { error: "SERVICE_UNAVAILABLE" },
      { status: 503, headers },
    );
  try {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return Response.json(
        { error: "INVALID_REQUEST" },
        { status: 415, headers },
      );
    const reader = request.body?.getReader();
    if (!reader)
      return Response.json(
        { error: "INVALID_REQUEST" },
        { status: 400, headers },
      );
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 16384) {
        await reader.cancel();
        return Response.json(
          { error: "INVALID_REQUEST" },
          { status: 413, headers },
        );
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    const raw = new TextDecoder().decode(bytes);
    let input: Record<string, unknown>;
    try {
      input = JSON.parse(raw);
    } catch {
      return Response.json(
        { error: "INVALID_REQUEST" },
        { status: 400, headers },
      );
    }
    if (!input || typeof input !== "object" || Array.isArray(input))
      return Response.json(
        { error: "VALIDATION_FAILED" },
        { status: 422, headers },
      );
    if (
      typeof input.phoneNumber !== "string" ||
      !normalizeMobile(input.phoneNumber, MARKET)
    )
      return Response.json(
        { error: "PHONE_INVALID" },
        { status: 422, headers },
      );
    const target = new URL(`/public/${MARKET}/applications`, url);
    const response = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Intake-Key": key },
      body: JSON.stringify(input),
      cache: "no-store",
      signal: AbortSignal.timeout(85000),
      redirect: "error",
    });
    const result = await response.json();
    return Response.json(result, { status: response.status, headers });
  } catch {
    return Response.json(
      { error: "SERVICE_UNAVAILABLE" },
      { status: 503, headers },
    );
  }
}
