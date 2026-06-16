import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

// PASO 1 (dinámico) — Claude Sonnet conduce la entrevista de cascos.
// Después de cada respuesta, genera la SIGUIENTE pregunta múltiple choice,
// relacionada con lo ya elegido, para profundizar. Devuelve JSON.
// Sin key → secuencia estática de fallback.

const MODEL = process.env.PROMPT_MODEL || "claude-sonnet-4-6";

// Fallback estático (sin ANTHROPIC_API_KEY)
const FALLBACK = [
  { question: "¿Qué tipo de casco vas a diseñar?", options: ["Integral", "Modular", "Jet", "Off-road", "Cross"] },
  { question: "¿Cuál es el uso principal?", options: ["Calle", "Pista / Racing", "Off-road", "Colección"] },
  { question: "¿Qué acabado o textura querés?", options: ["Mate", "Brillante", "Metálico", "Fibra de carbono", "Cromado"] },
  { question: "¿Qué estilo visual buscás?", options: ["Minimalista", "Agresivo", "Retro", "Futurista", "Racing"] },
  { question: "¿Qué paleta de color?", options: ["Negro / Gris", "Colores vivos", "Metálicos fríos", "Personalizado"] },
  { question: "¿Dónde lo vas a publicar?", options: ["Instagram / TikTok", "Catálogo PDF", "Tienda", "Cliente directo"] },
];

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const { persona = "", brand = "", answers = [], referenceMode = null, referenceAnalysis = null, helmetModel = null } = body;

  const apiKey = process.env.ANTHROPIC_API_KEY;

  // ---- Sin key: secuencia estática ----
  if (!apiKey) {
    const i = answers.length;
    if (i >= FALLBACK.length) {
      return NextResponse.json({ mode: "simulated", done: true, brief: briefFrom(answers) });
    }
    return NextResponse.json({ mode: "simulated", done: false, ...FALLBACK[i] });
  }

  // ---- Con key: Claude Sonnet genera la próxima pregunta ----
  try {
    const client = new Anthropic({ apiKey });
    const historial = answers
      .map((a, n) => `${n + 1}. ${a.question} → ${a.answer}`)
      .join("\n") || "(todavía no respondió nada)";

    // Contexto de referencia ya capturado (para que las preguntas se adapten)
    let contextoRef = "(sin referencia subida)";
    if (referenceAnalysis) {
      if (referenceMode === "brandbook") {
        contextoRef = `BRANDBOOK YA ANALIZADO (no vuelvas a preguntar esto, ya está definido y BLOQUEADO): paleta ${(referenceAnalysis.paleta || []).join(", ")}, tipografía ${referenceAnalysis.tipografia || ""}, logo ${referenceAnalysis.logo || ""}. Reglas: ${(referenceAnalysis.reglas || []).join("; ")}.`;
      } else {
        contextoRef = `REFERENCIA DE INSPIRACIÓN ya subida: estilo ${referenceAnalysis.estilo || ""}, mood ${referenceAnalysis.mood || ""}, paleta aprox ${(referenceAnalysis.paleta_aprox || []).join(", ")}. Podés preguntar si quiere mantener o variar esto.`;
      }
    }
    const contextoCasco = helmetModel ? `Modelo de casco elegido: ${helmetModel}.` : "";

    const response = await client.messages.create({
      model: MODEL,
      max_tokens: 600,
      system: `Sos un entrevistador experto en diseño de cascos de moto custom. Tu trabajo es armar un brief de diseño haciendo preguntas de OPCIÓN MÚLTIPLE, UNA a la vez.

Reglas:
- Cada pregunta debe PROFUNDIZAR y RELACIONARSE con lo que la persona ya respondió (ej. si eligió "Off-road", preguntá por el terreno; si eligió "Fibra de carbono", preguntá si es real o efecto pintado).
- Cubrí progresivamente: tipo de casco, uso, acabado/textura, estilo, paleta de color, un detalle especial (visor, logo, gráficos, número), y canal de publicación.
- MUY IMPORTANTE: si ya hay una referencia/brandbook analizado, tu PRIMERA pregunta DEBE mencionar explícitamente lo que se detectó en la imagen (ej. "Vi que tu referencia es estilo graffiti neón con amarillo dominante — ¿querés mantener esa intensidad o bajarla un poco?"). NO preguntes lo que la referencia ya define (si ya hay paleta, no preguntes el color — preguntá cómo aplicarla). Cada pregunta debe sentirse conectada a la imagen.
- Hacé entre 5 y 8 preguntas en total. Cuando ya tengas suficiente para un brief sólido, marcá "done": true.
- Las opciones deben ser 3 a 5, cortas (1-3 palabras).
- Adaptá el lenguaje a la persona (${persona || "cliente"}).

Respondé ÚNICAMENTE con un objeto JSON válido, sin texto extra ni markdown, con esta forma:
{"question":"...","options":["...","..."],"done":false}
Cuando done sea true: {"done":true,"brief":{"tipoCasco":"...","uso":"...","acabado":"...","estilo":"...","paleta":"...","extra":"...","channel":"..."}}`,
      messages: [
        {
          role: "user",
          content: `Persona: ${persona}
Marca: ${brand}
${contextoRef}
${contextoCasco}
Respuestas hasta ahora:
${historial}

Generá la próxima pregunta (adaptada a la referencia), o marcá done si ya alcanza.`,
        },
      ],
    });

    let text = response.content.filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    // limpiar posibles fences
    text = text.replace(/^```json\s*/i, "").replace(/^```\s*/, "").replace(/```$/, "").trim();
    const match = text.match(/\{[\s\S]*\}/);
    const data = JSON.parse(match ? match[0] : text);

    return NextResponse.json({ mode: "live", ...data });
  } catch (err) {
    // si Claude falla, caemos al estático
    const i = answers.length;
    if (i >= FALLBACK.length) {
      return NextResponse.json({ mode: "error-fallback", done: true, brief: briefFrom(answers) });
    }
    return NextResponse.json({ mode: "error-fallback", done: false, ...FALLBACK[i] });
  }
}

function briefFrom(answers = []) {
  const get = (kw) => answers.find((a) => a.question.toLowerCase().includes(kw))?.answer || "";
  return {
    tipoCasco: get("tipo"),
    uso: get("uso"),
    acabado: get("acabado") || get("textura"),
    estilo: get("estilo"),
    paleta: get("paleta") || get("color"),
    channel: get("public") || get("dónde") || get("donde"),
  };
}
