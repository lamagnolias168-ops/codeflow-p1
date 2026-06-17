import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

// Lee una imagen de referencia / brandbook con Claude (visión) y devuelve
// un JSON con la guía de diseño. Dos modos:
//   - "brandbook"  → estricto: extrae elementos BLOQUEADOS (paleta, logo, tipografía)
//   - "reference"  → libre: usa la imagen como inspiración estética
//
// Body: { mode, imageUrl } o { mode, imageBase64, mediaType }
// mediaType: "image/png" | "image/jpeg" | "image/webp"

const MODEL = process.env.VISION_MODEL || "claude-sonnet-4-6";

const TIPO_HINT = `Además, mirá el casco de la imagen y detectá su TIPO. Devolvé "tipo_casco" con EXACTAMENTE uno de estos ids: "integral" (full-face cerrado), "modular" (con mentonera abatible/bisagra), "jet" (abierto sin mentonera), "offroad" (cross con visera/peak y sin pantalla), "cross" (enduro con peak Y pantalla). Si no hay casco visible, poné "tipo_casco":"". También detectá si hay un logo/marca de casco visible y describilo en "marca_detectada", y el color/tipo de visor en "visor".`;

const SYS = {
  brandbook: `Sos un director de arte analizando un BRANDBOOK / manual de marca para diseñar un casco de moto.
Extraé los elementos que NO se pueden alterar ni un 1%: paleta de colores exacta (en HEX), logo, tipografía, y las reglas de marca.
El diseño del casco solo podrá CAMBIAR LA DISPOSICIÓN de esos elementos sobre la superficie (cómo se aplican/colocan), nunca los elementos en sí.
${TIPO_HINT}
Respondé SOLO con JSON válido, sin markdown:
{"modo":"brandbook","paleta":["#......"],"tipografia":"...","logo":"descripción breve","elementos_bloqueados":["..."],"reglas":["..."],"recomendacion_disposicion":"...","tipo_casco":"integral","marca_detectada":"...","visor":"..."}`,
  reference: `Sos un director de arte analizando imágenes de REFERENCIA / inspiración para diseñar un casco de moto.
Describí el estilo, mood, paleta aproximada, texturas y elementos visuales que se pueden tomar como inspiración (NO son reglas estrictas, se pueden variar).
${TIPO_HINT}
Respondé SOLO con JSON válido, sin markdown:
{"modo":"reference","estilo":"...","mood":"...","paleta_aprox":["#......"],"texturas":["..."],"elementos_inspiracion":["..."],"recomendacion_diseno":"...","tipo_casco":"integral","marca_detectada":"...","visor":"..."}`,
};

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const mode = body.mode === "brandbook" ? "brandbook" : "reference";
  const { imageUrl, imageBase64, mediaType = "image/png" } = body;

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      mode: "simulated",
      result:
        mode === "brandbook"
          ? { modo: "brandbook", paleta: ["#0a0a0a", "#c0392b"], tipografia: "sans bold", logo: "(demo)", elementos_bloqueados: ["paleta", "logo"], reglas: ["no alterar colores"], recomendacion_disposicion: "logo centrado en el shell" }
          : { modo: "reference", estilo: "racing agresivo", mood: "energético", paleta_aprox: ["#1e3a8a", "#f59e0b"], texturas: ["carbono"], elementos_inspiracion: ["líneas dinámicas"], recomendacion_diseno: "usar líneas diagonales" },
    });
  }

  if (!imageUrl && !imageBase64) {
    return NextResponse.json({ error: "Falta imageUrl o imageBase64" }, { status: 400 });
  }

  const imageBlock = imageUrl
    ? { type: "image", source: { type: "url", url: imageUrl } }
    : { type: "image", source: { type: "base64", media_type: mediaType, data: imageBase64 } };

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYS[mode],
      messages: [
        {
          role: "user",
          content: [
            imageBlock,
            { type: "text", text: "Analizá esta referencia y devolvé el JSON pedido." },
          ],
        },
      ],
    });

    let text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    text = text.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```$/, "").trim();
    const match = text.match(/\{[\s\S]*\}/);
    const result = JSON.parse(match ? match[0] : text);

    return NextResponse.json({ mode: "live", result });
  } catch (err) {
    return NextResponse.json({ mode: "error", error: String(err?.message || err) }, { status: 500 });
  }
}
