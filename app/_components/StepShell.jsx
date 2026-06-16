"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function StepShell({ step, children, onNext, nextHref, nextLabel = "Continuar", nextDisabled, backHref }) {
  const router = useRouter();

  function handleNext() {
    if (nextDisabled) return;
    if (onNext) onNext(); // guarda en el job ANTES de navegar
    if (nextHref) router.push(nextHref);
  }

  return (
    <div className="animate-fade-up">
      <div className="mb-8 text-center">
        <p
          className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em]"
          style={{ color: step.accent }}
        >
          {step.code}
        </p>
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          {step.title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-400">
          {step.desc}
        </p>
      </div>

      {children}

      <div className="mt-10 flex items-center justify-between">
        {backHref ? (
          <Link href={backHref} className="btn-ghost">
            ← Atrás
          </Link>
        ) : (
          <span />
        )}
        <button
          onClick={handleNext}
          disabled={nextDisabled}
          className={`btn-glow ${nextDisabled ? "cursor-not-allowed opacity-40" : ""}`}
        >
          {nextLabel} →
        </button>
      </div>
    </div>
  );
}
