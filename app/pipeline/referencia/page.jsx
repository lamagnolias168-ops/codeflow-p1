"use client";

import { useState, useEffect } from "react";
import StepShell from "../../_components/StepShell";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import helmets from "../../_lib/helmet-models.json";

const step = getStep("referencia");

export default function Referencia() {
  const { job, update, ready } = useJob();
  const [persona, setPersona] = useState(null);
  const [mode, setMode] = useState(null); // brandbook | reference

  // persona desde la landing (?persona=) o desde el job
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("persona");
    if (p) setPersona(p);
    else if (job.persona) setPersona(job.persona);
  }, [job.persona]);
  const [preview, setPreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [live, setLive] = useState(false);
  const [model, setModel] = useState(null);
  const [keepLevel, setKeepLevel] = useState("medio"); // cuánto del casco original mantener

  if (!ready) return null;

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result;
      setPreview(dataUrl);
      const base64 = String(dataUrl).split(",")[1];
      const mediaType = file.type || "image/png";
      setAnalyzing(true);
      try {
        const r = await fetch("/api/analyze-reference", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, imageBase64: base64, mediaType }),
        });
        const d = await r.json();
        setAnalysis(d.result || null);
        setLive(d.mode === "live");
        // Pre-seleccionar el modelo de casco que Claude detectó en la imagen
        const detectado = d.result?.tipo_casco;
        if (detectado && helmets.models.find((m) => m.id === detectado)) {
          setModel(detectado);
        }
      } catch (err) {
        setAnalysis(null);
      }
      setAnalyzing(false);
    };
    reader.readAsDataURL(file);
  }

  function handleNext() {
    const selectedHelmet = helmets.models.find((m) => m.id === model);
    update({
      persona,
      referenceMode: mode,
      referenceAnalysis: analysis,
      helmetModel: model,
      baseImage: selectedHelmet?.imagen_base || null, // imagen base FIJA del modelo = el lienzo
      referenceImage: preview, // imagen del usuario = solo inspiración artística
      keepLevel,
    });
  }

  const canContinue = !!model; // el modelo de casco es obligatorio; la referencia es opcional

  return (
    <StepShell
      step={step}
      nextHref="/pipeline/entrada"
      nextDisabled={!canContinue}
      onNext={handleNext}
      backHref="/"
    >
      {/* MODO */}
      <div className="mb-6">
        <p className="label-mono mb-3 text-center">¿Cómo querés guiar el diseño?</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <button onClick={() => { setMode("brandbook"); setAnalysis(null); setPreview(null); }}
            className={`glass p-5 text-left transition ${mode === "brandbook" ? "ring-2 ring-sky-400" : "hover:border-white/25"}`}>
            <div className="mb-1 text-2xl">📕</div>
            <p className="font-bold text-white">Brandbook (estricto)</p>
            <p className="mt-1 text-xs text-slate-400">Subís el manual de marca. Paleta, logo y tipografía quedan bloqueados — solo cambia la disposición sobre el casco.</p>
          </button>
          <button onClick={() => { setMode("reference"); setAnalysis(null); setPreview(null); }}
            className={`glass p-5 text-left transition ${mode === "reference" ? "ring-2 ring-sky-400" : "hover:border-white/25"}`}>
            <div className="mb-1 text-2xl">🖼️</div>
            <p className="font-bold text-white">Referencia (libre)</p>
            <p className="mt-1 text-xs text-slate-400">Subís imágenes de inspiración. Claude las usa de guía estética, con libertad para variar.</p>
          </button>
        </div>
      </div>

      {/* SUBIDA + ANÁLISIS */}
      {mode && (
        <div className="mb-6 grid gap-5 lg:grid-cols-2">
          <div className="glass-strong p-5">
            <p className="label-mono mb-3">{mode === "brandbook" ? "Subí tu brandbook" : "Subí tu referencia"}</p>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-white/20 bg-white/[0.03] px-4 py-8 text-center transition hover:border-sky-400/60">
              {preview ? (
                <img src={preview} alt="referencia" className="max-h-40 rounded-lg" />
              ) : (
                <>
                  <span className="mb-2 text-3xl">⬆️</span>
                  <span className="text-sm text-slate-300">Tocá para subir una imagen</span>
                  <span className="mt-1 text-xs text-slate-500">PNG / JPG · imagen chica (&lt;4MB)</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={onFile} />
            </label>
            <p className="mt-2 text-center text-xs text-slate-500">Opcional. Esta imagen es solo <b>inspiración del arte/estilo</b> — la <b>forma</b> del casco la define el modelo que elijas abajo.</p>
          </div>

          <div className="glass p-5">
            <p className="label-mono mb-3">Lo que Claude detectó {live ? "(en vivo)" : ""}</p>
            {analyzing ? (
              <div className="py-8 text-center">
                <div className="mx-auto mb-3 h-10 w-10 rounded-full border-2 border-white/10 animate-spin-slow"
                  style={{ borderTopColor: step.accent, borderRightColor: step.accent }} />
                <p className="font-mono text-xs text-sky-300">Claude leyendo la imagen…</p>
              </div>
            ) : analysis ? (
              <div className="space-y-2 text-sm">
                {analysis.paleta || analysis.paleta_aprox ? (
                  <div className="flex flex-wrap gap-1.5">
                    {(analysis.paleta || analysis.paleta_aprox).map((c, i) => (
                      <span key={i} className="flex items-center gap-1 rounded-md border border-white/10 px-2 py-1 text-xs">
                        <span className="h-3 w-3 rounded-sm" style={{ background: c }} />{c}
                      </span>
                    ))}
                  </div>
                ) : null}
                {analysis.estilo && <p className="text-slate-300"><b>Estilo:</b> {analysis.estilo}</p>}
                {analysis.tipografia && <p className="text-slate-300"><b>Tipografía:</b> {analysis.tipografia}</p>}
                {analysis.elementos_bloqueados && (
                  <p className="text-amber-300"><b>🔒 Bloqueado:</b> {analysis.elementos_bloqueados.join(", ")}</p>
                )}
                {(analysis.recomendacion_disposicion || analysis.recomendacion_diseno) && (
                  <p className="text-slate-400">{analysis.recomendacion_disposicion || analysis.recomendacion_diseno}</p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Subí una imagen y Claude la analiza acá.</p>
            )}
          </div>
        </div>
      )}

      {/* MODELO DE CASCO */}
      <div>
        {preview && (
          <div className="mb-6">
            <p className="label-mono mb-1 text-center">¿Cuánto del casco original querés mantener?</p>
            <p className="mb-3 text-center text-xs text-slate-500">
              Define cuánto se conserva de tu foto: la forma, los colores y la marca, o solo la silueta.
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { id: "alto", t: "Casi todo", d: "Forma + colores + marca. Cambia poco — ideal para variantes sutiles." },
                { id: "medio", t: "La forma", d: "Mantiene la forma del casco, renueva el diseño encima. (recomendado)" },
                { id: "bajo", t: "Solo la silueta", d: "Conserva la forma general, diseño muy distinto." },
              ].map((k) => (
                <button key={k.id} onClick={() => setKeepLevel(k.id)}
                  className={`glass p-4 text-left transition ${keepLevel === k.id ? "ring-2 ring-sky-400" : "hover:border-white/25"}`}>
                  <p className="font-bold text-white">{k.t}</p>
                  <p className="mt-1 text-xs text-slate-400">{k.d}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="label-mono mb-1 text-center">Elegí el modelo base del casco *</p>
        {analysis?.tipo_casco && helmets.models.find((m) => m.id === analysis.tipo_casco) && (
          <p className="mb-3 text-center text-xs text-sky-300">
            ✨ Claude detectó: {helmets.models.find((m) => m.id === analysis.tipo_casco)?.nombre} (pre-seleccionado)
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {helmets.models.map((m) => (
            <button key={m.id} onClick={() => setModel(m.id)}
              className={`glass p-4 text-left transition ${model === m.id ? "ring-2 ring-sky-400 shadow-[0_0_30px_-10px_rgba(0,200,255,0.7)]" : "hover:border-white/25"}`}>
              <p className="font-bold text-white">{m.nombre}</p>
              <p className="mt-1 text-xs text-slate-400">{m.descripcion}</p>
            </button>
          ))}
        </div>
        {!model && <p className="mt-3 text-center text-xs text-slate-500">* Elegí un modelo para continuar.</p>}
      </div>
    </StepShell>
  );
}
