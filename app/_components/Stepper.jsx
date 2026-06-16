"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STEPS } from "../_lib/steps";

export default function Stepper() {
  const pathname = usePathname();
  const current = pathname.split("/").pop();
  const currentIndex = STEPS.findIndex((s) => s.slug === current);
  const activeN = currentIndex === -1 ? STEPS.length + 1 : currentIndex + 1;

  return (
    <div className="glass mx-auto mb-10 w-full max-w-5xl px-4 py-4">
      <div className="flex items-center justify-between gap-1">
        {STEPS.map((s, i) => {
          const done = i + 1 < activeN;
          const active = i + 1 === activeN;
          return (
            <div key={s.slug} className="flex flex-1 items-center">
              <Link
                href={`/pipeline/${s.slug}`}
                className="group flex flex-col items-center gap-1.5"
                title={s.title}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-xs font-bold transition-all ${
                    active
                      ? "border-sky-400 bg-sky-400/20 text-sky-200 shadow-[0_0_18px_-2px_rgba(0,200,255,0.7)]"
                      : done
                      ? "border-sky-500/50 bg-sky-500/15 text-sky-300"
                      : "border-white/15 bg-white/[0.03] text-slate-500"
                  }`}
                >
                  {done ? "✓" : s.n}
                </span>
                <span
                  className={`hidden text-[9px] font-mono uppercase tracking-wider sm:block ${
                    active ? "text-sky-300" : "text-slate-600"
                  }`}
                >
                  {s.tool}
                </span>
              </Link>
              {i < STEPS.length - 1 && (
                <div
                  className={`mx-1 h-px flex-1 ${
                    done ? "bg-sky-500/40" : "bg-white/10"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
