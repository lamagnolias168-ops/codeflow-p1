import { NextResponse } from "next/server";

// PASO 6 — Generación de video REAL con Higgsfield AI (Soul ID).
// Si HIGGSFIELD_API_KEY está configurada en Vercel, llama a la API real.
// Si no, devuelve un job simulado para que el flujo siga funcionando.
//
// Para activar producción real:
//   1. Vercel → Settings → Environment Variables
//   2. HIGGSFIELD_API_KEY = <tu key>  (y opcional HIGGSFIELD_API_URL)
//   3. Redeploy

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { imageUrl, scene, prompt } = body;

  const apiKey = process.env.HIGGSFIELD_API_KEY;
  const apiUrl =
    process.env.HIGGSFIELD_API_URL || "https://platform.higgsfield.ai/v1/video/generate";

  // --- Sin key: modo simulado ---
  if (!apiKey) {
    return NextResponse.json({
      ok: true,
      mode: "simulated",
      message:
        "Modo simulado. Configurá HIGGSFIELD_API_KEY en Vercel para generar video real.",
      video: { url: "/mock/video.mp4", duration: 12, resolution: "4K" },
      soulId: "sim_" + Math.random().toString(36).slice(2, 10),
      costUsd: 0.3,
    });
  }

  // --- Con key: llamada real a Higgsfield ---
  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        image_url: imageUrl,
        scene_prompt: scene || prompt || "",
        model: "soul-id",
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, mode: "live", status: res.status, error: data },
        { status: 502 }
      );
    }
    return NextResponse.json({ ok: true, mode: "live", ...data });
  } catch (err) {
    return NextResponse.json(
      { ok: false, mode: "live", error: String(err) },
      { status: 500 }
    );
  }
}
