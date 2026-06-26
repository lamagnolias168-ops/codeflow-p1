import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";

// PASO 1 (dinámico) — Claude Sonnet conduce la entrevista de cascos.
// Después de cada respuesta, genera la SIGUIENTE pregunta múltiple choice,
// relacionada con lo ya elegido, para profundizar. Devuelve JSON.
// Sin key → secuencia estática de fallback.

// Entrevista (preguntas) = Haiku por defecto (rápido/barato). Las tareas
// complejas (instruction, análisis de referencia) usan Sonnet vía sus
// propias variables (PROMPT_MODEL / VISION_MODEL).
const MODEL = process.env.INTERVIEW_MODEL || "claude-haiku-4-5";

// Fallback estático (sin ANTHROPIC_API_KEY)
// Cada opción tiene label (string) y refinements (array de sub-preguntas | null)
const FALLBACK = [
  {
    question: "¿En qué zona del casco explota el diseño con más fuerza?",
    options: [
      {
        label: "La corona — el arte domina la parte superior del casco",
        refinements: null
      },
      {
        label: "La mandíbula y fauces abrazan el mentón y el visor",
        refinements: [
          { key: "boca", question: "¿Cómo está la boca?", options: ["Cerrada — tensión contenida, solo dientes", "Entreabierta — lengua visible, energía a punto de explotar", "Abierta al máximo — garganta expuesta, fuego o vacío negro adentro"] },
          { key: "angulo", question: "¿Desde qué ángulo ataca?", options: ["De frente — simétrica, ataca al que mira", "Desde abajo — emerge del cuello del piloto", "Torcida — asimétrica, movimiento lateral"] },
          { key: "visor", question: "¿Qué pasa con el visor dorado?", options: ["Lo abraza — el visor es lo que la boca está cerrando", "Lo enmarca — escamas suben y bordean el visor", "Separado — fauces en mentonera, visor en su mundo"] },
          { key: "contenido", question: "¿Qué sale de la boca?", options: ["Fuego — llamas que se dispersan hacia los laterales", "Lengua — detalle reptil, sutil y amenazante", "Vacío negro — el interior es oscuridad total", "Nada — la boca es la forma, sin relleno"] },
          { key: "simetria", question: "¿Es simétrica o asimétrica?", options: ["Simétrica — igual en ambos lados de la mentonera", "Asimétrica — más peso a un lado, sensación de movimiento"] }
        ]
      },
      {
        label: "Los laterales — el cuerpo del animal corre de frente a spoiler",
        refinements: [
          { key: "direccion", question: "¿En qué dirección corre el cuerpo?", options: ["De frente hacia atrás — avanza con el casco", "De atrás hacia adelante — ataca al frente"] },
          { key: "postura", question: "¿Qué postura tiene el cuerpo?", options: ["Enrollado — espiral alrededor del casco", "En vuelo — alas abiertas, cuerpo extendido", "Reptando — pegado a la superficie, escamas planas"] },
          { key: "visibilidad", question: "¿Se ve completo o fragmentado?", options: ["Completo — cabeza, cuerpo y cola en el lateral", "Fragmentado — solo escamas y partes del cuerpo"] },
          { key: "simetria_lat", question: "¿Mismo diseño en ambos lados?", options: ["Sí — espejo perfecto", "No — diferente historia en cada lado"] },
          { key: "detalle", question: "¿Nivel de detalle en las escamas?", options: ["Altísimo — cada escama definida, estilo ilustración técnica", "Medio — masa de escamas con zonas de detalle", "Bajo — silueta del cuerpo sin escamas individuales"] }
        ]
      },
      {
        label: "Simétrico — mismo peso visual en todos los ángulos del casco",
        refinements: null
      }
    ]
  },
  {
    question: "¿Qué elemento ancla el diseño cuando mirás el casco de frente?",
    options: [
      {
        label: "El ojo del animal — grande, mirándote directo desde el centro",
        refinements: [
          { key: "ojo_tipo", question: "¿Qué tipo de ojo?", options: ["Ojo abierto con pupila vertical tipo reptil", "Ojo entrecerrado — amenaza contenida", "Ojo con llama en el iris — fuego interior"] },
          { key: "ojo_tamaño", question: "¿Qué tan grande?", options: ["Ocupa la mitad del frente — no se puede ignorar", "Mediano — convive con otros elementos", "Pequeño — hay que buscarlo, detalle secreto"] },
          { key: "ojo_color", question: "¿Color del iris?", options: ["Dorado — conecta con los contornos de la referencia", "Rojo — punto de calor en un esquema oscuro", "Blanco con pupila negra — contraste máximo"] },
          { key: "ojo_posicion", question: "¿Dónde está el ojo?", options: ["Centro del frente — entre las dos ventilaciones", "Lateral — el ojo mira de perfil", "Partido — un ojo en cada lateral, mirando en direcciones opuestas"] },
          { key: "ojo_contorno", question: "¿El ojo tiene contorno propio?", options: ["Sí — línea dorada gruesa que lo define", "No — el ojo emerge de las escamas sin separación"] }
        ]
      },
      {
        label: "El logo integrado en la piel del animal — como grabado en las escamas",
        refinements: [
          { key: "logo_tamaño", question: "¿Tamaño del logo?", options: ["Discreto — hay que buscarlo entre las escamas", "Mediano — se ve pero no grita", "Grande — primer elemento visible al mirar de frente"] },
          { key: "logo_integracion", question: "¿Cómo se integra en la textura?", options: ["Grabado — como si lo tallaran en la piel", "Sobre las escamas — flota encima del animal", "Las escamas forman la letra — el animal ES el logo"] },
          { key: "logo_color", question: "¿Color del logo vs el animal?", options: ["Mismo dorado — casi invisible, hay que buscarlo", "Blanco roto — contraste suave", "Rojo — punto de color que rompe el esquema"] },
          { key: "logo_posicion", question: "¿Dónde está el logo en el casco?", options: ["Frente centrado — en la mentonera o entre ventilaciones", "Lateral izquierdo — a la altura del oído", "Spoiler trasero — lo ves cuando el piloto se va"] },
          { key: "logo_contorno", question: "¿El logo tiene contorno propio?", options: ["Sí — línea fina que lo separa del animal", "No — solo existe dentro de la textura, sin borde"] }
        ]
      },
      {
        label: "Una ilustración custom — personaje, criatura o gráfico que domina el frente",
        refinements: null
      },
      {
        label: "Solo color y geometría — sin representación figurativa, puro arte abstracto",
        refinements: null
      }
    ]
  },
  {
    question: "¿Cómo se distribuye la energía visual en el resto del casco?",
    options: [
      {
        label: "Todo igual — misma intensidad en todos los ángulos",
        refinements: null
      },
      {
        label: "Frente intenso, laterales calmos pero conectados al diseño principal",
        refinements: [
          { key: "transicion", question: "¿Cómo transiciona frente→lateral?", options: ["Corte duro — cambio abrupto de intensidad", "Degradado — el arte se disuelve gradualmente", "Línea conductora — un trazo fino conecta ambas zonas"] },
          { key: "contenido_lat", question: "¿Qué hay en los laterales?", options: ["Escamas sueltas — fragmentos del animal dispersos", "Solo el color base — vacío con textura sutil", "Detalles pequeños — elementos secundarios del diseño"] },
          { key: "spoiler", question: "¿Qué hay en el spoiler trasero?", options: ["Cola del animal saliendo por atrás", "Logo solo, sin el animal", "Vacío — el arte termina antes del spoiler"] },
          { key: "corona", question: "¿Qué hay en la parte superior (corona)?", options: ["Escamas densas cubriendo toda la corona", "Solo el color base — el animal no llega arriba", "Transición — pocas escamas dispersas en degradado"] },
          { key: "vacios", question: "¿Hay zonas completamente vacías?", options: ["Sí — el color base respira en puntos estratégicos", "No — arte en cada centímetro del shell"] }
        ]
      },
      {
        label: "Laterales intensos, frente limpio — el arte vive en los costados",
        refinements: null
      },
      {
        label: "Asimétrico — cada ángulo cuenta una historia diferente",
        refinements: null
      }
    ]
  },
  {
    question: "¿Cómo son el trazo y la técnica del arte?",
    options: [
      {
        label: "Aerosol y manchas — bordes que se funden, volumen dramático, estilo mural callejero",
        refinements: [
          { key: "aerosol_borde", question: "¿Qué tan definidos son los bordes?", options: ["Muy difusos — el arte se evapora en los bordes", "Semi-definidos — hay forma pero con halo suave", "Borde nítido con halo difuso — lo mejor de los dos"] },
          { key: "aerosol_capa", question: "¿Cuántas capas de color se superponen?", options: ["Una capa principal — limpio, directo", "Dos o tres capas — profundidad pero controlada", "Múltiples capas — efecto de profundidad máxima"] },
          { key: "aerosol_fondo", question: "¿Cómo es el fondo debajo del aerosol?", options: ["Negro liso — el aerosol emerge de la oscuridad", "Negro con textura sutil — no completamente vacío", "Degradado oscuro — del negro al gris carbón"] },
          { key: "aerosol_color", question: "¿Cuántos colores tiene el aerosol?", options: ["Monocromático dorado sobre negro — pureza", "Dos colores — dorado y un acento de contraste", "Tres colores — paleta completa de la referencia"] },
          { key: "aerosol_salpicado", question: "¿Hay salpicaduras o goteos?", options: ["Sí — detalles de spray real, gotas y líneas finas", "No — el aerosol es controlado, sin accidentes"] }
        ]
      },
      {
        label: "Líneas finas y precisas — cada detalle definido, estilo ilustración técnica",
        refinements: null
      },
      {
        label: "Colores sólidos planos — sin degradado, bordes duros, estilo gráfico vectorial",
        refinements: null
      },
      {
        label: "Degradados suaves — los colores se funden entre sí, sin línea de separación",
        refinements: null
      }
    ]
  },
  {
    question: "¿Cómo manejamos la paleta de color?",
    options: [
      {
        label: "Mantenemos la paleta exacta de la referencia — esos colores y ningún otro",
        refinements: [
          { key: "paleta_dominante", question: "¿Qué color domina más espacio en el casco?", options: ["El negro — el color claro es solo el detalle", "El color claro de la referencia — el negro es el fondo", "Mitad y mitad — equilibrio"] },
          { key: "paleta_acento", question: "¿Hay un color de acento que rompa?", options: ["Sí — un punto de color que no estaba en la referencia", "No — solo los colores exactos de la referencia"] },
          { key: "paleta_metalico", question: "¿Los colores van en acabado metálico o mate?", options: ["Metálico — brilla, cambia con la luz", "Mate — absorbe la luz, sin reflejo", "Combinado — unas zonas metálicas, otras mate"] },
          { key: "paleta_negro", question: "¿El negro base es liso o con textura?", options: ["Liso — negro puro sin textura", "Con textura sutil de carbono o escamas en el fondo"] },
          { key: "paleta_borde", question: "¿Los elementos tienen contorno de otro color?", options: ["Sí contorno dorado — conecta con los contornos de la referencia", "Sí contorno blanco — contraste frío", "Sin contorno — los elementos van directo sobre el fondo"] }
        ]
      },
      {
        label: "Tomamos 1 color de la referencia y lo combinamos con negro puro",
        refinements: null
      },
      {
        label: "Paleta nueva — la referencia inspiró la forma pero no el color",
        refinements: null
      }
    ]
  },
  {
    question: "¿Dónde va a vivir esta imagen cuando la veas terminada?",
    options: [
      {
        label: "Estudio fondo negro — producto puro, sin distracción, para catálogo o tienda",
        refinements: null
      },
      {
        label: "Garage / taller — luz cálida, ambiente real, para redes sociales",
        refinements: [
          { key: "garage_luz", question: "¿Qué tipo de luz en el garage?", options: ["Luz de neón azul/violeta — ambiente oscuro underground", "Luz cálida de bombilla — workshop artesanal", "Luz mixta — neón + luz natural por una ventana"] },
          { key: "garage_fondo", question: "¿Qué se ve en el fondo?", options: ["Herramientas colgadas en la pared", "Moto completa desenfocada atrás", "Pared de ladrillos — conecta con el mural de la referencia"] },
          { key: "garage_angulo", question: "¿Ángulo del casco?", options: ["Three-quarter front — el ángulo clásico de producto", "Lateral puro — se ve el perfil completo", "Ligeramente desde abajo — perspectiva de poder"] }
        ]
      },
      {
        label: "Pista de carreras — luz de día, contexto de competencia, dinámico",
        refinements: null
      },
      {
        label: "Calle urbana — ciudad de noche, bokeh, estilo editorial",
        refinements: null
      }
    ]
  }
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
      system: `Sos un director de arte que entrevista al cliente para diseñar su casco de moto custom. Hacés preguntas de OPCIÓN MÚLTIPLE, UNA a la vez, máximo 6 preguntas principales en total.

REGLA CENTRAL: Cada opción debe describir CÓMO SE VA A VER el resultado visual — no palabras abstractas como "agresivo" o "minimalista". El cliente tiene que poder imaginarse el casco al leer cada opción.

Orden de preguntas (seguilo):
1. Zona del casco donde explota el diseño (corona / mandíbula y fauces / laterales / simétrico)
2. Elemento ancla visto de frente (ojo del animal / logo integrado en escamas / ilustración custom / solo color y geometría)
3. Distribución de energía visual (todo igual / frente intenso laterales calmos / laterales intensos frente limpio / asimétrico)
4. Trazo y técnica del arte (aerosol y manchas / líneas finas y precisas / colores sólidos planos / degradados suaves)
5. Paleta de color (paleta exacta de la referencia / 1 color de referencia + negro / paleta nueva)
6. Escena final donde vive la imagen (estudio fondo negro / garage taller / pista de carreras / calle urbana)

MUY IMPORTANTE:
- Si hay imagen de referencia analizada, la PRIMERA pregunta menciona lo que Claude detectó y pregunta cómo usarlo. NO preguntes lo que la referencia ya define.
- El modelo de casco YA fue elegido en el paso anterior — NO lo preguntes.
- Las opciones deben tener 8-20 palabras cada una, describiendo el resultado visual concreto.
- Cuando tengas las 6 respuestas (o antes si ya es suficiente), marcá done: true.
- Adaptá el tono a: ${persona || "cliente"}.

ESTRUCTURA DE OPCIONES CON SUB-PREGUNTAS:
Algunas opciones tienen sub-preguntas de refinamiento. Cuando una opción requiere más detalle, incluí refinements en esa opción. Las opciones sin sub-preguntas llevan refinements: null.

Respondé ÚNICAMENTE con JSON válido, sin markdown:
{"question":"...","options":[{"label":"...","refinements":null},{"label":"...","refinements":[{"key":"...","question":"...","options":["...","..."]}]}],"done":false}
Cuando done: {"done":true,"brief":{"zona":"...","ancla":"...","energia":"...","trazo":"...","paleta":"...","escena":"..."}}`,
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
