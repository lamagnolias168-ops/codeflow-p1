import Link from "next/link";
import Stepper from "../_components/Stepper";

export default function PipelineLayout({ children }) {
  return (
    <main className="relative mx-auto max-w-5xl px-6 pb-24 pt-10">
      <nav className="mb-10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-glow-blue to-glow-sky text-sm font-black text-white">
            ◆
          </div>
          <span className="font-bold tracking-tight">
            Codeflow<span className="text-sky-400"> AI</span>
          </span>
        </Link>
        <Link href="/" className="text-sm text-slate-400 hover:text-white">
          ← Salir
        </Link>
      </nav>
      <Stepper />
      {children}
    </main>
  );
}
