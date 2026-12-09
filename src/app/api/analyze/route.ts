import { createModel } from "@/lib/agents/llm";
import { YahooProvider } from "@/lib/data/yahoo";
import { jsonError, readJsonBody } from "@/lib/http";
import { clientKey, RateLimiter } from "@/lib/rateLimit";
import { analyzeRequestSchema, firstIssue } from "@/lib/requests";
import { analysisStream } from "@/lib/stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const limiter = new RateLimiter(10, 60_000);
const model = createModel(process.env);
const provider = new YahooProvider();

/** Validates and rate-limits the request, then streams the analysis as NDJSON. */
export async function POST(request: Request): Promise<Response> {
  if (!limiter.allow(clientKey(request.headers)))
    return jsonError(429, "Too many requests. Wait a minute.");
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, firstIssue(parsed.error));
  return new Response(analysisStream(parsed.data, model, provider), {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
}
