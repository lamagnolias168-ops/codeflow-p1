"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import StepShell from "../../_components/StepShell";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";

const step = getStep("entrada");

const PERSONAS = [
  { id: "taller", label: "Dueño de taller", icon: "🏍️" },
  { id: "disenador", label: "Diseñador", icon: "🎨" },
  { id: "rider", label: "Rider / Piloto", icon: "🪖" },
  { id: "marca", label: "Marca de cascos", icon: "🏁" },
];

// ============================================================
// MOTOR DE FLUJO: cada persona define su recorrido.
// Cada builder recibe las respuestas actuales y devuelve la lista
// de pasos — así puede RAMIFICAR (profundizar) y REFORMULAR la
// pregunta según lo ya elegido.
// type: "choice" (default) | "text"
// ============================================================
const FLOWS = {
  taller: (a) => {
    const steps = [
      { key: "tipoCasco", q: "Para tu taller, ¿qué tipo de casco vas a personalizar?",
        options: ["Integral", "Modular", "Jet", "Off-road", "Cross"] },
    ];
    if (a.tipoCasco === "Off-road" || a.tipoCasco === "Cross") {
      steps.push({ key: "terreno",
        q: `Como elegiste un casco ${a.tipoCasco}, ¿para qué terreno lo preparás?`,
        options: ["Enduro", "Motocross", "Rally / Dakar", "Trail"] });
    }
    steps.push(
      { key: "acabado", q: "¿Qué técnica de acabado dominás en el taller?",
        options: ["Aerografía", "Vinilado", "Pintura a soplete", "Hidroimpresión"] },
      { key: "estilo",
        q: (x) => `Con ${x.acabado || "tu técnica"}, ¿qué estilo te piden más los clientes?`,
        options: ["Racing", "Agresivo", "Retro", "Personalizado a pedido"] },
      { key: "volumen", q: "¿Cuántos cascos personalizás por mes?",
        options: ["1 a 5", "6 a 20", "Más de 20"] },
      { key: "channel", q: "¿Dónde mostrás tu trabajo a los clientes?",
        options: ["Instagram / TikTok", "Catálogo PDF", "Cliente directo"] }
    );
    return steps;
  },

  disenador: (a) => {
    const steps = [
      { key: "tipoCasco", q: "¿Sobre qué tipo de casco vas a trabajar el diseño?",
        options: ["Integral", "Modular", "Jet", "Off-road", "Cross"] },
      { key: "acabado", q: "¿Qué textura querés lograr en el render?",
        options: ["Mate", "Brillante", "Metálico", "Fibra de carbono", "Cromado"] },
    ];
    if (a.acabado === "Fibra de carbono") {
      steps.push({ key: "carbono",
        q: "Elegiste fibra de carbono — ¿carbono real visto o efecto pintado?",
        options: ["Carbono visto (real)", "Efecto pintado"] });
    }
    steps.push(
      { key: "estilo",
        q: (x) => `Con acabado ${x.acabado || ""}, ¿qué dirección estética buscás?`,
        options: ["Minimalista", "Agresivo", "Retro", "Futurista", "Racing"] },
      { key: "paleta", q: "¿Qué paleta de color?",
        options: ["Negro / Gris", "Colores vivos", "Metálicos fríos", "Personalizado"] }
    );
    if (a.paleta === "Personalizado") {
      steps.push({ key: "numColores",
        q: "Paleta personalizada — ¿cuántos colores base manejás?",
        options: ["2 colores", "3 colores", "4 o más"] });
    }
    steps.push(
      { key: "referencia", q: "¿De qué partimos para el diseño?",
        options: ["Guía de marca existente", "Referencia libre", "Desde cero"] },
      { key: "channel", q: "¿Para qué canal es el entregable?",
        options: ["Instagram / TikTok", "Catálogo PDF", "Cliente directo"] }
    );
    return steps;
  },

  rider: (a) => {
    const steps = [
      { key: "disciplina", q: "¿Qué corrés?",
        options: ["Calle", "Pista / Circuito", "Off-road", "Touring"] },
      { key: "tipoCasco",
        q: (x) => `Para ${x.disciplina || "lo que corrés"}, ¿qué casco usás?`,
        options: ["Integral", "Modular", "Jet", "Off-road", "Cross"] },
      { key: "estilo",
        q: (x) => `¿Cómo querés que se vea tu casco ${x.disciplina === "Pista / Circuito" ? "en pista" : "rodando"}?`,
        options: ["Racing", "Agresivo", "Minimalista", "Retro"] },
      { key: "dorsal", q: "¿Querés tu número / dorsal en el casco?",
        options: ["Sí", "No"] },
    ];
    if (a.dorsal === "Sí") {
      steps.push({ key: "numero", type: "text",
        q: "¿Qué número querés?", ph: "Ej. 46" });
    }
    steps.push(
      { key: "paleta", q: "¿Qué paleta de color te representa?",
        options: ["Negro / Gris", "Colores vivos", "Metálicos fríos", "Personalizado"] },
      { key: "channel", q: "¿Dónde lo vas a mostrar?",
        options: ["Instagram / TikTok", "Solo para mí", "Equipo / sponsors"] }
    );
    return steps;
  },

  marca: (a) => {
    const steps = [
      { key: "linea", q: "¿Qué estás lanzando?",
        options: ["Línea nueva", "Restyling de modelo", "Edición limitada"] },
      { key: "tipoCasco",
        q: (x) => `Para tu ${x.linea || "línea"}, ¿qué tipo de casco?`,
        options: ["Integral", "Modular", "Jet", "Off-road", "Cross"] },
      { key: "posicionamiento", q: "¿Cuál es el posicionamiento de la marca?",
        options: ["Premium", "Gama media", "Económico", "Nicho racing"] },
      { key: "estilo",
        q: (x) => `Como marca ${x.posicionamiento || ""}, ¿qué estética buscás?`,
        options: ["Minimalista", "Agresivo", "Futurista", "Racing"] },
      { key: "paleta", q: "¿Qué paleta de marca?",
        options: ["Negro / Gris", "Colores vivos", "Metálicos fríos", "Personalizado"] },
      { key: "variantes", q: "¿Cuántas variantes de color por modelo?",
        options: ["1", "2 a 3", "4 a 6"] },
      { key: "channel", q: "¿Canal principal de lanzamiento?",
        options: ["Instagram / TikTok", "Catálogo PDF", "Tienda / distribuidores"] },
    ];
    return steps;
  },
};

