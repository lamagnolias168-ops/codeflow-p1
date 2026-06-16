"use client";

import { useState, useEffect } from "react";

export default function Processing({ steps, duration = 2600, onDone, accent = "#00c8ff" }) {
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setProgress(pct);
      setPhase(Math.min(steps.length - 1, Math.floor((pct / 100) * steps.length)));
      if (pct >= 100) {
        clearInterval(interval);
        setTimeout(() => onDone && onDone(), 350);
      }
    }, 60);
    return () => clearInterval(interval);
  }, [duration, steps.length, onDone]);

  return (
    <div className="glass-strong mx-auto w-full max-w-xl p-8 text-center animate-fade-up">
      <div
        className="mx-auto mb-6 h-14 w-14 rounded-full border-2 border-white/10 animate-spin-slow"
        style={{ borderTopColor: accent, borderRightColor: accent }}
      />
      <p className="mb-1 font-mono text-sm text-sky-300">{steps[phase]}</p>
      <p className="mb-6 text-xs text-slate-500">Procesando con IA…</p>
      <div className="shimmer-track h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-100"
          style={{
            width: `${progress}%`,
            background: `linear-gradient(90deg, #0066ff, ${accent})`,
          }}
        />
      </div>
      <p className="mt-3 font-mono text-xs text-slate-500">{Math.round(progress)}%</p>
    </div>
  );
}
