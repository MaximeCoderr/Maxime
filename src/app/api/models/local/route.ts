import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/response";
import { scanLocalModels, formatModelSize } from "@/lib/ai/local-model-scanner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scan = await scanLocalModels();
    return NextResponse.json({
      ok: true,
      ...scan,
      models: scan.models.map((m) => ({
        ...m,
        sizeLabel: formatModelSize(m.sizeBytes),
      })),
      scannedAt: new Date().toISOString(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
