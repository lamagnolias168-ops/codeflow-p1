"use client";

import { useState } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import { getDesigns, designSvg } from "../../_lib/mocks";

const step = getStep("diseno");

export default function Diseno() {
  const { job, update, ready } = useJob();
  const [done, setDone] = useState(false);
  const [live, setLive] = useState(false);
  const [urls, setUrls] = useState([]); // imágenes reales de Recraft

  async function generate() {
    try {
      const r = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: job.prompt,
          baseImage: job.baseImage,
          keepLevel: job.keepLevel,
        }),
      });
      const d = await r.json();
      if (d.mode === "live" && d.variants?.some((v) => v.url)) {
        setLive(true);
        setUrls(d.variants.map((v) => v.url));
        update({ designUrls: d.variants.map((v) => v.url) });
      }
    } catch (e) {}
    setDone(true);
  }

  if (!ready) return null;
  const designs = getDesigns(job);

  return (
    <StepShell step={step} nextHref="/pipeline/aprobacion" nextDisabled={!done} backHref="/pipeline/instruccion">
      {!done ? (
        <Processing
          accent={step.accent}
          duration={3000}
          steps={[
            "Enviando el prompt a Recraft V3…",
            "Generando trazos vectoriales nativos…",
            "Renderizando 4 variantes SVG…",
            "Validando integración con Figma…",
          ]}
          onDone={generate}
        />
      ) : (
        <div>
          <p className="mb-5 text-center text-sm text-slate-400">
            {live ? "Recraft V3 generó" : "Modo demo —"}{" "}
            <span className="font-semibold text-sky-300">4 variantes</span>. Elegís en el siguiente paso.
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            {designs.map((d, i) => (
              <div key={d.id} className="glass glass-hover overflow-hidden p-3">
                {live && urls[i] ? (
                  <img src={urls[i]} alt={`Variante ${i + 1}`} className="w-full rounded-xl" />
                ) : (
                  <div className="overflow-hidden rounded-xl" dangerouslySetInnerHTML={{ __html: designSvg(d) }} />
                )}
                <div className="flex items-center justify-between px-2 py-3">
                  <span className="text-sm font-semibold text-white">Variante {d.id + 1} · {d.name}</span>
                  <span className="chip">SVG</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </StepShell>
  );
}
