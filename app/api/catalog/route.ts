import { NextResponse } from "next/server";
import { dataProvider } from "@/lib/data";

/** GET /api/catalog: live products and wrapping fee, used to refresh carts. */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [products, settings] = await Promise.all([
      dataProvider.getPublishedProducts(),
      dataProvider.getSettings(),
    ]);
    return NextResponse.json(
      { products, wrap: { enabled: settings.wrapEnabled, fee: settings.wrapFee } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
