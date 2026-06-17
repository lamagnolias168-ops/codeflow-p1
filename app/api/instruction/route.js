import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import helmets from "../../_lib/helmet-models.json";

// PASO 3 — DEFINICIÓN DEL DISEÑO (capa anterior).
// Solo: estilo + paleta + motivo + forma del casco. El estilo se toma de la
// REFERENCIA (visión) si existe; si no, de la entrevista.
// NO incluye realismo (cámara/luz) ni fondo — eso es POSTERIOR, atado a la escena.

const PROMPT_MODEL = process.env.PROMPT_MODEL || "claude-sonnet-4-6";

// Geometría del casco: la forma DEBE ser exacta + zonas que no se tocan
function helmetLayer(helmetModel, analysis) {
  const m = (helmets.models || []).find((x) => x.id === helmetModel);
  if (!m) return "";
  const pm = m.prompt_maestro || {};
  // Especificos detectados en la imagen (visor, marca/logos) que NO se tocan
  const specifics = [];
  if (analysis?.visor) specifics.push(`visor: ${analysis.visor}`);
  if (analysis?.marca_detectada) specifics.push(`logos/marca: ${analysis.marca_detectada}`);
  const noTocarExtra = specifics.length ? ` Además, conservar idénticos: ${specifics.join("; ")}.` : "";
  return `FORMA/SUJETO: ${pm.forma || "mantener la forma exacta del casco " + m.nombre}
HACER: ${pm.hacer || "aplicar el diseño en " + m.superficies_disenables.join(", ")}
NO TOCAR: ${pm.no_tocar || m.zonas_no_tocar.join(", ")}.${noTocarExtra}
Forma de referencia: ${m.prompt_base}.`;
}

// El ESTILO sale de la referencia si existe (visión), si no de la entrevista.
function styleLayer(brief, referenceMode, analysis) {
  if (analysis) {
    if (referenceMode === "brandbook") {
      const paleta = (analysis.paleta || []).join(", ");
      const bloq = (analysis.elementos_bloqueados || []).join(", ");
      return `ESTILO Y MARCA (de la referencia, ESTRICTO — no alterar): paleta exacta [${paleta}], tipografía "${analysis.tipografia || ""}", logo: ${analysis.logo || ""}. Bloqueado: ${bloq}. Solo cambia la disposición sobre el casco.`;
    }
    const paleta = (analysis.paleta_aprox || []).join(", ");
    return `ESTILO (detectado de la imagen de referencia): ${analysis.estilo || ""}, mood ${analysis.mood || ""}, paleta [${paleta}]. Inspiración base del diseño. ${analysis.recomendacion_diseno || ""}`;
  }
  // sin referencia: el estilo viene de la entrevista
  return `ESTILO (de la entrevista): ${brief.estilo || "—"}, paleta ${brief.paleta || "—"}, acabado ${brief.acabado || "—"}.`;
}

function localPrompt(brief = {}) {
  return `Diseño gráfico para casco de ${brief.brand || "[marca]"}. Motivo: ${brief.vibe || "premium, contemporáneo"}.`;
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const brief = body.brief || {};
  const helmet = helmetLayer(body.helmetModel, body.referenceAnalysis);
  const style = styleLayer(brief, body.referenceMode, body.referenceAnalysis);
  const interview = Array.isArray(body.interview) && body.interview.length
    ? "Respuestas de la entrevista:\n" + body.interview.map((a) => `- ${a.question} → ${a.answer}`).join("\n")
    : "";
  const guides = [helmet, style, interview].filter(Boolean).join("\n");

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    const prompt = `${localPrompt(brief)}\n\n${guides}`.trim();
    return NextResponse.json({ mode: "simulated", prompt });
  }

  try {
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create({
      model: PROMPT_MODEL,
      max_tokens: 900,
      system:
        "Sos un director de arte de cascos de moto. Generá el prompt del DISEÑO (el arte/librea sobre el casco): estilo, paleta, motivo y composición, respetando la forma del casco y las zonas que no se tocan. Si hay estilo detectado de una imagen de referencia, PRIORIZALO. NO incluyas cámara, lente, iluminación ni fondo — eso se define después en la escena. Devolvé SOLO el prompt del diseño en inglés, sin preámbulo. Máximo 8 líneas.",
      messages: [
        {
          role: "user",
          content: `Marca: ${brief.brand || "—"}
Motivo/cliente: ${brief.vibe || "—"}
Detalle especial: ${brief.extra || "—"}

${guides}

Generá el prompt del DISEÑO (solo el arte sobre el casco, sin foto ni fondo).`,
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
    const prompt = `${localPrompt(brief)}\n\n${guides}`.trim();
    return NextResponse.json({ mode: "error", error: String(err?.message || err), prompt }, { status: 200 });
  }
}
