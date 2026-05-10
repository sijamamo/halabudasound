import { motion } from "framer-motion";
import { Send, Zap } from "lucide-react";
import { telegramUrl } from "../../data/socials.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";

export function CollaborationSection({ onBack }) {
  const openTelegram = () => {
    window.open(telegramUrl, "_blank");
  };

  return (
    <section id="collaboration" className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
      </div>
      <motion.div
        variants={revealFromBottom}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.35 }}
        transition={revealTransition}
        className="glass-panel relative mx-auto max-w-5xl overflow-hidden rounded-[1.5rem] px-6 py-12 text-center md:px-12 md:py-16"
      >
        <div className="absolute inset-0 bg-radial-purple opacity-80" />
        <div className="absolute left-1/2 top-0 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-neon to-transparent" />
        <div className="relative">
          <div className="mx-auto mb-6 grid size-14 place-items-center rounded-full border border-neon/50 bg-neon/15 shadow-neon">
            <Zap className="size-6 text-white" />
          </div>
          <p className="text-xs font-black uppercase tracking-[0.34em] text-neon">
            Сотрудничество
          </p>
          <h2 className="neon-text mx-auto mt-4 max-w-4xl text-4xl font-black uppercase leading-none text-white md:text-6xl">
            Готов к сотрудничеству?
          </h2>
          <button
            type="button"
            onClick={openTelegram}
            className="mt-8 inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-neon/70 bg-neon px-7 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon transition duration-300 hover:bg-acid hover:shadow-neon-strong md:text-sm"
          >
            <Send className="size-5" />
            Связаться с нами
          </button>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/40">
            отвечаем в течении 0,1 секунды
          </p>
        </div>
      </motion.div>
    </section>
  );
}
