import { NextResponse } from "next/server";

// PASO 6 — Generación de video (Higgsfield AI / Kling vía fal.ai)
// Conectar API real aquí. Por ahora devuelve un job simulado.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { designUrl, scene } = body;

  // --- INTEGRACIÓN REAL (ejemplo) ---
  // const res = await fetch("https://api.higgsfield.ai/v1/soul/generate", {
  //   method: "POST",
  //   headers: { Authorization: `Bearer ${process.env.HIGGSFIELD_API_KEY}` },
  //   body: JSON.stringify({ image: designUrl, scene }),
  // });
  // const data = await res.json();

  return NextResponse.json({
    ok: true,
    simulated: true,
    designUrl: designUrl || null,
    scene: scene || null,
    video: { url: "/mock/video.mp4", duration: 12, resolution: "4K" },
    soulId: "sim_" + Math.random().toString(36).slice(2, 10),
    costUsd: 0.3,
  });
}
