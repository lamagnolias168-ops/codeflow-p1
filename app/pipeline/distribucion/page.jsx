"use client";

import { useState } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";

const step = getStep("distribucion");

const CHANNELS = [
  {
    icon: "📱",
    name: "Redes Sociales",
    formats: "MP4 + JPG",
    detail: "Instagram · TikTok · Reels",
    tone: "#00c8ff",
  },
  {
    icon: "📄",
    name: "Catálogos PDF",
    formats: "PDF",
    detail: "Renders de 4 ángulos con ficha",
    tone: "#3b82f6",
  },
  {
    icon: "📊",
    name: "Fichas Técnicas",
    formats: "PDF / Excel",
    detail: "Listas para distribuidores",
    tone: "#22d3ee",
  },
];

export default function Distribucion() {
  const { ready } = useJob();
  const [done, setDone] = useState(false);
  if (!ready) return null;

  return (
    <StepShell
      step={step}
      nextHref="/pipeline/resultado"
      nextDisabled={!done}
      nextLabel="Ver resultado final"
      backHref="/pipeline/video"
    >
      {!done ? (
        <Processing
          accent={step.accent}
          steps={[
            "Empaquetando assets por canal…",
            "Generando renders de catálogo…",
            "Creando fichas técnicas…",
            "Disparando workflow N8N…",
          ]}
          onDone={() => setDone(true)}
        />
      ) : (
        <div>
          <p className="mb-6 text-center text-sm text-slate-400">
            Una sola orden entregó los assets a{" "}
            <span className="font-semibold text-sky-300">3 canales</span>.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            {CHANNELS.map((c) => (
              <div key={c.name} className="glass glass-hover p-5">
                <div
                  className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl text-xl"
                  style={{ background: `${c.tone}22` }}
                >
                  {c.icon}
                </div>
                <h3 className="font-bold text-white">{c.name}</h3>
                <p className="mt-1 text-xs text-slate-400">{c.detail}</p>
                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-sky-400">
                    {c.formats}
                  </span>
                  <button className="text-xs font-semibold text-sky-300 hover:text-sky-200">
                    Descargar ↓
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="glass mt-5 flex items-center gap-3 p-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-400/15 text-emerald-300">
              ✓
            </span>
            <p className="text-sm text-slate-300">
              Workflow N8N completado. Todos los entregables quedaron
              organizados por canal en un solo paquete.
            </p>
          </div>
        </div>
      )}
    </StepShell>
  );
}
