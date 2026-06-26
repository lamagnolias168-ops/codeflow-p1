import { NextResponse } from "next/server";

// Dale más aire a la función: la vectorización de Recraft sola tarda ~8s.
// (En plan Hobby Vercel topa en 10s; en Pro respeta este valor.)
export const maxDuration = 60;

// PASO 4 — Generación de diseño con Recraft.
// DOS modos:
//   A) image-to-image: si llega una imagen base (el casco EDGE) → aplica el
//      diseño SOBRE ese casco manteniendo su forma. strength controla cuánto
//      del original se conserva.
//   B) text-to-vector: si no hay base → genera SVG desde el prompt.

const BASE = "https://external.api.recraft.ai/v1";
const VECTOR_URL = process.env.RECRAFT_API_URL || `${BASE}/images/generations/vector`;
const I2I_URL = `${BASE}/images/imageToImage`;
// Endpoint de vectorización raster→SVG de Recraft.
// TODO: confirmar URL exacta contra la doc de Recraft. Según la API pública es
// POST https://external.api.recraft.ai/v1/images/vectorize (multipart con "image").
// Si responde error/404, el handler hace fallback y devuelve el raster igual.
const VECTORIZE_URL = `${BASE}/images/vectorize`;

// "cuánto mantener del original" → strength (bajo = conserva más; alto = cambia más)
const KEEP_STRENGTH = {
  alto: 0.2, // mantener casi todo (forma + colores + marca)
  medio: 0.45, // mantener la forma, renovar el diseño
  bajo: 0.6, // solo la silueta, diseño muy distinto
};

// Realismo posterior atado a la escena
const CAMERA_BASE =
  "shot on Sony A7 IV, 50mm f/1.8, shallow depth of field, subtle film grain, real reflections, editorial product photo, not a render";
const SCENE_RENDER = {
  estudio: "studio softbox lighting, neutral seamless background",
  garage: "warm work-lamp golden light, blurred mechanic garage background",
  pista: "bright daylight, racetrack background, dynamic",
  calle: "urban street ambient light, city bokeh background, dusk",
};
function sceneRealism(scene) {
  if (!scene) return "";
  return ` ${SCENE_RENDER[scene] || scene}. ${CAMERA_BASE}.`;
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  // baseImage = imagen base FIJA del modelo (el lienzo — /helmets/integral.png)
  // referenceImage = imagen que subió el usuario (solo inspiración artística, no se usa como lienzo)
  const { prompt, scene, baseImage, referenceImage, keepLevel, vectorize } = body;
  // count = cuántas imágenes generar (default 1)
  const count = Math.max(1, Number(body.count) || 1);
  const finalPrompt = `${prompt || "modern minimal product design"}${sceneRealism(scene)}`;

  const apiKey = process.env.RECRAFT_API_KEY;

  // --- Sin key: simulado ---
  if (!apiKey) {
    return NextResponse.json({
      mode: "simulated",
      prompt: finalPrompt,
      variants: Array.from({ length: count }).map((_, i) => ({ id: i, format: baseImage ? "raster" : "svg" })),
      costUsd: 0.0,
    });
  }

  // ===== MODO A: image-to-image sobre la imagen base del MODELO (el lienzo) =====
  // baseImage es la ruta del modelo (/helmets/integral.png) → se lee como archivo local
  if (baseImage) {
    try {
      const strength = KEEP_STRENGTH[keepLevel] ?? 0.45;

      // Si es ruta local (/helmets/...) la leemos del filesystem; si es base64 la usamos directo
      let buf;
      if (String(baseImage).startsWith("http")) {
        // URL de Supabase Storage → fetch → buffer
        const res = await fetch(String(baseImage));
        if (!res.ok) throw new Error(`No se pudo descargar la imagen base: ${res.status}`);
        buf = Buffer.from(await res.arrayBuffer());
      } else if (String(baseImage).startsWith("/")) {
        const fs = await import("fs/promises");
        const path = await import("path");
        const filePath = path.join(process.cwd(), "public", baseImage);
        buf = await fs.readFile(filePath);
      } else {
        const b64 = String(baseImage).includes(",") ? String(baseImage).split(",")[1] : baseImage;
        buf = Buffer.from(b64, "base64");
      }

      // `count` variantes en paralelo (default 1)
      const calls = Array.from({ length: count }).map(() => {
        const fd = new FormData();
        fd.append("image", new Blob([buf], { type: "image/png" }), "base.png");
        fd.append("prompt", finalPrompt);
        fd.append("strength", String(strength));
        // Recraft V4 = modelo mas nuevo / mas fotorrealista. V4 NO acepta el
        // style "realistic_image" de V3, asi que se omite el style a proposito.
        fd.append("model", "recraftv4");
        fd.append("response_format", "url");
        return fetch(I2I_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${apiKey}` },
          body: fd,
        }).then((r) => r.json());
      });

      const results = await Promise.all(calls);
      let variants = results.map((res, i) => ({
        id: i,
        format: "raster",
        url: res?.data?.[0]?.url || res?.image?.url || null,
      }));

      // Vectorización opcional: convierte cada raster a SVG vectorial de calidad.
      // Si el endpoint falla, se conserva el raster original (fallback silencioso).
      if (vectorize) {
        variants = await Promise.all(
          variants.map(async (v) => {
            if (!v.url) return v;
            try {
              const imgRes = await fetch(v.url);
              if (!imgRes.ok) return v;
              const imgBuf = Buffer.from(await imgRes.arrayBuffer());
              const vfd = new FormData();
              vfd.append("image", new Blob([imgBuf], { type: "image/png" }), "raster.png");
              vfd.append("response_format", "url");
              const vr = await fetch(VECTORIZE_URL, {
                method: "POST",
                headers: { Authorization: `Bearer ${apiKey}` },
                body: vfd,
              });
              if (!vr.ok) return v; // fallback raster
              const vjson = await vr.json();
              const svgUrl = vjson?.image?.url || vjson?.data?.[0]?.url || null;
              return svgUrl ? { ...v, format: "svg", url: svgUrl, raster: v.url } : v;
            } catch (e) {
              return v; // fallback raster
            }
          })
        );
      }

      if (!variants.some((v) => v.url)) {
        return NextResponse.json(
          { mode: "error", error: "Recraft i2i no devolvió imágenes", raw: results.slice(0, 1) },
          { status: 502 }
        );
      }
      return NextResponse.json({ mode: "live", source: "image-to-image", strength, variants, costUsd: 0.16 });
    } catch (err) {
      return NextResponse.json({ mode: "error", error: String(err?.message || err) }, { status: 500 });
    }
  }

  // ===== MODO B: text-to-vector (sin base) =====
  try {
    const calls = Array.from({ length: count }).map(() =>
      fetch(VECTOR_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ prompt: finalPrompt, style: "vector_illustration", model: "recraftv3", n: 1 }),
      }).then((r) => r.json())
    );
    const results = await Promise.all(calls);
    const variants = results.map((res, i) => ({ id: i, format: "svg", url: res?.data?.[0]?.url || null }));
    if (!variants.some((v) => v.url)) {
      return NextResponse.json({ mode: "error", error: "Recraft no devolvió imágenes", raw: results.slice(0, 1) }, { status: 502 });
    }
    return NextResponse.json({ mode: "live", source: "text-to-vector", variants, costUsd: 0.32 });
  } catch (err) {
    return NextResponse.json({ mode: "error", error: String(err?.message || err) }, { status: 500 });
  }
}
