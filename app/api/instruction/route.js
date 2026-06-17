import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import refs from "../../_lib/references.json";
import helmets from "../../_lib/helmet-models.json";

// Geometría del casco elegido + reglas de referencia (brandbook/libre)
function helmetLayer(helmetModel) {
  const m = (helmets.models || []).find((x) => x.id === helmetModel);
  if (!m) return "";
  const rasgos = (m.rasgos_clave || []).join("; ");
  return `Modelo de casco: ${m.nombre}. SILUETA OBLIGATORIA (la forma DEBE ser exactamente esta): ${m.prompt_base}. Rasgos distintivos que SÍ o SÍ deben verse: ${rasgos}. Superficies diseñables: ${m.superficies_disenables.join(", ")}. NO modificar: ${m.zonas_no_tocar.join(", ")}.`;
}

function referenceLayer(mode, analysis) {
  if (!analysis) return "";
  if (mode === "brandbook") {
    const paleta = (analysis.paleta || []).join(", ");
    const bloq = (analysis.elementos_bloqueados || []).join(", ");
    return `REGLAS DE MARCA ESTRICTAS (no alterar ni 1%): paleta exacta [${paleta}], tipografía "${analysis.tipografia || ""}", logo: ${analysis.logo || ""}. Elementos bloqueados: ${bloq}. Solo se puede cambiar la disposición sobre el casco. ${analysis.recomendacion_disposicion || ""}`;
  }
  const paleta = (analysis.paleta_aprox || []).join(", ");
  return `Inspiración de referencia (flexible): estilo ${analysis.estilo || ""}, mood ${analysis.mood || ""}, paleta aprox [${paleta}]. ${analysis.recomendacion_diseno || ""}`;
}

// PASO 2 — Claude arma el prompt de diseño + inyecta la biblioteca ultra-realista.
// Sin key → prompt construido localmente. Con key → Claude lo redacta.
// En AMBOS casos se le agrega el "realism layer" de references.json para que
// Recraft genere fotos realistas, no render genérico.

const PROMPT_MODEL = process.env.PROMPT_MODEL || "claude-sonnet-4-6";

function stripAccents(s = "") {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Capa de realismo — basada en investigación verificada (jun 2026).
// Principio #1: lenguaje positivo de cámara/luz/imperfección (Flux ignora negativos).
// Lo más alto-impacto: cámara+lente real, luz direccional con nombre, imperfecciones explícitas.
function realismLayer(brief = {}) {
  const acabadoKey = Object.keys(refs.finish_textures || {}).find(
    (k) => stripAccents(k).toLowerCase() === stripAccents(brief.acabado || "").toLowerCase()
  );
  const texture = acabadoKey ? refs.finish_textures[acabadoKey] : "";

  return [
    texture && `Material/textura: ${texture}.`,
    "Cámara: shot on Sony A7 IV, 50mm f/1.8 lens, shallow depth of field, soft bokeh background.",
    "Luz: soft directional window light or warm work-lamp from one side, subtle warm color cast — NOT flat omnidirectional 'good lighting' (eso delata la IA).",
    "Realismo fotográfico: subtle film grain, faint chromatic aberration at high-contrast edges, gentle vignette, real surface micro-scratches and authentic reflections, Kodak Portra 400 color science, candid editorial product photography — looks photographed, not rendered.",
    "EVITAR en el resultado: perfect, flawless, pristine, plastic, waxy, glossy artificial glow, CGI, 3D render, cartoon, oversaturated.",
  ]
    .filter(Boolean)
    .join("\n");
}

function localPrompt(brief = {}) {
  const focus =
    brief.focus === "ventas"
      ? "maximizar conversión a venta"
      : brief.focus === "branding"
      ? "reforzar identidad de marca"
      : "lanzamiento de producto";
  return `Diseño de casco para ${brief.brand || "[marca]"} — ${
    brief.product || "casco custom"
  }.
Objetivo: ${focus}.
Mood: ${brief.vibe || "premium, contemporáneo"}.
Canal: ${brief.channel || "Instagram"}.`;
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const brief = body.brief || {};
  const realism = realismLayer(brief);
  const helmet = helmetLayer(body.helmetModel);
  const reference = referenceLayer(body.referenceMode, body.referenceAnalysis);
  const guides = [helmet, reference].filter(Boolean).join("\n");

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const prompt = `${localPrompt(brief)}\n\n${guides}\n\n${realism}`.trim();
    return NextResponse.json({ mode: "simulated", prompt });
  }

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: PROMPT_MODEL,
      max_tokens: 1024,
      system:
        "Sos un director de arte especializado en cascos de moto. Convertí el brief en un prompt de diseño claro para un generador de imágenes (Recraft V3). Sé específico en composición, paleta, tipografía y mood. IMPORTANTE: integrá la 'capa de realismo' que te paso para que la imagen parezca una foto real de redes sociales, no un render. Devolvé SOLO el prompt final en inglés, sin preámbulo. Máximo 10 líneas.",
      messages: [
        {
          role: "user",
          content: `Brief del cliente:
Marca: ${brief.brand || "—"}
Producto: ${brief.product || "—"}
Tipo de casco: ${brief.tipoCasco || "—"}
Acabado: ${brief.acabado || "—"}
Estilo: ${brief.estilo || "—"}
Paleta: ${brief.paleta || "—"}
Canal: ${brief.channel || "—"}

Geometría del casco y reglas de referencia (RESPETALAS):
${guides}

Capa de realismo (integrala al prompt):
${realism}

Generá el prompt final para Recraft.`,
        },
      ],
    });

    const prompt = response.content
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("")
      .trim();

    return NextResponse.json({ mode: "live", prompt });
  } catch (err) {
    const prompt = `${localPrompt(brief)}\n\n${guides}\n\n${realism}`.trim();
    return NextResponse.json({ mode: "error", error: String(err?.message || err), prompt }, { status: 200 });
  }
}
