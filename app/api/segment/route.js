import { NextResponse } from "next/server";

// PASO 02 — Segmentación interactiva (fal SAM2).
// Acepta:
//   - prompts: [{x, y, label}]   label 1 = "esto sí", 0 = "esto no" (quitar)
//   - box: {x_min, y_min, x_max, y_max}   recuadro para piezas chicas/ambiguas
// Devuelve la máscara como data-URI (mismo origen, para pintar en canvas).
// Doc: https://fal.ai/models/fal-ai/sam2/image

export const maxDuration = 60;

const FAL_URL = "https://fal.run/fal-ai/sam2/image";

export async function POST(request) {
  const key = process.env.FAL_KEY;
  if (!key) return NextResponse.json({ error: "FAL_KEY no configurada" }, { status: 500 });

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const { imageUrl } = body;
  if (!imageUrl) {
    return NextResponse.json({ error: "Falta imageUrl" }, { status: 400 });
  }

  // Compat: si vienen x,y sueltos los tratamos como un punto positivo.
  let prompts = Array.isArray(body.prompts) ? body.prompts : [];
  if (!prompts.length && typeof body.x === "number" && typeof body.y === "number") {
    prompts = [{ x: body.x, y: body.y, label: 1 }];
  }
  const box = body.box || null;

  if (!prompts.length && !box) {
    return NextResponse.json({ error: "Faltan prompts (puntos) o box" }, { status: 400 });
  }

  // fal a veces NO puede descargar URLs (ej. assets de Vercel) → las bajamos
  // nosotros y se las pasamos como data-URI (siempre funciona).
  let falImageUrl = imageUrl;
  if (/^https?:\/\//.test(imageUrl)) {
    try {
      const r = await fetch(imageUrl);
      if (!r.ok) throw new Error(`no se pudo bajar la imagen base (${r.status})`);
      const ct = r.headers.get("content-type") || "image/jpeg";
      const buf = await r.arrayBuffer();
      falImageUrl = `data:${ct};base64,` + Buffer.from(buf).toString("base64");
    } catch (e) {
      return NextResponse.json({ error: String(e?.message || e) }, { status: 502 });
    }
  }

  const falBody = { image_url: falImageUrl };
  if (prompts.length) {
    falBody.prompts = prompts.map((p) => ({
      x: Math.round(p.x),
      y: Math.round(p.y),
      label: p.label === 0 ? 0 : 1,
    }));
  }
  if (box) {
    falBody.box_prompts = [{
      x_min: Math.round(box.x_min),
      y_min: Math.round(box.y_min),
      x_max: Math.round(box.x_max),
      y_max: Math.round(box.y_max),
    }];
  }

  try {
    const res = await fetch(FAL_URL, {
      method: "POST",
      headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(falBody),
    });
    if (!res.ok) {
      const txt = await res.text();
      return NextResponse.json({ error: `fal SAM2 (${res.status})`, details: txt.slice(0, 300) }, { status: 502 });
    }
    const data = await res.json();
    const maskUrl = data?.image?.url ?? null;
    if (!maskUrl) return NextResponse.json({ error: "fal no devolvió máscara" }, { status: 502 });

    const maskBuf = await fetch(maskUrl).then((r) => r.arrayBuffer());
    const maskDataUri = "data:image/png;base64," + Buffer.from(maskBuf).toString("base64");
    return NextResponse.json({ maskDataUri, costUsd: 0.02 });
  } catch (err) {
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 });
  }
}
