// Deterministic mock generators for the simulated pipeline.

const DESIGN_THEMES = [
  { id: 0, name: "Aurora", from: "#0066ff", to: "#00c8ff", layout: "center" },
  { id: 1, name: "Eclipse", from: "#1e3a8a", to: "#3b82f6", layout: "split" },
  { id: 2, name: "Nebula", from: "#0ea5e9", to: "#6366f1", layout: "corner" },
  { id: 3, name: "Tide", from: "#0c4a6e", to: "#22d3ee", layout: "stack" },
];

export function getDesigns(job) {
  // 1 sola variante (no 4): mostramos tantas como imágenes reales haya
  // generado Recraft (designUrls). Por defecto, 1.
  const n = Math.max(1, (job.designUrls || []).length);
  return DESIGN_THEMES.slice(0, n).map((t) => ({
    ...t,
    brand: job.brand || "Tu Marca",
    product: job.product || "Producto",
  }));
}

export function designSvg({ from, to, layout, brand, product, id }) {
  const grad = `g${id}`;
  const title =
    layout === "split" || layout === "stack" ? "start" : "middle";
  const tx = title === "start" ? 28 : 150;
  return `<svg viewBox='0 0 300 220' xmlns='http://www.w3.org/2000/svg'>
    <defs>
      <linearGradient id='${grad}' x1='0' y1='0' x2='1' y2='1'>
        <stop offset='0' stop-color='${from}'/>
        <stop offset='1' stop-color='${to}'/>
      </linearGradient>
    </defs>
    <rect width='300' height='220' rx='14' fill='#070b16'/>
    ${
      layout === "corner"
        ? `<circle cx='250' cy='40' r='70' fill='url(#${grad})' opacity='0.35'/>`
        : layout === "split"
        ? `<rect x='0' y='0' width='120' height='220' fill='url(#${grad})' opacity='0.35'/>`
        : `<circle cx='150' cy='110' r='80' fill='url(#${grad})' opacity='0.28'/>`
    }
    <text x='${tx}' y='${title === "start" ? 60 : 90}' fill='#fff' font-family='Inter,sans-serif' font-size='13' font-weight='800' text-anchor='${title}' letter-spacing='2'>${brand.toUpperCase()}</text>
    <text x='${tx}' y='${title === "start" ? 86 : 116}' fill='${to}' font-family='Inter,sans-serif' font-size='17' font-weight='700' text-anchor='${title}'>${product}</text>
    <rect x='${title === "start" ? 28 : 110}' y='${title === "start" ? 150 : 150}' width='80' height='26' rx='13' fill='url(#${grad})'/>
    <text x='${title === "start" ? 68 : 150}' y='${167}' fill='#fff' font-family='Inter' font-size='10' font-weight='700' text-anchor='middle'>Comprar</text>
  </svg>`;
}

export function getScenes(job) {
  const ch = job.channel || "Instagram";
  return [
    {
      id: 0,
      name: "Estudio minimal",
      mood: "Fondo neutro, luz suave, foco total en el producto.",
      tone: "#0066ff",
    },
    {
      id: 1,
      name: "Atmósfera nocturna",
      mood: "Tonos fríos, reflejos, sensación premium y exclusiva.",
      tone: "#3b82f6",
    },
    {
      id: 2,
      name: `Lifestyle ${ch}`,
      mood: `Contexto real de uso, optimizado para ${ch}.`,
      tone: "#00c8ff",
    },
    {
      id: 3,
      name: "Macro detalle",
      mood: "Acercamiento extremo a textura y material del producto.",
      tone: "#6366f1",
    },
    {
      id: 4,
      name: "Movimiento dinámico",
      mood: "Cámara en movimiento, energía, ritmo para Reels/TikTok.",
      tone: "#22d3ee",
    },
  ];
}
