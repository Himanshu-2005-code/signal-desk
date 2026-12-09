import { MAX_BODY_BYTES } from "./requests";

/** Security headers applied to every API response, matching the page headers. */
const API_HEADERS: Record<string, string> = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

/**
 * Builds a JSON error response with the standard security headers.
 *
 * @param status - HTTP status code.
 * @param error - A short, safe message for the user (never internal detail).
 * @returns A JSON `Response` carrying the error and security headers.
 */
export const jsonError = (status: number, error: string) => {
  const headers = status === 429 ? { ...API_HEADERS, "Retry-After": "60" } : API_HEADERS;
  return Response.json({ error }, { status, headers });
};

export { API_HEADERS };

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
