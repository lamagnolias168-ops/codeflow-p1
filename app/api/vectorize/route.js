import { NextResponse } from "next/server";

// PASO 5 — Vectorización dedicada raster→SVG con Recraft.
// Corre SOLA en el paso de aprobación (no regenera nada), así entra holgada en
// el timeout. Recibe { imageUrl } del raster ya aprobado, lo descarga, lo manda
// a la API de vectorización de Recraft y devuelve { svgUrl }.
//
// Si algo falla (sin key, descarga, endpoint), devuelve un error claro y el
// front conserva el raster como entregable.

// Vectorización sola tarda ~8s — dale aire (Hobby Vercel topa en 10s; Pro respeta esto).
export const maxDuration = 60;

const BASE = "https://external.api.recraft.ai/v1";
const VECTORIZE_URL = `${BASE}/images/vectorize`;

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const imageUrl = body?.imageUrl;

  if (!imageUrl) {
    return NextResponse.json({ mode: "error", error: "Falta imageUrl" }, { status: 400 });
  }

  const apiKey = process.env.RECRAFT_API_KEY;

  // --- Sin key: simulado (el front deja el raster como entregable) ---
  if (!apiKey) {
    return NextResponse.json({ mode: "simulated", svgUrl: null, raster: imageUrl });
  }

  try {
    // 1) Descargar el raster aprobado (URL http(s) de Recraft/Supabase)
    const imgRes = await fetch(String(imageUrl));
    if (!imgRes.ok) {
      return NextResponse.json(
        { mode: "error", error: `No se pudo descargar el raster: ${imgRes.status}`, raster: imageUrl },
        { status: 502 }
      );
    }
    const imgBuf = Buffer.from(await imgRes.arrayBuffer());

    // 2) POST multipart a Recraft vectorize (campo "image")
    const fd = new FormData();
    fd.append("image", new Blob([imgBuf], { type: "image/png" }), "raster.png");
    fd.append("response_format", "url");

    const vr = await fetch(VECTORIZE_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: fd,
    });

    if (!vr.ok) {
      const detail = await vr.text().catch(() => "");
      return NextResponse.json(
        { mode: "error", error: `Recraft vectorize falló: ${vr.status}`, detail: detail.slice(0, 300), raster: imageUrl },
        { status: 502 }
      );
    }

    const vjson = await vr.json();
    const svgUrl = vjson?.image?.url || vjson?.data?.[0]?.url || null;

    if (!svgUrl) {
      return NextResponse.json(
        { mode: "error", error: "Recraft no devolvió URL de SVG", raster: imageUrl },
        { status: 502 }
      );
    }

    return NextResponse.json({ mode: "live", svgUrl, raster: imageUrl, costUsd: 0.04 });
  } catch (err) {
    return NextResponse.json(
      { mode: "error", error: String(err?.message || err), raster: imageUrl },
      { status: 500 }
    );
  }
}
