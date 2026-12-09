export const dynamic = "force-dynamic";

/** Liveness check; also says whether the AI model is configured (never the key itself). */
export function GET(): Response {
  return Response.json({ status: "ok", ai: Boolean(process.env.GEMINI_API_KEY) });
}
