import { NextResponse } from "next/server";

// PASO 3 — Generación de diseño con Recraft V3 (vectores SVG nativos).
// Sin RECRAFT_API_KEY → modo simulado (el frontend dibuja los SVG mock).
// Con la key → llama a la API real de Recraft y devuelve URLs de imágenes.
//
// Activar producción real:
//   Vercel → Settings → Environment Variables → RECRAFT_API_KEY = <tu key>
//   (opcional) RECRAFT_API_URL para sobrescribir el endpoint.

// Endpoint dedicado a vector (SVG nativo), modelo V4.1 vector — verificado vs doc oficial 2026
const RECRAFT_URL =
  process.env.RECRAFT_API_URL ||
  "https://external.api.recraft.ai/v1/images/generations/vector";
const RECRAFT_MODEL = process.env.RECRAFT_MODEL || "recraftv4_1_vector";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { prompt } = body;

  const apiKey = process.env.RECRAFT_API_KEY;

  // --- Sin key: modo simulado ---
  if (!apiKey) {
    return NextResponse.json({
      mode: "simulated",
      prompt: prompt || null,
      variants: [0, 1, 2, 3].map((i) => ({ id: i, format: "svg" })),
      costUsd: 0.0,
    });
  }

  // --- Con key: Recraft V3 real ---
  try {
    // Recraft no genera 4 en un call con SVG; pedimos 4 variantes en paralelo.
    const calls = [0, 1, 2, 3].map(() =>
      fetch(RECRAFT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          prompt: prompt || "modern minimal product design, vector",
          style: "vector_illustration",
          model: "recraftv3",
          n: 1,
        }),
      }).then((r) => r.json())
    );

    const results = await Promise.all(calls);
    const variants = results.map((res, i) => ({
      id: i,
      format: "svg",
      url: res?.data?.[0]?.url || null,
    }));

    const ok = variants.some((v) => v.url);
    if (!ok) {
      return NextResponse.json(
        { mode: "error", error: "Recraft no devolvió imágenes", raw: results.slice(0, 1) },
        { status: 502 }
      );
    }

    return NextResponse.json({
      mode: "live",
      prompt: prompt || null,
      variants,
      costUsd: 0.16,
    });
  } catch (err) {
    return NextResponse.json(
      { mode: "error", error: String(err?.message || err) },
      { status: 500 }
    );
  }
}
