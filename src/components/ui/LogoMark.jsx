import { Disc3 } from "lucide-react";

export function LogoMark({ className = "" }) {
  return (
    <div
      className={`group inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 shadow-neon backdrop-blur-xl ${className}`}
    >
      <span className="relative grid size-10 place-items-center rounded-full bg-neon/15 ring-1 ring-neon/40">
        <span className="absolute inset-0 rounded-full bg-neon/30 blur-md transition group-hover:bg-acid/40" />
        <Disc3 className="relative size-5 text-white" />
      </span>
      <span className="text-sm font-black uppercase tracking-[0.24em] text-white">
        Halabuda
      </span>
    </div>
  );
}
