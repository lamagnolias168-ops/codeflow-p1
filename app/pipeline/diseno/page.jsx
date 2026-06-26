"use client";

import { useState } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import helmets from "../../_lib/helmet-models.json";

const step = getStep("diseno");

// Ajustes rápidos de refinamiento. Cada uno concatena su texto al prompt.
const QUICK_ADJUSTS = [
  { id: "saturado", label: "Más saturado / colores más intensos", text: "colores más saturados e intensos, mayor vibración cromática" },
  { id: "limpio", label: "Menos elementos / más limpio", text: "diseño más limpio y minimalista, menos elementos, más espacio negativo" },
  { id: "centrado", label: "Diseño más centrado al frente", text: "el diseño principal centrado al frente del casco, composición simétrica" },
  { id: "oscuro", label: "Paleta a tonos más oscuros", text: "paleta de colores más oscuros, tonos profundos y elegantes" },
];

// Devuelve la URL del casco del MODELO (el lienzo). NO la convertimos a base64
// en el navegador: la mandamos como URL y el SERVIDOR la descarga (sin CORS y
// sin demora). Así siempre es image-to-image rápido (~7s, entra en el timeout),
// no el text-to-vector lento (~11s) que rompía la generación.
function resolveModelBaseUrl(helmetModel) {
  const m = helmets.models.find((x) => x.id === helmetModel);
  if (!m?.imagen_base) return null;
  return m.imagen_base.startsWith("http")
    ? m.imagen_base
    : (typeof window !== "undefined" ? window.location.origin : "") + m.imagen_base;
}

