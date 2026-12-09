import { jsonError, readJsonBody } from "@/lib/http";
import { buildPortfolio } from "@/lib/portfolio/risk";
import { clientKey, RateLimiter } from "@/lib/rateLimit";
import { firstIssue, portfolioRequestSchema } from "@/lib/requests";

export const runtime = "nodejs";

const limiter = new RateLimiter(30, 60_000);

/** Builds the risk-managed paper portfolio from forecasts the desk already made. */
export async function POST(request: Request): Promise<Response> {
  if (!limiter.allow(clientKey(request.headers)))
    return jsonError(429, "Too many requests. Wait a minute.");
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  const parsed = portfolioRequestSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, firstIssue(parsed.error));
  return Response.json(buildPortfolio(parsed.data.candidates), {
    headers: { "Cache-Control": "no-store" },
  });
}
