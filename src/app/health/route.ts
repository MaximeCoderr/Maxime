import { GET as healthGet } from "@/app/api/health/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const GET = healthGet;
