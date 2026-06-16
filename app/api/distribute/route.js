import { NextResponse } from "next/server";

// PASO 7 — Distribución (N8N workflow)
// Conectar webhook real de N8N aquí. Por ahora devuelve entrega simulada.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { assets } = body;

  // --- INTEGRACIÓN REAL (ejemplo) ---
  // const res = await fetch(process.env.N8N_WEBHOOK_URL, {
  //   method: "POST",
  //   body: JSON.stringify({ assets }),
  // });

  return NextResponse.json({
    ok: true,
    simulated: true,
    delivered: [
      { channel: "social", formats: ["mp4", "jpg"], url: "/mock/social.zip" },
      { channel: "catalog", formats: ["pdf"], url: "/mock/catalog.pdf" },
      { channel: "datasheet", formats: ["pdf", "xlsx"], url: "/mock/datasheet.pdf" },
    ],
    assets: assets || null,
  });
}
