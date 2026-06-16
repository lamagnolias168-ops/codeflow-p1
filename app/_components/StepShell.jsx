"use client";

import Link from "next/link";

export default function StepShell({ step, children, onNext, nextHref, nextLabel = "Continuar", nextDisabled, backHref }) {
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
        {nextHref ? (
          <Link
            href={nextHref}
            className={`btn-glow ${nextDisabled ? "pointer-events-none opacity-40" : ""}`}
          >
            {nextLabel} →
          </Link>
        ) : (
          <button
            onClick={onNext}
            disabled={nextDisabled}
            className={`btn-glow ${nextDisabled ? "cursor-not-allowed opacity-40" : ""}`}
          >
            {nextLabel} →
          </button>
        )}
      </div>
    </div>
  );
}
