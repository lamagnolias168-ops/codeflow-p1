"use client";

import { useState, useEffect } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";

const step = getStep("instruccion");

export default function Instruccion() {
  const { job, update, ready } = useJob();
  const [done, setDone] = useState(false);
  const [live, setLive] = useState(false);
  const calling = useState(false);

  async function generate() {
    try {
      const r = await fetch("/api/instruction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brief: {
            brand: job.brand,
            product: job.product,
            focus: job.focus,
            vibe: job.vibe,
            channel: job.channel,
            tipoCasco: job.tipoCasco,
            acabado: job.acabado,
            estilo: job.estilo,
            paleta: job.paleta,
          },
          referenceMode: job.referenceMode,
          referenceAnalysis: job.referenceAnalysis,
          helmetModel: job.helmetModel,
          interview: job.interview,
          keepLevel: job.keepLevel,
        }),
      });
      const d = await r.json();
      update({ prompt: d.prompt });
      setLive(d.mode === "live");
    } catch (e) {
      update({
        prompt: `Diseño vectorial para ${job.brand || "[marca]"} — ${job.product || "[producto]"}.`,
      });
    }
    setDone(true);
  }

  if (!ready) return null;

  return (
    <StepShell step={step} nextHref="/pipeline/diseno" nextDisabled={!done} backHref="/pipeline/referencia">
      {!done ? (
        <Processing
          accent={step.accent}
          duration={2200}
          steps={[
            "Leyendo el brief del cliente…",
            "Aplicando reglas de IP y marca…",
            "Redactando el prompt para Recraft V3…",
            "Validando integración con Figma…",
          ]}
          onDone={generate}
        />
      ) : (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="glass-strong p-6">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-base">🧠</span>
              <span className="text-sm font-semibold text-sky-300">
                Prompt generado {live ? "por Claude" : "(modo demo)"}
              </span>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-xs leading-relaxed text-slate-300">
              {job.prompt}
            </pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="chip">Figma plugin</span>
            <span className="chip">SVG nativo</span>
            <span className="chip">Brand guard</span>
          </div>
        </div>
      )}
    </StepShell>
  );
}
