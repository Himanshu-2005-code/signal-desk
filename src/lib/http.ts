import { MAX_BODY_BYTES } from "./requests";

export const jsonError = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Only this site's own pages may call the API. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/**
 * Checks method-independent basics and reads the JSON body safely.
 * Returns the parsed body, or a ready error response.
 */
export async function readJsonBody(request: Request): Promise<unknown | Response> {
  if (!sameOrigin(request)) return jsonError(403, "Cross-site requests are not allowed.");
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return jsonError(415, "Send JSON.");
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return jsonError(413, "Request is too large.");
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES)
    return jsonError(413, "Request is too large.");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return jsonError(400, "Body is not valid JSON.");
  }
}
