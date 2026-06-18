import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

// PASO 1 (dinámico) — Claude Sonnet conduce la entrevista de cascos.
// Después de cada respuesta, genera la SIGUIENTE pregunta múltiple choice,
// relacionada con lo ya elegido, para profundizar. Devuelve JSON.
// Sin key → secuencia estática de fallback.

const MODEL = process.env.PROMPT_MODEL || "claude-sonnet-4-6";

// Fallback estático (sin ANTHROPIC_API_KEY)
// Cada opción describe CÓMO SE VA A VER, no una palabra abstracta.
const FALLBACK = [
  // P1 — Ocasión (reemplaza "uso principal" vago)
  {
    question: "¿Para qué ocasión es este casco?",
    options: [
      "Competencia — necesito número de piloto y colores de equipo",
      "Uso diario — quiero algo que destaque en la calle",
      "Colección / regalo — diseño único, no importa si es práctico",
      "Presentación de marca — el casco representa una empresa o evento",
    ],
  },
  // P2 — Dónde vive el diseño en el casco (composición)
  {
    question: "¿Dónde va a vivir el diseño en el casco?",
    options: [
      "Todo el casco cubierto — sin espacio vacío, el diseño envuelve todo",
      "Solo los laterales — frente y spoiler limpios, arte en los costados",
      "Frente + spoiler — lo que se ve de frente y de atrás, laterales neutros",
      "Un solo lado — diseño asimétrico, diferente de cada ángulo",
    ],
  },
  // P3 — Densidad visual
  {
    question: "¿Qué tan cargado visualmente?",
    options: [
      "Limpio — pocos elementos, mucho espacio, un color dominante y ya",
      "Balanceado — hay detalle pero el casco respira, se ven las formas",
      "All-over — denso, lleno de capas, graffiti o ilustración compleja",
    ],
  },
  // P4 — Protagonista del diseño con sub-descripción visual
  {
    question: "¿Qué elemento tiene que dominar el diseño?",
    options: [
      "Un logo o marca — grande, centrado, que se vea de lejos",
      "Un número — estilo racing, tipografía bold, puede ir en lateral o frente",
      "Una ilustración o gráfico — personaje, animal, abstracción, arte custom",
      "Solo color y forma — sin texto ni logo, puro arte geométrico o de color",
    ],
  },
  // P5 — Relación entre elementos (superposición, jerarquía)
  {
    question: "¿Cómo se relacionan los elementos entre sí?",
    options: [
      "Un elemento encima de todo — el resto es fondo que lo sostiene",
      "Varios elementos al mismo nivel — sin jerarquía, todos compiten igual",
      "Capas superpuestas — profundidad, como si hubiera elementos detrás de otros",
      "Fluye de una zona a otra — el diseño entra por un lado y sale por el otro",
    ],
  },
  // P6 — Color y trazo específico
  {
    question: "¿Cómo son los colores y el trazo?",
    options: [
      "Colores sólidos planos — sin degradado, bordes definidos, estilo gráfico",
      "Degradados suaves — los colores se funden entre sí, sin bordes duros",
      "Trazos finos y precisos — líneas delgadas, detalle técnico, estilo ilustración",
      "Manchas y texturas orgánicas — pinceladas, salpicaduras, estilo mural",
    ],
  },
  // P7 — El visor como ancla (específico del EDGE)
  {
    question: "El visor dorado del casco — ¿cómo lo usamos?",
    options: [
      "Es el ancla — construimos el diseño alrededor del dorado, lo potenciamos",
      "Contraste — usamos colores que choquen con el dorado para tensión visual",
      "Lo ignoramos — el diseño vive en el shell, el visor es solo funcional",
    ],
  },
  // P8 — Paleta reactiva a la referencia
  {
    question: "¿Cómo manejamos el color base?",
    options: [
      "Mantenemos los colores de la referencia que subí — esa es la paleta",
      "Tomamos 1 color de la referencia y lo combinamos con negro o blanco",
      "Paleta nueva — lo que subí es solo inspiración de forma, no de color",
    ],
  },
  // P9 — Escena (fondo dinámico)
  {
    question: "¿Dónde va a vivir esta imagen cuando la veas terminada?",
    options: [
      "Estudio fondo negro — producto puro, sin distracción, para catálogo",
      "Garage / taller — luz cálida, ambiente real, para redes sociales",
      "Pista de carreras — luz de día, contexto de competencia, dinámico",
      "Calle urbana — ciudad de noche, bokeh, estilo editorial",
    ],
  },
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
      system: `Sos un director de arte que entrevista al cliente para diseñar su casco de moto custom. Hacés preguntas de OPCIÓN MÚLTIPLE, UNA a la vez, máximo 9 preguntas en total.

REGLA CENTRAL: Cada opción debe describir CÓMO SE VA A VER el resultado visual — no palabras abstractas como "agresivo" o "minimalista". El cliente tiene que poder imaginarse el casco al leer cada opción.

Orden de preguntas (seguilo):
1. Ocasión del casco (competencia / uso diario / colección / presentación de marca)
2. Dónde vive el diseño (todo el casco / solo laterales / frente+spoiler / un solo lado asimétrico)
3. Densidad visual (limpio con espacio / balanceado / all-over denso)
4. Elemento protagonista (logo grande / número racing / ilustración custom / solo color y forma)
5. Relación entre elementos (uno encima de todo / todos al mismo nivel / capas superpuestas / fluye de una zona a otra)
6. Color y trazo (sólidos planos / degradados suaves / trazos finos precisos / manchas orgánicas)
7. El visor como ancla (construimos alrededor del dorado / contraste con el dorado / lo ignoramos)
8. Paleta (mantenemos la referencia / tomamos 1 color y combinamos / paleta nueva)
9. Escena final (estudio fondo negro / garage luz cálida / pista de día / calle urbana de noche)

MUY IMPORTANTE:
- Si hay imagen de referencia analizada, la PRIMERA pregunta menciona lo que Claude detectó y pregunta cómo usarlo. NO preguntes lo que la referencia ya define.
- El modelo de casco YA fue elegido en el paso anterior — NO lo preguntes.
- Las opciones deben tener 8-15 palabras cada una, describiendo el resultado visual concreto.
- Cuando tengas las 9 respuestas (o antes si ya es suficiente), marcá done: true.
- Adaptá el tono a: ${persona || "cliente"}.

Respondé ÚNICAMENTE con JSON válido, sin markdown:
{"question":"...","options":["...","..."],"done":false}
Cuando done: {"done":true,"brief":{"ocasion":"...","composicion":"...","densidad":"...","protagonista":"...","jerarquia":"...","trazo":"...","visor":"...","paleta":"...","escena":"..."}}`,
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
