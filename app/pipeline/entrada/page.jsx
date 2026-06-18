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
const PERSONA_HELLO = {
  taller: "el dueño del taller",
  disenador: "el diseñador",
  rider: "el rider",
  marca: "la marca",
};

export default function Entrada() {
  const router = useRouter();
  const { job, update, ready } = useJob();

  const [persona, setPersona] = useState(null);
  const [brand, setBrand] = useState("");
  const [brandLocked, setBrandLocked] = useState(false);
  const [qa, setQa] = useState([]); // [{question, answer}]
  const [current, setCurrent] = useState(null); // {question, options}
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState(false);
  const [done, setDone] = useState(false);
  const [brief, setBrief] = useState(null);

  useEffect(() => {
    // persona ya elegida (landing o paso referencia)
    if (job.persona && PERSONAS.find((x) => x.id === job.persona)) {
      setPersona(job.persona);
      return;
    }
    const p = new URLSearchParams(window.location.search).get("persona");
    if (p && PERSONAS.find((x) => x.id === p)) setPersona(p);
  }, [job.persona]);

  async function fetchNext(nextQa) {
    setLoading(true);
    try {
      const r = await fetch("/api/interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona,
          brand,
          answers: nextQa,
          referenceMode: job.referenceMode,
          referenceAnalysis: job.referenceAnalysis,
          helmetModel: job.helmetModel,
        }),
      });
      const d = await r.json();
      setLive(d.mode === "live");
      if (d.done) {
        setBrief(d.brief || null);
        setCurrent(null);
        setDone(true);
      } else {
        setCurrent({ question: d.question, options: d.options || [] });
      }
    } catch (e) {
      setCurrent({ question: "¿Qué tipo de casco?", options: ["Integral", "Jet", "Off-road"] });
    }
    setLoading(false);
  }

  function startInterview() {
    setBrandLocked(true);
    fetchNext([]);
  }

  function answer(opt) {
    const label = typeof opt === "string" ? opt : opt.label;
    const nextQa = [...qa, { question: current.question, answer: label }];
    setQa(nextQa);
    setCurrent(null);
    fetchNext(nextQa);
  }

  function handleNext() {
    const b = brief || {};
    update({
      persona,
      brand: brand.trim() || "Tu Marca",
      product: `Casco ${b.tipoCasco || ""}`.trim(),
      vibe: [b.acabado, b.estilo, b.paleta].filter(Boolean).join(" · "),
      focus: "ventas",
      channel: b.channel || "Instagram",
      ...b,
      interview: qa,
      startedAt: Date.now(),
    });
    router.push("/pipeline/instruccion");
  }

  if (!ready) return null;

  const summary = [
    persona ? ["Sos", PERSONAS.find((p) => p.id === persona)?.label] : null,
    brand.trim() ? ["Marca", brand.trim()] : null,
    job.helmetModel ? ["Casco base", job.helmetModel] : null,
    job.referenceAnalysis
      ? [
          "Referencia",
          job.referenceMode === "brandbook"
            ? "Brandbook 🔒"
            : job.referenceAnalysis.estilo || "imagen subida",
        ]
      : null,
    ...qa.map((a) => [a.question.replace(/\?$/, ""), a.answer]),
  ].filter(Boolean);

  return (
    <StepShell step={step} onNext={handleNext} nextDisabled={!done} backHref="/pipeline/referencia">
      {/* Personas */}
      <div className="mb-6">
        <p className="label-mono mb-3 text-center">¿Quién sos?</p>
        <div className="flex flex-wrap justify-center gap-2">
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => { setPersona(p.id); setBrandLocked(false); setQa([]); setCurrent(null); setDone(false); }}
              className={`rounded-xl border px-4 py-2.5 text-sm transition ${
                persona === p.id
                  ? "border-sky-400/70 bg-sky-400/10 text-sky-200 shadow-[0_0_20px_-6px_rgba(0,200,255,0.6)]"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
              }`}>
              <span className="mr-1">{p.icon}</span>{p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="glass-strong p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-glow-blue to-glow-sky text-white">◆</div>
            <div>
              <p className="text-sm font-semibold text-white">Asistente Codeflow</p>
              <p className="flex items-center gap-1.5 text-xs text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                {live ? "Claude · en línea" : "en línea"}
              </p>
            </div>
          </div>

          {!persona ? (
            <p className="py-8 text-center text-sm text-slate-500">Elegí arriba quién sos para empezar.</p>
          ) : !brandLocked ? (
            <div>
              <p className="mb-3 text-sm text-slate-300">Hola, {PERSONA_HELLO[persona]}. ¿Cuál es el nombre de la marca?</p>
              <form onSubmit={(e) => { e.preventDefault(); if (brand.trim()) startInterview(); }} className="flex gap-2">
                <input autoFocus value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Ej. XAGA Helmets"
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06]" />
                <button type="submit" className="btn-glow px-5">Empezar</button>
              </form>
            </div>
          ) : loading ? (
            <div className="py-10 text-center">
              <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-white/10 animate-spin-slow"
                style={{ borderTopColor: step.accent, borderRightColor: step.accent }} />
              <p className="font-mono text-xs text-sky-300">{live ? "Claude pensando la próxima pregunta…" : "Cargando…"}</p>
            </div>
          ) : done ? (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
              ✓ Entrevista completa. Continuá al siguiente paso.
            </div>
          ) : current ? (
            <div>
              <p className="mb-4 text-base font-medium text-white">{current.question}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {current.options.map((opt, i) => {
                  const label = typeof opt === "string" ? opt : opt.label;
                  return (
                    <button key={i} onClick={() => answer(opt)}
                      className="rounded-xl border border-white/12 bg-white/[0.03] px-3 py-4 text-sm font-medium text-slate-200 transition hover:border-sky-400/60 hover:bg-sky-400/10 hover:text-sky-200">
                      {label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-center text-xs text-slate-500">Pregunta {qa.length + 1} · {live ? "generada por Claude" : "demo"}</p>
            </div>
          ) : null}
        </div>

        {/* Resumen en vivo */}
        <div className="glass p-5">
          <p className="label-mono mb-4">Tu selección</p>
          {summary.length === 0 ? (
            <p className="text-sm text-slate-500">Acá se arma el brief del casco a medida que avanzás.</p>
          ) : (
            <dl className="space-y-3 text-sm">
              {summary.map(([k, v], i) => (
                <div key={i} className="flex flex-col border-b border-white/5 pb-2">
                  <dt className="text-[11px] uppercase tracking-wider text-slate-500">{k}</dt>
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
