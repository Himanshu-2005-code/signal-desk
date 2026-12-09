/**
 * Conventional `/healthz` liveness probe for container platforms (Cloud Run,
 * Kubernetes). It reuses the same handler as `/api/health` so both stay in step.
 */
export const dynamic = "force-dynamic";
export { GET } from "@/app/api/health/route";
