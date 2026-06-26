export const STEPS = [
  {
    n: 1,
    slug: "referencia",
    code: "01 · REFERENCIA",
    title: "Subí tu referencia o brandbook",
    tool: "Visión",
    desc: "Claude lee tu brandbook o imágenes de referencia y define las reglas de diseño. Elegís el modelo base del casco.",
    accent: "#0ea5e9",
  },
  {
    n: 2,
    slug: "piezas",
    code: "02 · SAM · PIEZAS",
    title: "Definí qué se protege",
    tool: "SAM",
    desc: "Hacés clic en logo, visor y vents — SAM los recorta. Quedan bloqueados: el diseño solo toca la carcasa.",
    accent: "#10b981",
  },
  {
    n: 3,
    slug: "entrada",
    code: "03 · ENTREVISTA",
    title: "La IA consulta al diseñador",
    tool: "Codeflow",
    desc: "Claude entrevista al cliente — adaptando las preguntas a la referencia ya subida — para completar el brief.",
    accent: "#3b82f6",
  },
  {
    n: 4,
    slug: "instruccion",
    code: "04 · CLAUDE · MCP",
    title: "Claude arma la instrucción",
    tool: "Claude MCP",
    desc: "Crea el prompt basado en restricciones legales de IP, la marca bloqueada y la geometría del casco elegido.",
    accent: "#0066ff",
  },
  {
    n: 5,
    slug: "diseno",
    code: "05 · RECRAFT V3",
    title: "Diseño SVG real para Figma e Illustrator",
    tool: "Recraft V3",
    desc: "Única IA que exporta vectores nativos. Tu equipo ya usa Figma e Illustrator — Recraft se integra sin cambiar nada.",
    accent: "#6366f1",
  },
  {
    n: 6,
    slug: "aprobacion",
    code: "06 · HUMANO",
    title: "Diseñador aprueba y refina",
    tool: "Humano",
    desc: "Elegís base, das feedback, se regenera. La IA propone, el humano decide. Sin aprobación, el pipeline no avanza.",
    accent: "#00c8ff",
  },
  {
    n: 7,
    slug: "escena",
    code: "07 · CLAUDE · ESCENA",
    title: "Define la escena",
    tool: "Claude",
    desc: "5 conceptos de locación y mood para Higgsfield, adaptados al producto y al canal de distribución.",
    accent: "#0ea5e9",
  },
  {
    n: 8,
    slug: "video",
    code: "08 · HIGGSFIELD AI",
    title: "Video con identidad 3D que no cambia",
    tool: "Higgsfield",
    desc: "Soul ID escanea el producto una vez — lo inserta en cualquier escena con física real, misma identidad siempre.",
    accent: "#2563eb",
  },
  {
    n: 9,
    slug: "distribucion",
    code: "09 · N8N · DISTRIBUCIÓN",
    title: "Entrega en todos los canales",
    tool: "N8N",
    desc: "Redes sociales, catálogos PDF y fichas técnicas. Una sola orden entrega a todos los canales.",
    accent: "#22d3ee",
  },
];

export const STEP_ORDER = STEPS.map((s) => s.slug);

export function nextSlug(slug) {
  const i = STEP_ORDER.indexOf(slug);
  if (i === -1 || i === STEP_ORDER.length - 1) return "resultado";
  return STEP_ORDER[i + 1];
}

export function prevSlug(slug) {
  const i = STEP_ORDER.indexOf(slug);
  if (i <= 0) return null;
  return STEP_ORDER[i - 1];
}

export function getStep(slug) {
  return STEPS.find((s) => s.slug === slug);
}