const PERSONA_HELLO = {
  taller: "el dueño del taller",
  disenador: "el diseñador",
  rider: "el rider",
  marca: "la marca",
};

const LABELS = {
  persona: "Sos", brand: "Marca", tipoCasco: "Tipo de casco", terreno: "Terreno",
  acabado: "Acabado", carbono: "Carbono", estilo: "Estilo", paleta: "Paleta",
  numColores: "Colores", referencia: "Punto de partida", disciplina: "Disciplina",
  dorsal: "Dorsal", numero: "Número", posicionamiento: "Posicionamiento",
  linea: "Lanzamiento", variantes: "Variantes", volumen: "Volumen/mes", channel: "Canal",
};

export default function Entrada() {
  const router = useRouter();
  const { update, ready } = useJob();

  const [persona, setPersona] = useState(null);
  const [brand, setBrand] = useState("");
  const [answers, setAnswers] = useState({});
  const [draft, setDraft] = useState("");

  // Preselección de persona desde la landing (?persona=taller)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("persona");
    if (p && FLOWS[p]) setPersona(p);
  }, []);

  if (!ready) return null;

  const personaChosen = !!persona;
  const brandReady = brand.trim().length > 0;
  const steps = persona ? FLOWS[persona](answers) : [];
  const currentStep = steps.find((s) => answers[s.key] === undefined);
  const answeredCount = steps.filter((s) => answers[s.key] !== undefined).length;
  const finished = personaChosen && brandReady && !currentStep && steps.length > 0;

  function pick(key, value) {
    setAnswers((a) => ({ ...a, [key]: value }));
    setDraft("");
  }

  function resetFlow(pid) {
    setPersona(pid);
    setAnswers({});
  }

  function handleNext() {
    update({
      persona,
      brand: brand.trim() || "Tu Marca",
      product: `Casco ${answers.tipoCasco || ""}`.trim(),
      vibe: [answers.acabado, answers.estilo, answers.paleta].filter(Boolean).join(" · "),
      focus: "ventas",
      channel: answers.channel || "Instagram",
      ...answers,
      startedAt: Date.now(),
    });
    router.push("/pipeline/instruccion");
  }

  const qText =
    currentStep &&
    (typeof currentStep.q === "function" ? currentStep.q(answers) : currentStep.q);

  const summary = [
    persona ? ["persona", PERSONAS.find((p) => p.id === persona)?.label] : null,
    brand.trim() ? ["brand", brand.trim()] : null,
    ...steps.map((s) => (answers[s.key] !== undefined ? [s.key, answers[s.key]] : null)),
  ].filter(Boolean);

  return (
    <StepShell step={step} onNext={handleNext} nextDisabled={!finished} backHref="/">
      {/* Personas fijas arriba */}
      <div className="mb-6">
        <p className="label-mono mb-3 text-center">¿Quién sos?</p>
        <div className="flex flex-wrap justify-center gap-2">
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              onClick={() => resetFlow(p.id)}
              className={`rounded-xl border px-4 py-2.5 text-sm transition ${
                persona === p.id
                  ? "border-sky-400/70 bg-sky-400/10 text-sky-200 shadow-[0_0_20px_-6px_rgba(0,200,255,0.6)]"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
              }`}
            >
              <span className="mr-1">{p.icon}</span>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        {/* Ventana única de preguntas (con recorrido por persona) */}
        <div className="glass-strong p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-glow-blue to-glow-sky text-white">◆</div>
            <p className="text-sm text-slate-300">
              {!personaChosen
                ? "Antes de empezar, elegí arriba quién sos."
                : !brandReady
                ? `Hola, ${PERSONA_HELLO[persona]}. ¿Cuál es el nombre de la marca?`
                : finished
                ? "¡Listo! Tengo todo el brief del casco."
                : qText}
            </p>
          </div>

          {!personaChosen ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Seleccioná una opción de arriba para continuar.
            </p>
          ) : !brandReady ? (
            <input
              autoFocus
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Ej. XAGA Helmets"
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06]"
            />
          ) : finished ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
              ✓ Recorrido completo. Continuá al siguiente paso.
            </div>
          ) : currentStep.type === "text" ? (
            <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) pick(currentStep.key, draft.trim()); }} className="flex gap-2">
              <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={currentStep.ph}
                className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06]" />
              <button type="submit" className="btn-glow px-5">OK</button>
            </form>
          ) : (
            <div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {currentStep.options.map((opt) => (
                  <button key={opt} onClick={() => pick(currentStep.key, opt)}
                    className="rounded-xl border border-white/12 bg-white/[0.03] px-3 py-4 text-sm font-medium text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-400/10 hover:text-sky-200">
                    {opt}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-gradient-to-r from-glow-blue to-glow-sky transition-all"
                    style={{ width: `${(answeredCount / steps.length) * 100}%` }} />
                </div>
                <p className="mt-2 text-center text-xs text-slate-500">
                  Etapa {answeredCount + 1} de {steps.length}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Resumen en vivo */}
        <div className="glass p-5">
          <p className="label-mono mb-4">Tu selección</p>
          {summary.length === 0 ? (
            <p className="text-sm text-slate-500">Acá se arma el brief del casco a medida que avanzás.</p>
          ) : (
            <dl className="space-y-3 text-sm">
              {summary.map(([k, v]) => (
                <div key={k} className="flex flex-col border-b border-white/5 pb-2">
                  <dt className="text-[11px] uppercase tracking-wider text-slate-500">{LABELS[k] || k}</dt>
                  <dd className="font-semibold text-slate-100">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </StepShell>
  );
}