export default function Diseno() {
  const { job, update, ready } = useJob();
  const [phase, setPhase] = useState("processing"); // processing | ready
  const [generating, setGenerating] = useState(false); // re-generación sobre la imagen existente
  const [live, setLive] = useState(false);
  const [versions, setVersions] = useState([]); // historial: [{ url, feedback }]
  const [active, setActive] = useState(0); // índice de la versión visible
  const [freeText, setFreeText] = useState("");
  const [error, setError] = useState(null);

  // Genera 1 imagen. extraFeedback (opcional) se concatena al prompt del job.
  async function generateOne(extraFeedback) {
    const fullPrompt = extraFeedback
      ? `${job.prompt} | Ajuste solicitado: ${extraFeedback}`
      : job.prompt;
    // Lienzo del image-to-image: si el usuario subió su propia foto de casco
    // (referenceImage), ESA es la base → el diseño se aplica sobre SU casco real
    // (forma + ángulo exactos). Si no subió nada, se usa la plantilla del modelo.
    const canvas = job.referenceImage || resolveModelBaseUrl(job.helmetModel);
    const r = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: fullPrompt,
        baseImage: canvas, // forma = la foto subida por el usuario, o la plantilla del modelo
        keepLevel: job.keepLevel,
        count: 1,
        // vectorize se hace al APROBAR, no acá: vectorizar inline (+8s) excede
        // el timeout de 10s de la función serverless y rompe la generación.
        vectorize: false,
      }),
    });
    const d = await r.json();
    const url = d?.variants?.find((v) => v.url)?.url || null;
    return { mode: d.mode, url };
  }

  // Generación inicial (la dispara Processing al terminar la animación)
  async function generateInitial() {
    setError(null);
    try {
      const { mode, url } = await generateOne(null);
      if (mode === "live" && url) {
        setLive(true);
        const v = [{ url, feedback: "Versión inicial" }];
        setVersions(v);
        setActive(0);
        update({ designUrls: [url] });
      } else {
        setError("Recraft no devolvió una imagen. Reintentá el ajuste o seguí en modo demo.");
      }
    } catch (e) {
      setError("No se pudo generar la imagen.");
    }
    setPhase("ready");
  }

  // Re-genera con un ajuste sin cambiar de paso ni desmontar la pantalla
  async function refine(feedback) {
    if (!feedback || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const { mode, url } = await generateOne(feedback);
      if (mode === "live" && url) {
        setLive(true);
        setVersions((prev) => {
          const next = [...prev, { url, feedback }];
          setActive(next.length - 1);
          return next;
        });
        update({ designUrls: [url] });
      } else {
        setError("No se pudo aplicar el ajuste. Probá con otra indicación.");
      }
    } catch (e) {
      setError("Fallo al regenerar.");
    }
    setGenerating(false);
    setFreeText("");
  }

  function selectVersion(i) {
    setActive(i);
    const v = versions[i];
    if (v?.url) update({ designUrls: [v.url] });
  }

  if (!ready) return null;

  const current = versions[active] || null;
  const canContinue = phase === "ready" && !!current?.url;

  return (
    <StepShell
      step={step}
      nextHref="/pipeline/aprobacion"
      nextDisabled={!canContinue}
      backHref="/pipeline/instruccion"
      onNext={() => current?.url && update({ designUrls: [current.url] })}
    >
      {phase === "processing" ? (
        <Processing
          accent={step.accent}
          duration={3000}
          steps={[
            "Enviando el prompt a Recraft V3…",
            "Aplicando el diseño sobre el casco…",
            "Renderizando con realismo…",
            "Preparando tu diseño…",
          ]}
          onDone={generateInitial}
        />
      ) : (
        <div className="mx-auto max-w-3xl">
          <p className="mb-5 text-center text-sm text-slate-400">
            {live ? "Recraft V3 generó" : "Modo demo —"}{" "}
            <span className="font-semibold text-sky-300">tu diseño</span>. Ajustalo acá hasta que te
            convenza.
          </p>

          {/* Imagen grande */}
          <div className="glass overflow-hidden p-3">
            <div className="relative">
              {current?.url ? (
                <img
                  src={current.url}
                  alt="Diseño generado"
                  className={`w-full rounded-xl transition-opacity ${generating ? "opacity-40" : "opacity-100"}`}
                />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl bg-white/5 text-sm text-slate-500">
                  Sin imagen disponible
                </div>
              )}
              {generating && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className="h-12 w-12 animate-spin-slow rounded-full border-2 border-white/10"
                    style={{ borderTopColor: step.accent, borderRightColor: step.accent }}
                  />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between px-2 py-3">
              <span className="text-sm font-semibold text-white">
                Versión {active + 1} · {current?.feedback || "—"}
              </span>
              <span className="chip">{live ? "imagen real" : "demo"}</span>
            </div>
          </div>

          {error && <p className="mt-3 text-center text-sm text-amber-400">{error}</p>}

          {/* Historial de versiones */}
          {versions.length > 1 && (
            <div className="mt-5">
              <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Versiones</p>
              <div className="flex flex-wrap gap-2">
                {versions.map((v, i) => (
                  <button
                    key={i}
                    onClick={() => selectVersion(i)}
                    className={`chip ${i === active ? "ring-1 ring-sky-400 text-sky-300" : "glass-hover"}`}
                    title={v.feedback}
                  >
                    v{i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Refinamiento */}
          <div className="glass mt-6 p-5">
            <p className="mb-4 text-sm font-semibold text-white">¿Qué querés ajustar?</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {QUICK_ADJUSTS.map((a) => (
                <button
                  key={a.id}
                  disabled={generating}
                  onClick={() => refine(a.text)}
                  className="glass-hover rounded-xl px-4 py-3 text-left text-sm text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div className="mt-4 flex gap-2">
              <input
                type="text"
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && refine(freeText.trim())}
                placeholder="Describí qué cambiar…"
                disabled={generating}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none disabled:opacity-40"
              />
              <button
                disabled={generating || !freeText.trim()}
                onClick={() => refine(freeText.trim())}
                className="btn-glow disabled:cursor-not-allowed disabled:opacity-40"
              >
                Aplicar
              </button>
            </div>
            {generating && (
              <p className="mt-3 text-center text-xs text-sky-300">Regenerando con tu ajuste…</p>
            )}
          </div>
        </div>
      )}
    </StepShell>
  );
}
