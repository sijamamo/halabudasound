import { motion } from "framer-motion";
import { BellRing, Disc3 } from "lucide-react";

export function ConcertToast() {
  return (
    <motion.aside
      initial={{ opacity: 0, x: 40, y: 20, filter: "blur(14px)" }}
      animate={{ opacity: 1, x: 0, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, x: 40, y: 12, filter: "blur(14px)" }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="glass-panel fixed bottom-5 right-5 z-[70] w-[calc(100%-2.5rem)] max-w-sm rounded-2xl p-4 shadow-neon-strong"
    >
      <div className="flex gap-4">
        <div className="relative grid size-12 shrink-0 place-items-center rounded-full bg-neon/20 ring-1 ring-neon/50">
          <Disc3 className="size-5 text-white" />
          <BellRing className="absolute -right-1 -top-1 size-4 text-acid" />
        </div>
        <div>
          <p className="text-sm font-bold leading-6 text-white">
            Мы еще не настолько популярны чтоб давать концерты ало
          </p>
          <p className="mt-2 text-xs font-black uppercase tracking-[0.2em] text-neon">
            Halabuda Sound
          </p>
        </div>
      </div>
    </motion.aside>
  );
}
