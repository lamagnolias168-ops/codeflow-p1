"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useInView } from "./useInView";
import { STEPS } from "../_lib/steps";
import { getDesigns, designSvg, getScenes } from "../_lib/mocks";

const DEMO = {
  brand: "Aurora Cosmetics",
  product: "Sérum facial de noche",
  focus: "ventas",
  vibe: "minimalista, premium, tonos fríos",
  channel: "Instagram",
};

/* ---------- contador animado ---------- */
function CountUp({ to, suffix = "", prefix = "", duration = 1600 }) {
  const [ref, inView] = useInView();
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const start = Date.now();
    const iv = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(to * eased));
      if (p >= 1) clearInterval(iv);
    }, 40);
    return () => clearInterval(iv);
  }, [inView, to, duration]);
  return (
    <span ref={ref}>
      {prefix}
      {val.toLocaleString("es")}
      {suffix}
    </span>
  );
}

/* ---------- banda de estadísticas (portada) ---------- */
function StatsBand() {
  const stats = [
    { to: 1247, label: "Cascos diseñados", icon: "🪖" },
    { to: 892, label: "Modelos 3D generados", icon: "🧊" },
    { to: 5430, label: "Variantes exploradas", icon: "🎨" },
    { to: 38, label: "Marcas activas", icon: "🏁" },
  ];
  return (
    <section className="relative z-10 px-6 py-10">
      <div className="glass-strong mx-auto grid max-w-5xl grid-cols-2 gap-px overflow-hidden md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="px-6 py-8 text-center">
            <div className="mb-2 text-2xl">{s.icon}</div>
            <div className="bg-gradient-to-r from-glow-sky to-glow-cyan bg-clip-text text-3xl font-extrabold text-transparent md:text-4xl">
              <CountUp to={s.to} />
            </div>
            <div className="mt-1 text-xs uppercase tracking-wider text-slate-400">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- generic stage wrapper ---------- */
function Stage({ step, children, reverse, id }) {
  const [ref, inView] = useInView();
  return (
    <section
      ref={ref}
      id={id}
      className="relative flex min-h-screen items-center py-20"
    >
      <div
        className={`mx-auto grid w-full max-w-6xl items-center gap-12 px-6 lg:grid-cols-2 ${
          reverse ? "lg:[&>*:first-child]:order-2" : ""
        }`}
      >
        {/* text side */}
        <div
          className={`transition-all duration-700 ${
            inView ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div
            className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl text-2xl font-black"
            style={{
              background: `${step.accent}22`,
              color: step.accent,
              boxShadow: `0 0 40px -8px ${step.accent}`,
            }}
          >
            {step.n}
          </div>
          <p
            className="mb-3 font-mono text-xs uppercase tracking-[0.22em]"
            style={{ color: step.accent }}
          >
            {step.code}
          </p>
          <h2 className="mb-4 text-4xl font-extrabold leading-tight tracking-tight">
            {step.title}
          </h2>
          <p className="max-w-md text-lg text-slate-400">{step.desc}</p>
        </div>

        {/* live panel side */}
        <div
          className={`transition-all delay-150 duration-700 ${
            inView ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0"
          }`}
        >
          {inView && children}
        </div>
      </div>
    </section>
  );
}

/* ---------- 1. chat interactivo REAL ---------- */
const CHAT_FALLBACK = [
  "Perfecto. ¿Qué producto querés destacar?",
  "¿Cuál es el objetivo: vender, posicionar marca o lanzar?",
  "¿Qué estilo o mood visual buscás?",
  "¿En qué canal principal vas a publicar?",
  "¡Listo! Tengo todo lo que necesito para arrancar el diseño.",
];

function ChatSim() {
  const [history, setHistory] = useState([
    { role: "ai", text: "¡Hola! ¿Cuál es el nombre de tu marca?" },
  ]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [turn, setTurn] = useState(0);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 999999, behavior: "smooth" });
  }, [history, typing]);

  async function send() {
    const value = draft.trim();
    if (!value || typing) return;
    const next = [...history, { role: "user", text: value }];
    setHistory(next);
    setDraft("");
    setTyping(true);
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: next.map((m) => ({
            role: m.role === "ai" ? "assistant" : "user",
            content: m.text,
          })),
        }),
      });
      const d = await r.json();
      setTyping(false);
      if (d.mode === "live" && d.reply) {
        setHistory((h) => [...h, { role: "ai", text: d.reply }]);
        return;
      }
    } catch (e) {}
    // fallback demo
    setTimeout(() => {
      setTyping(false);
      setHistory((h) => [
        ...h,
        { role: "ai", text: CHAT_FALLBACK[Math.min(turn, CHAT_FALLBACK.length - 1)] },
      ]);
      setTurn((t) => t + 1);
    }, 600);
  }

  return (
    <div className="glass-strong p-5">
      <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-glow-blue to-glow-sky text-white">
          ◆
        </div>
        <div>
          <p className="text-sm font-bold">Asistente Codeflow</p>
          <p className="flex items-center gap-1.5 text-xs text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> en línea
          </p>
        </div>
      </div>
      <div ref={scrollRef} className="max-h-[240px] space-y-2.5 overflow-y-auto">
        {history.map((m, i) => (
          <div
            key={i}
            className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] animate-fade-up rounded-2xl px-4 py-2 text-sm ${
                m.role === "user"
                  ? "rounded-br-sm bg-gradient-to-br from-glow-blue to-glow-indigo text-white"
                  : "rounded-bl-sm border border-white/10 bg-white/[0.05] text-slate-200"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-white/10 bg-white/[0.05] px-4 py-3">
              <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.3s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400 [animation-delay:-0.15s]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-sky-400" />
            </div>
          </div>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="mt-4 flex gap-2 border-t border-white/10 pt-4"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Escribí acá…"
          className="flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white outline-none transition focus:border-sky-400/60 focus:bg-white/[0.06]"
        />
        <button type="submit" className="btn-glow px-4 py-2.5 text-xs">
          Enviar
        </button>
      </form>
    </div>
  );
}

/* ---------- 2. prompt typing sim ---------- */
function PromptSim() {
  const full = `Diseño vectorial para ${DEMO.brand} — ${DEMO.product}.
Objetivo: maximizar conversión a venta.
Mood: ${DEMO.vibe}.
Canal: ${DEMO.channel}.
Restricciones IP: solo activos autorizados; paleta y tipografía oficiales.
Salida: 4 variantes SVG nativas para Figma e Illustrator.`;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n >= full.length) return;
    const t = setTimeout(() => setN((x) => x + 2), 18);
    return () => clearTimeout(t);
  }, [n]);

  return (
    <div className="glass-strong p-6">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-base">🧠</span>
        <span className="text-sm font-semibold text-sky-300">
          Claude escribiendo el prompt…
        </span>
      </div>
      <pre className="min-h-[180px] whitespace-pre-wrap rounded-xl border border-white/10 bg-black/40 p-4 font-mono text-xs leading-relaxed text-slate-300">
        {full.slice(0, n)}
        {n < full.length && <span className="animate-pulse">▋</span>}
      </pre>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="chip">Figma plugin</span>
        <span className="chip">SVG nativo</span>
        <span className="chip">Brand guard</span>
      </div>
    </div>
  );
}

/* ---------- 3 & 4. design + approve sim ---------- */
function DesignSim({ approve }) {
  const designs = getDesigns(DEMO);
  const [revealed, setRevealed] = useState(0);
  const [approved, setApproved] = useState(-1);
  useEffect(() => {
    if (revealed < designs.length) {
      const t = setTimeout(() => setRevealed((r) => r + 1), 450);
      return () => clearTimeout(t);
    }
    if (approve && approved === -1) {
      const t = setTimeout(() => setApproved(0), 700);
      return () => clearTimeout(t);
    }
  }, [revealed, approve, approved]);

  return (
    <div className="grid grid-cols-2 gap-4">
      {designs.map((d, i) => (
        <div
          key={d.id}
          className={`glass overflow-hidden p-2 transition-all duration-500 ${
            i < revealed ? "scale-100 opacity-100" : "scale-90 opacity-0"
          } ${
            approved === i
              ? "ring-2 ring-sky-400 shadow-[0_0_40px_-10px_rgba(0,200,255,0.8)]"
              : approved > -1
              ? "opacity-40"
              : ""
          }`}
        >
          <div
            className="overflow-hidden rounded-lg"
            dangerouslySetInnerHTML={{ __html: designSvg(d) }}
          />
          <div className="flex items-center justify-between px-1 py-2">
            <span className="text-xs font-semibold">V{d.id + 1} · {d.name}</span>
            {approved === i ? (
              <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                ✓ Aprobado
              </span>
            ) : (
              <span className="chip">SVG</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- 5. scene sim ---------- */
function SceneSim() {
  const scenes = getScenes(DEMO).slice(0, 4);
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (revealed >= scenes.length) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), 400);
    return () => clearTimeout(t);
  }, [revealed]);
  return (
    <div className="grid grid-cols-2 gap-3">
      {scenes.map((sc, i) => (
        <div
          key={sc.id}
          className={`glass p-4 transition-all duration-500 ${
            i < revealed ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          <span
            className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg font-bold"
            style={{ background: `${sc.tone}22`, color: sc.tone }}
          >
            {sc.id + 1}
          </span>
          <h4 className="text-sm font-bold">{sc.name}</h4>
          <p className="mt-1 text-xs text-slate-400">{sc.mood}</p>
        </div>
      ))}
    </div>
  );
}

/* ---------- 6. video sim (Higgsfield) ---------- */
function VideoSim() {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const start = Date.now();
    const iv = setInterval(() => {
      const p = Math.min(100, ((Date.now() - start) / 2800) * 100);
      setProgress(p);
      if (p >= 100) {
        clearInterval(iv);
        setReady(true);
      }
    }, 50);
    return () => clearInterval(iv);
  }, []);

  if (!ready) {
    return (
      <div className="glass-strong p-8 text-center">
        <div
          className="mx-auto mb-5 h-14 w-14 rounded-full border-2 border-white/10 animate-spin-slow"
          style={{ borderTopColor: "#2563eb", borderRightColor: "#2563eb" }}
        />
        <p className="mb-1 font-mono text-sm text-sky-300">
          Higgsfield · escaneando con Soul ID…
        </p>
        <div className="shimmer-track mt-5 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full"
            style={{
              width: `${progress}%`,
              background: "linear-gradient(90deg,#0066ff,#22d3ee)",
            }}
          />
        </div>
        <p className="mt-2 font-mono text-xs text-slate-500">
          {Math.round(progress)}%
        </p>
      </div>
    );
  }

  return (
    <div className="glass-strong p-3">
      <div className="relative aspect-video overflow-hidden rounded-xl">
        <div
          className="absolute inset-0 animate-gradient-shift"
          style={{
            background: "linear-gradient(120deg,#04060d,#0a1020,#0c4a6e,#0a1020)",
            backgroundSize: "300% 300%",
          }}
        />
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-white/10 backdrop-blur-md animate-glow-pulse">
            <span className="ml-1 text-2xl">▶</span>
          </div>
          <p className="text-xs uppercase tracking-[0.2em] text-sky-300">
            {DEMO.product}
          </p>
          <p className="text-sm text-slate-400">{DEMO.brand}</p>
        </div>
        <div className="absolute right-3 top-3 rounded-md bg-black/50 px-2 py-1 font-mono text-[10px] text-sky-300 backdrop-blur">
          00:12 · 4K
        </div>
        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-md bg-emerald-500/20 px-2 py-1 font-mono text-[10px] text-emerald-300 backdrop-blur">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Soul ID
          activo
        </div>
      </div>
    </div>
  );
}

