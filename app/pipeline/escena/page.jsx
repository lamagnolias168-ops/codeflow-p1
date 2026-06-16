"use client";

import { useState } from "react";
import StepShell from "../../_components/StepShell";
import Processing from "../../_components/Processing";
import { getStep } from "../../_lib/steps";
import { useJob } from "../../_lib/useJob";
import { getScenes } from "../../_lib/mocks";

const step = getStep("escena");

export default function Escena() {
  const { job, update, ready } = useJob();
  const [done, setDone] = useState(false);
  if (!ready) return null;

  const scenes = getScenes(job);
  const selected = job.selectedScene;

  return (
    <StepShell
      step={step}
      nextHref="/pipeline/video"
      nextDisabled={!done || selected === null || selected === undefined}
      backHref="/pipeline/aprobacion"
    >
      {!done ? (
        <Processing
          accent={step.accent}
          steps={[
            "Analizando el diseño aprobado…",
            "Cruzando producto, audiencia y canal…",
            "Proponiendo locaciones y mood…",
            "Preparando prompts para Higgsfield…",
          ]}
          onDone={() => setDone(true)}
        />
      ) : (
        <div>
          <p className="mb-6 text-center text-sm text-slate-400">
            5 conceptos de escena para{" "}
            <span className="font-semibold text-sky-300">{job.channel}</span>.
            Elegí el mood del video.
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {scenes.map((sc) => {
              const active = selected === sc.id;
              return (
                <button
                  key={sc.id}
                  onClick={() => update({ selectedScene: sc.id })}
                  className={`glass p-5 text-left transition-all ${
                    active
                      ? "ring-2 ring-sky-400 shadow-[0_0_36px_-12px_rgba(0,200,255,0.7)]"
                      : "hover:border-white/25"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-lg font-bold"
                      style={{ background: `${sc.tone}22`, color: sc.tone }}
                    >
                      {sc.id + 1}
                    </span>
                    {active && (
                      <span className="rounded-full bg-sky-400/20 px-3 py-1 text-xs font-bold text-sky-200">
                        ✓
                      </span>
                    )}
                  </div>
                  <h3 className="mb-1 font-bold text-white">{sc.name}</h3>
                  <p className="text-sm text-slate-400">{sc.mood}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </StepShell>
  );
}
