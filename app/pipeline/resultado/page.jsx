"use client";

import Link from "next/link";
import { useJob } from "../../_lib/useJob";
import { getDesigns, designSvg, getScenes } from "../../_lib/mocks";

export default function Resultado() {
  const { job, reset, ready } = useJob();
  if (!ready) return null;

  const design = getDesigns(job)[job.selectedDesign ?? 0];
  const scene = getScenes(job)[job.selectedScene ?? 0];

  return (
    <div className="animate-fade-up">
      <div className="mb-10 text-center">
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400/15 text-2xl text-emerald-300 animate-glow-pulse">
          ✓
        </div>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          Pipeline completado
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-slate-400">
          El job de{" "}
          <span className="font-semibold text-sky-300">
            {job.brand || "tu marca"}
          </span>{" "}
          recorrió los 7 pasos. Esto es lo que se generó.
        </p>
      </div>

      {/* metrics */}
      <div className="glass mb-6 grid grid-cols-2 gap-px overflow-hidden md:grid-cols-4">
        {[
          ["$0.37", "Costo en APIs"],
          ["7 / 7", "Pasos completados"],
          ["~12 min", "Tiempo total"],
          ["3", "Canales entregados"],
        ].map(([v, l]) => (
          <div key={l} className="px-5 py-6 text-center">
            <div className="text-2xl font-extrabold text-white">{v}</div>
            <div className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">
              {l}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="glass p-5">
          <p className="label-mono mb-3">Diseño aprobado</p>
          <div
            className="overflow-hidden rounded-xl"
            dangerouslySetInnerHTML={{ __html: designSvg(design) }}
          />
          <p className="mt-3 text-sm text-slate-300">
            Variante {design.id + 1} · {design.name}
          </p>
        </div>

        <div className="glass p-5">
          <p className="label-mono mb-3">Resumen del job</p>
          <dl className="space-y-3 text-sm">
            {[
              ["Marca", job.brand || "—"],
              ["Producto", job.product || "—"],
              ["Objetivo", job.focus],
              ["Canal", job.channel],
              ["Escena", scene.name],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-b border-white/5 pb-2"
              >
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-semibold text-slate-200">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
        <Link href="/pipeline/distribucion" className="btn-ghost">
          ← Volver a distribución
        </Link>
        <Link
          href="/pipeline/entrada"
          onClick={() => reset()}
          className="btn-glow"
        >
          Crear nuevo job →
        </Link>
      </div>

      <div className="glass mt-8 p-5 text-center">
        <p className="text-sm text-slate-400">
          <span className="font-semibold text-sky-300">Demo simulada.</span>{" "}
          Conectá las APIs reales (Recraft V3, Higgsfield, N8N) en{" "}
          <span className="font-mono text-xs text-slate-300">/app/api/</span>{" "}
          para pasar a producción real.
        </p>
      </div>
    </div>
  );
}