/* ---------- 7. distribution sim ---------- */
function DistribSim() {
  const channels = [
    { icon: "📱", name: "Redes Sociales", detail: "Instagram · TikTok · Reels", tone: "#00c8ff" },
    { icon: "📄", name: "Catálogos PDF", detail: "Renders de 4 ángulos", tone: "#3b82f6" },
    { icon: "📊", name: "Fichas Técnicas", detail: "Listas para distribuidores", tone: "#22d3ee" },
  ];
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (revealed >= channels.length) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), 500);
    return () => clearTimeout(t);
  }, [revealed]);
  return (
    <div className="space-y-3">
      {channels.map((c, i) => (
        <div
          key={c.name}
          className={`glass flex items-center gap-4 p-4 transition-all duration-500 ${
            i < revealed ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
          }`}
        >
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl text-xl"
            style={{ background: `${c.tone}22` }}
          >
            {c.icon}
          </div>
          <div className="flex-1">
            <p className="font-bold">{c.name}</p>
            <p className="text-xs text-slate-400">{c.detail}</p>
          </div>
          {i < revealed && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
              ✓
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------- main ---------- */
export default function ScrollExperience() {
  const sims = [
    <ChatSim key="1" />,
    <PromptSim key="2" />,
    <DesignSim key="3" />,
    <DesignSim approve key="4" />,
    <SceneSim key="5" />,
    <VideoSim key="6" />,
    <DistribSim key="7" />,
  ];

  return (
    <div>
      {/* hero */}
      <section className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <nav className="absolute top-0 flex w-full max-w-7xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-glow-blue to-glow-sky text-lg font-black text-white">
              ◆
            </div>
            <span className="text-lg font-bold">
              Codeflow<span className="text-sky-400"> AI</span>
            </span>
          </div>
          <Link href="/pipeline/entrada" className="btn-ghost text-sm">
            Probar interactivo
          </Link>
        </nav>

        {/* visual flotante: casco de vidrio */}
        <div className="pointer-events-none absolute top-1/2 -z-0 -translate-y-1/2 opacity-60">
          <div className="relative h-[460px] w-[460px]">
            <div className="absolute inset-0 rounded-full border border-white/10 bg-white/[0.03] backdrop-blur-3xl animate-glow-pulse" />
            <div className="absolute inset-10 rounded-full border border-white/10 bg-gradient-to-br from-glow-blue/15 to-transparent animate-float" />
            <div className="absolute inset-24 rounded-full border border-sky-400/20 bg-glow-sky/10 blur-xl" />
            <div className="absolute inset-0 flex items-center justify-center text-[120px] opacity-30">
              🪖
            </div>
          </div>
        </div>

        <span className="chip relative z-10 mb-6 animate-fade-up">
          Diseño de cascos con IA · de la idea al 3D
        </span>
        <h1 className="relative z-10 max-w-4xl animate-fade-up text-5xl font-extrabold leading-[1.05] tracking-tight md:text-7xl">
          Diseñá el casco perfecto,{" "}
          <span className="bg-gradient-to-r from-glow-blue via-glow-sky to-glow-cyan bg-clip-text text-transparent">
            de la idea al 3D
          </span>
        </h1>
        <p className="relative z-10 mt-6 max-w-xl animate-fade-up text-lg text-slate-300">
          Contanos quién sos y la IA te lleva paso a paso: brief → diseño →
          ajustes → render → video → modelo 3D. Empezá eligiendo tu perfil.
        </p>

        {/* selección de persona — mismo mecanismo del wizard */}
        <div className="relative z-10 mt-9 w-full max-w-2xl animate-fade-up">
          <p className="label-mono mb-3">Empezá según quién sos</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { id: "taller", label: "Dueño de taller", icon: "🏍️" },
              { id: "disenador", label: "Diseñador", icon: "🎨" },
              { id: "rider", label: "Rider / Piloto", icon: "🪖" },
              { id: "marca", label: "Marca de cascos", icon: "🏁" },
            ].map((p) => (
              <Link
                key={p.id}
                href={`/pipeline/entrada?persona=${p.id}`}
                className="glass glass-hover flex flex-col items-center gap-2 p-4 text-center"
              >
                <span className="text-2xl">{p.icon}</span>
                <span className="text-xs font-semibold text-slate-200">
                  {p.label}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-8 flex animate-fade-up items-center gap-4">
          <Link href="/pipeline/entrada" className="btn-glow">
            Iniciar mi pipeline →
          </Link>
          <a href="#stage-0" className="btn-ghost">
            Ver cómo funciona
          </a>
        </div>

        <div className="absolute bottom-10 flex animate-bounce flex-col items-center text-slate-500">
          <span className="text-xs uppercase tracking-widest">Scroll</span>
          <span className="text-xl">↓</span>
        </div>
      </section>

      {/* estadísticas en la portada */}
      <StatsBand />

      {/* stages */}
      {STEPS.map((s, i) => (
        <Stage key={s.slug} step={s} reverse={i % 2 === 1} id={i === 0 ? "stage-0" : undefined}>
          {sims[i]}
        </Stage>
      ))}

      {/* final CTA */}
      <section className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="glass-strong max-w-2xl p-12">
          <span className="chip mb-5">Listo para producción</span>
          <h2 className="mb-4 text-4xl font-extrabold tracking-tight">
            Conectá Higgsfield y empezá a generar
          </h2>
          <p className="mb-8 text-lg text-slate-400">
            El pipeline está armado de punta a punta. Conectá tu cuenta de
            Higgsfield para generar videos reales con Soul ID.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link href="/pipeline/entrada" className="btn-glow">
              Iniciar pipeline →
            </Link>
            <Link href="/conectar" className="btn-ghost">
              Conectar Higgsfield
            </Link>
          </div>
        </div>
        <footer className="mt-16 text-xs text-slate-600">
          Codeflow AI · Pipeline de producción visual
        </footer>
      </section>
    </div>
  );
}
