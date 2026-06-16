"use client";

import { useState } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import { getScenes } from "../../_lib/mocks";

const step = getStep("video");

export default function Video() {
  const { job, ready } = useJob();
  const [done, setDone] = useState(false);
  if (!ready) return null;

  const scene = getScenes(job)[job.selectedScene ?? 0];

  return (
    <StepShell
      step={step}
      nextHref="/pipeline/distribucion"
      nextDisabled={!done}
      backHref="/pipeline/escena"
    >
      {!done ? (
        <Processing
          accent={step.accent}
          duration={3600}
          steps={[
            "Escaneando producto con Soul ID…",
            "Aprendiendo forma, material y curvatura…",
            "Insertando producto en la escena…",
            "Renderizando video con física real…",
          ]}
          onDone={() => setDone(true)}
        />
      ) : (
        <div className="mx-auto max-w-2xl">
          {/* video frame */}
          <div className="glass-strong overflow-hidden p-3">
            <div className="relative aspect-video overflow-hidden rounded-xl">
              <div
                className="absolute inset-0 animate-gradient-shift"
                style={{
                  background:
                    "linear-gradient(120deg, #04060d, #0a1020, #0c4a6e, #0a1020)",
                  backgroundSize: "300% 300%",
                }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md animate-glow-pulse">
                  <span className="ml-1 text-2xl text-white">▶</span>
                </div>
                <p className="text-xs uppercase tracking-[0.2em] text-sky-300">
                  {scene.name}
                </p>
                <p className="mt-1 text-xl font-bold text-white">
                  {job.product || "Producto"}
                </p>
                <p className="text-sm text-slate-400">
                  {job.brand || "Tu Marca"}
                </p>
              </div>
              <div className="absolute right-3 top-3 rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-sky-300 backdrop-blur">
                00:12 · 4K
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ["Soul ID", "Identidad que persiste en toda escena"],
              ["Product Builder", "Aprende forma, material y curvatura"],
              ["Multireference", "Se alimenta de fotos reales"],
            ].map(([t, d]) => (
              <div key={t} className="glass p-4">
                <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-sky-400">
                  {t}
                </p>
                <p className="text-xs text-slate-400">{d}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </StepShell>
  );
}
