import { ArrowLeft } from "lucide-react";

export function BackButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-4 inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.16em] text-white/75 backdrop-blur-xl transition hover:border-neon/60 hover:bg-neon/15 hover:text-white hover:shadow-neon md:mb-5"
    >
      <ArrowLeft className="size-4" />
      Назад
    </button>
  );
}
