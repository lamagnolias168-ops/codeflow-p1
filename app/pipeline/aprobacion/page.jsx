"use client";

import { useState, useEffect } from "react";
import StepShell from "../../_components/StepShell";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import { getDesigns, designSvg } from "../../_lib/mocks";
import helmets from "../../_lib/helmet-models.json";

const step = getStep("aprobacion");

// URL del casco del MODELO (el lienzo). Se manda como URL; el servidor la
// descarga (sin CORS, sin demora) → image-to-image rápido y coherente con
// lo aprobado. NO la imagen del usuario (esa es solo inspiración).
function resolveModelBaseUrl(helmetModel) {
  const m = helmets.models.find((x) => x.id === helmetModel);
  if (!m?.imagen_base) return null;
  return m.imagen_base.startsWith("http")
    ? m.imagen_base
    : (typeof window !== "undefined" ? window.location.origin : "") + m.imagen_base;
}

const FEEDBACK_CHIPS = [
  "Más oscuro",
  "Más claro",
  "Logo más grande",
  "Más minimalista",
  "Más agresivo",
  "Más colores",
  "Menos colores",
  "Acabado más metálico",
  "Más contraste",
  "Composición más centrada",
];

export default function Aprobacion() {
  const { job, update, ready } = useJob();
  const [selected, setSelected] = useState(null);
  const [chips, setChips] = useState([]);
  const [text, setText] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [refined, setRefined] = useState(null); // {url} o null
  const [round, setRound] = useState(0);
  const [vectorizing, setVectorizing] = useState(false);
  const [vector, setVector] = useState(null); // {svgUrl} | {error} | null
  const [generatingCopy, setGeneratingCopy] = useState(false);
  const [copies, setCopies] = useState(null); // [{label, text, hashtags}]
  const [copiedIdx, setCopiedIdx] = useState(null);

  // Con 1 sola variante, saltamos el paso "elegir base" (no hay nada que elegir):
  // el usuario ya eligió su diseño en /diseno.
  useEffect(() => {
    if (ready && selected === null && (job.designUrls?.length || 0) === 1) {
      setSelected(0);
    }
  }, [ready, job.designUrls, selected]);

  if (!ready) return null;
  const designs = getDesigns(job);

  function toggleChip(c) {
    setChips((arr) => (arr.includes(c) ? arr.filter((x) => x !== c) : [...arr, c]));
  }

  async function regenerate() {
    setRegenerating(true);
    const ajustes = [...chips, text].filter(Boolean).join(", ");
    const basePrompt = job.prompt || "";
    try {
      // Lienzo = imagen del MODELO (el casco), no la referencia del usuario.
      const modelBase = resolveModelBaseUrl(job.helmetModel);
      const r = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: `${basePrompt}\nAjustes solicitados: ${ajustes}`,
          baseImage: modelBase,
          keepLevel: job.keepLevel,
          count: 1,
        }),
      });
      const d = await r.json();
      const url = d?.variants?.find((v) => v.url)?.url || null;
      setRefined({ url, live: d.mode === "live" });
    } catch (e) {
      setRefined({ url: null, live: false });
    }
    setRound((n) => n + 1);
    setRegenerating(false);
  }

  // URL del raster aprobado (refinado si existe, si no la base elegida).
  const approvedRaster = refined?.url || job.designUrls?.[selected] || null;

  // La vectorización (~10.8s) corre en una Supabase Edge Function, NO en Vercel:
  // en Vercel Hobby el límite de 10s la cortaría. La URL es configurable por env;
  // por defecto apunta a la function ya deployada.
  const VECTORIZE_ENDPOINT =
    process.env.NEXT_PUBLIC_VECTORIZE_URL ||
    "https://jsfxjqrruwndvzgzqfna.supabase.co/functions/v1/vectorize-helmet";

  async function generateCopy() {
    setGeneratingCopy(true);
    setCopies(null);
    try {
      const r = await fetch("/api/copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          helmetModel: job.helmetModel,
          brand: job.brand || job.referenceDescription,
          style: job.style,
          colors: job.colors,
          canal: job.canal,
          product: job.product,
        }),
      });
      const d = await r.json();
      if (d?.copies?.length) setCopies(d.copies);
    } catch (e) {
      setCopies([{ label: "Error", text: "No se pudo generar el copy.", hashtags: "" }]);
    }
    setGeneratingCopy(false);
  }

  function copyToClipboard(text, hashtags, idx) {
    navigator.clipboard.writeText(`${text}\n\n${hashtags}`);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  }

  async function vectorize() {
    if (!approvedRaster) return;
    setVectorizing(true);
    setVector(null);
    try {
      const r = await fetch(VECTORIZE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: approvedRaster }),
      });
      const d = await r.json();
      if (d?.svgUrl) {
        setVector({ svgUrl: d.svgUrl });
        update({ designSvg: d.svgUrl });
      } else {
        // Sin key (simulado) o fallo controlado: dejamos el raster como entregable.
        setVector({
          error:
            d?.mode === "simulated"
              ? "Modo demo — con RECRAFT_API_KEY se genera el SVG real. El raster queda como entregable."
              : d?.error || "No se pudo vectorizar. El raster queda como entregable.",
        });
      }
    } catch (e) {
      setVector({ error: "No se pudo vectorizar. El raster queda como entregable." });
    }
    setVectorizing(false);
  }

  function approve() {
    update({
      selectedDesign: selected,
      finalImage: refined?.url || job.designUrls?.[selected] || null,
      feedback: [...chips, text].filter(Boolean),
    });
  }

  const baseImg = (id) =>
    job.designUrls?.[id] ? (
      <img src={job.designUrls[id]} alt={`Variante ${id + 1}`} className="w-full rounded-xl" />
    ) : (
      <div className="overflow-hidden rounded-xl" dangerouslySetInnerHTML={{ __html: designSvg(designs[id]) }} />
    );

  // ----- ETAPA A: elegir base -----
  if (selected === null) {
    return (
      <StepShell step={step} nextHref="/pipeline/escena" nextDisabled backHref="/pipeline/diseno">
        <p className="mb-6 text-center text-sm text-slate-400">
          La IA propone, vos decidís. Elegí la base que más te gusta — después la refinamos.
        </p>
        <div className="grid gap-5 sm:grid-cols-2">
          {designs.map((d) => (
            <button key={d.id} onClick={() => setSelected(d.id)}
              className="glass glass-hover overflow-hidden p-3 text-left">
              {baseImg(d.id)}
              <div className="flex items-center justify-between px-2 py-3">
                <span className="text-sm font-semibold text-white">Variante {d.id + 1} · {d.name}</span>
                <span className="text-xs text-slate-500">Elegir →</span>
              </div>
            </button>
          ))}
        </div>
      </StepShell>
    );
  }

  // ----- ETAPA B: feedback loop -----
  return (
    <StepShell
      step={step}
      nextHref="/pipeline/escena"
      nextDisabled={false}
      nextLabel="Aprobar imagen final"
      onNext={approve}
      backHref="/pipeline/diseno"
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* imagen (base o refinada) */}
        <div className="glass-strong p-3">
          <div className="relative">
            {regenerating ? (
              <div className="flex aspect-square items-center justify-center rounded-xl bg-black/40">
                <div className="text-center">
                  <div className="mx-auto mb-3 h-12 w-12 rounded-full border-2 border-white/10 animate-spin-slow"
                    style={{ borderTopColor: step.accent, borderRightColor: step.accent }} />
                  <p className="font-mono text-xs text-sky-300">Recraft regenerando…</p>
                </div>
              </div>
            ) : refined ? (
              refined.url ? (
                <img src={refined.url} alt="Refinada" className="w-full rounded-xl" />
              ) : (
                <div>
                  {baseImg(selected)}
                  <p className="mt-2 rounded-lg bg-amber-400/10 px-3 py-2 text-center text-xs text-amber-300">
                    Modo demo — con RECRAFT_API_KEY la imagen se regenera de verdad con tus ajustes
                  </p>
                </div>
              )
            ) : (
              baseImg(selected)
            )}
          </div>
          <div className="flex items-center justify-between px-2 py-3">
            <span className="text-sm font-semibold text-white">
              {refined ? `Versión refinada (ronda ${round})` : `Base · Variante ${selected + 1}`}
            </span>
            <button onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:text-slate-300">
              ← cambiar base
            </button>
          </div>
        </div>

        {/* formulario de feedback */}
        <div className="glass p-5">
          <p className="label-mono mb-3">¿Qué ajustás?</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {FEEDBACK_CHIPS.map((c) => (
              <button key={c} onClick={() => toggleChip(c)}
                className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                  chips.includes(c)
                    ? "border-sky-400/70 bg-sky-400/10 text-sky-200"
                    : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25"
                }`}>
                {c}
              </button>
            ))}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ajustes en tus palabras… (ej. que el visor sea espejado)"
            rows={3}
            className="mb-4 w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06]"
          />
          <button
            onClick={regenerate}
            disabled={regenerating || (chips.length === 0 && !text.trim())}
            className={`btn-glow w-full ${regenerating || (chips.length === 0 && !text.trim()) ? "opacity-40" : ""}`}
          >
            {regenerating ? "Regenerando…" : "🔄 Regenerar con ajustes"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-500">
            Cuando estés conforme, tocá "Aprobar imagen final" abajo.
          </p>

          {/* ----- Vectorización para producción (raster → SVG) ----- */}
          <div className="mt-5 border-t border-white/10 pt-5">
            <p className="label-mono mb-2">Producción</p>
            <p className="mb-3 text-xs text-slate-400">
              Convertí el diseño aprobado en un SVG vectorial, listo para impresión y troquelado.
            </p>

            {vectorizing ? (
              <div className="flex items-center justify-center gap-3 rounded-xl bg-black/40 px-4 py-4">
                <div
                  className="h-6 w-6 rounded-full border-2 border-white/10 animate-spin-slow"
                  style={{ borderTopColor: step.accent, borderRightColor: step.accent }}
                />
                <span className="font-mono text-xs text-sky-300">Vectorizando… (~8s)</span>
              </div>
            ) : (
              <button
                onClick={vectorize}
                disabled={!approvedRaster}
                className={`btn-glow w-full ${!approvedRaster ? "opacity-40" : ""}`}
              >
                🔷 Vectorizar para producción (SVG)
              </button>
            )}

            {vector?.svgUrl && (
              <div className="mt-4">
                <div className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-2">
                  <img src={vector.svgUrl} alt="Diseño vectorizado (SVG)" className="w-full rounded-lg" />
                </div>
                <a
                  href={vector.svgUrl}
                  download="diseno-produccion.svg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 block w-full rounded-xl border border-emerald-400/40 bg-emerald-400/10 px-4 py-2.5 text-center text-sm font-semibold text-emerald-200 transition hover:bg-emerald-400/20"
                >
                  ⬇ Descargar SVG
                </a>
                <p className="mt-2 text-center text-xs text-emerald-300/70">SVG guardado en el proyecto.</p>
              </div>
            )}

            {vector?.error && (
              <div className="mt-3">
                <p className="rounded-lg bg-amber-400/10 px-3 py-2 text-center text-xs text-amber-300">
                  {vector.error}
                </p>
                {approvedRaster && (
                  <a
                    href={approvedRaster}
                    download="diseno.png"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block w-full rounded-xl border border-sky-400/40 bg-sky-400/10 px-4 py-2.5 text-center text-sm font-semibold text-sky-200 transition hover:bg-sky-400/20"
                  >
                    ⬇ Descargar imagen (PNG)
                  </a>
                )}
              </div>
            )}

          </div>

          {/* ----- Copy para LinkedIn / Instagram ----- */}
          <div className="mt-5 border-t border-white/10 pt-5">
            <p className="label-mono mb-2">Copy para redes</p>
            <p className="mb-3 text-xs text-slate-400">
              3 versiones listas para LinkedIn e Instagram — técnica, lifestyle y proceso IA.
            </p>
            {generatingCopy ? (
              <div className="flex items-center justify-center gap-3 rounded-xl bg-black/40 px-4 py-4">
                <div
                  className="h-6 w-6 rounded-full border-2 border-white/10 animate-spin-slow"
                  style={{ borderTopColor: step.accent, borderRightColor: step.accent }}
                />
                <span className="font-mono text-xs text-sky-300">Generando copies…</span>
              </div>
            ) : (
              <button
                onClick={generateCopy}
                className="btn-glow w-full"
              >
                ✍️ Generar 3 copies para redes
              </button>
            )}
            {copies && (
              <div className="mt-4 space-y-3">
                {copies.map((c, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                    <p className="mb-1 text-[11px] font-semibold uppercase tracking-widest text-sky-400">{c.label}</p>
                    <p className="mb-2 text-sm text-white leading-relaxed">{c.text}</p>
                    <p className="mb-3 text-xs text-slate-500">{c.hashtags}</p>
                    <button
                      onClick={() => copyToClipboard(c.text, c.hashtags, i)}
                      className="rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10 transition"
                    >
                      {copiedIdx === i ? "✓ Copiado" : "Copiar"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </StepShell>
  );
}
