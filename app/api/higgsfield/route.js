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

  // Auth verificada vs SDK oficial 2026: "Key KEY_ID:KEY_SECRET" (NO Bearer).
  // Poné HIGGSFIELD_CREDENTIALS="KEY_ID:KEY_SECRET" en Vercel.
  const creds = process.env.HIGGSFIELD_CREDENTIALS || process.env.HIGGSFIELD_API_KEY;
  const apiUrl =
    process.env.HIGGSFIELD_API_URL ||
    "https://platform.higgsfield.ai/v1/image2video/dop";

  // --- Sin credenciales: modo simulado ---
  if (!creds) {
    return NextResponse.json({
      ok: true,
      mode: "simulated",
      message:
        "Modo simulado. Configurá HIGGSFIELD_CREDENTIALS=KEY_ID:KEY_SECRET en Vercel para generar video real.",
      video: { url: "/mock/video.mp4", duration: 5, resolution: "HD" },
      costUsd: 0.135,
    });
  }

  // --- Con credenciales: submit del job a Higgsfield (async) ---
  // Devuelve request_id; el estado se consulta luego en GET /api/higgsfield?id=...
  try {
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Key ${creds}`, // formato verificado: Key KEY_ID:KEY_SECRET
      },
      body: JSON.stringify({
        model: process.env.HIGGSFIELD_MODEL || "dop-lite",
        prompt: scene || prompt || "",
        input_images: imageUrl ? [{ type: "image_url", image_url: imageUrl }] : [],
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, mode: "live", status: res.status, error: data },
        { status: 502 }
      );
    }
    // request_id para polling
    return NextResponse.json({ ok: true, mode: "live", request_id: data.id || data.request_id, raw: data });
  } catch (err) {
    return NextResponse.json(
      { ok: false, mode: "live", error: String(err) },
      { status: 500 }
    );
  }
}

// Polling del estado del job: GET /api/higgsfield?id=REQUEST_ID
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const creds = process.env.HIGGSFIELD_CREDENTIALS || process.env.HIGGSFIELD_API_KEY;

  if (!creds) {
    return NextResponse.json({
      ok: true,
      mode: "simulated",
      status: "completed",
      video: { url: "/mock/video.mp4", duration: 5 },
    });
  }
  if (!id) {
    return NextResponse.json({ ok: false, error: "falta id" }, { status: 400 });
  }

  try {
    const res = await fetch(`https://platform.higgsfield.ai/requests/${id}/status`, {
      headers: { Authorization: `Key ${creds}` },
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ ok: res.ok, mode: "live", ...data });
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
