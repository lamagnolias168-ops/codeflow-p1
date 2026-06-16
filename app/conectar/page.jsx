"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function Conectar() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    fetch("/api/higgsfield", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: "test", scene: "ping" }),
    })
      .then((r) => r.json())
      .then((d) => setStatus(d.mode === "live" ? "live" : "simulated"))
      .catch(() => setStatus("error"));
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <nav className="mb-12 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-glow-blue to-glow-sky text-sm font-black text-white">
            ◆
          </div>
          <span className="font-bold">
            Codeflow<span className="text-sky-400"> AI</span>
          </span>
        </Link>
        <Link href="/" className="text-sm text-slate-400 hover:text-white">
          ← Inicio
        </Link>
      </nav>

      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Conectar Higgsfield</h1>
        <p className="mt-3 text-sm text-slate-400">
          Estado de la integración para generar video real con Soul ID.
        </p>
      </div>

      {/* status card */}
      <div className="glass-strong mb-6 p-6">
        <div className="flex items-center gap-3">
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${
              status === "live"
                ? "bg-emerald-400/15 text-emerald-300"
                : status === "checking"
                ? "bg-sky-400/15 text-sky-300"
                : "bg-amber-400/15 text-amber-300"
            }`}
          >
            {status === "live" ? "✓" : status === "checking" ? "…" : "○"}
          </span>
          <div>
            <p className="font-bold">
              {status === "live"
                ? "Conectado — modo producción"
                : status === "checking"
                ? "Verificando conexión…"
                : "Modo simulado"}
            </p>
            <p className="text-xs text-slate-400">
              {status === "live"
                ? "Higgsfield está generando videos reales."
                : "El pipeline funciona con video simulado. Agregá tu API key para producción."}
            </p>
          </div>
        </div>
      </div>

      {/* setup steps */}
      <div className="glass p-6">
        <p className="label-mono mb-4">Activar producción real</p>
        <ol className="space-y-4 text-sm text-slate-300">
          {[
            ["Conseguí tu API key", "Entrá a tu cuenta de Higgsfield → API / Developers y generá una key."],
            ["Agregala en Vercel", "Project Settings → Environment Variables → HIGGSFIELD_API_KEY = tu key."],
            ["Redeploy", "Vercel redeploya y el paso 6 pasa a generar video real automáticamente."],
          ].map(([t, d], i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-sky-400/15 text-xs font-bold text-sky-300">
                {i + 1}
              </span>
              <div>
                <p className="font-semibold text-white">{t}</p>
                <p className="text-slate-400">{d}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 rounded-xl border border-white/10 bg-black/30 p-4 font-mono text-xs text-slate-400">
          HIGGSFIELD_API_KEY=hf_xxxxxxxxxxxxxxxx
          <br />
          HIGGSFIELD_API_URL=https://platform.higgsfield.ai/v1/video/generate
        </div>
      </div>

      <div className="mt-8 text-center">
        <Link href="/pipeline/entrada" className="btn-glow">
          Probar el pipeline →
        </Link>
      </div>
    </main>
  );
}
