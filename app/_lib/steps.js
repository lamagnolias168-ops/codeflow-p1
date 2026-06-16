export const STEPS = [
  {
    n: 1,
    slug: "entrada",
    code: "01 · ENTRADA",
    title: "La IA consulta al diseñador",
    tool: "Codeflow",
    desc: "Pregunta por gustos, enfoque de ventas y objetivo del diseño. Extrae restricciones de marca antes de generar nada.",
    accent: "#3b82f6",
  },
  {
    n: 2,
    slug: "instruccion",
    code: "02 · CLAUDE · MCP",
    title: "Claude arma la instrucción",
    tool: "Claude MCP",
    desc: "Crea el prompt basado en restricciones legales de IP. Importa imágenes de referencia e incorpora contexto de marca.",
    accent: "#0066ff",
  },
  {
    n: 3,
    slug: "diseno",
    code: "03 · RECRAFT V3",
    title: "Diseño SVG real para Figma e Illustrator",
    tool: "Recraft V3",
    desc: "Única IA que exporta vectores nativos. Tu equipo ya usa Figma e Illustrator — Recraft se integra sin cambiar nada.",
    accent: "#6366f1",
  },
  {
    n: 4,
    slug: "aprobacion",
    code: "04 · HUMANO",
    title: "Diseñador aprueba",
    tool: "Humano",
    desc: "Elige 1 de 4. La IA propone, el humano decide. Sin aprobación, el pipeline no avanza.",
    accent: "#00c8ff",
  },
  {
    n: 5,
    slug: "escena",
    code: "05 · CLAUDE · ESCENA",
    title: "Define la escena",
    tool: "Claude",
    desc: "5 conceptos de locación y mood para Higgsfield, adaptados al producto y al canal de distribución.",
    accent: "#0ea5e9",
  },
  {
    n: 6,
    slug: "video",
    code: "06 · HIGGSFIELD AI",
    title: "Video con identidad 3D que no cambia",
    tool: "Higgsfield",
    desc: "Soul ID escanea el producto una vez — lo inserta en cualquier escena con física real, misma identidad siempre.",
    accent: "#2563eb",
  },
  {
    n: 7,
    slug: "distribucion",
    code: "07 · N8N · DISTRIBUCIÓN",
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
