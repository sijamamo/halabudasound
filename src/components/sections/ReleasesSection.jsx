import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Disc3, Play } from "lucide-react";
import { useState } from "react";
import { releases } from "../../data/releases.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";
import { SectionHeader } from "../ui/SectionHeader.jsx";

export function ReleasesSection({ onBack }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRelease = releases[activeIndex];

  const showPrevious = () => {
    setActiveIndex((index) => (index === 0 ? releases.length - 1 : index - 1));
  };

  const showNext = () => {
    setActiveIndex((index) => (index === releases.length - 1 ? 0 : index + 1));
  };

  return (
    <section id="releases" className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto w-full max-w-7xl">
        <BackButton onClick={onBack} />
        <SectionHeader
          eyebrow="Релизы"
          title="Треки Halabuda"
          text="Карусель релизов-заготовка. Сейчас стоят временные карточки, потом заменим названия, обложки и ссылки на реальные площадки."
        />

        <motion.div
          variants={revealFromBottom}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          transition={revealTransition}
          className="glass-panel relative mx-auto max-w-4xl overflow-hidden rounded-[1.5rem] p-4 md:p-6"
        >
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon to-transparent" />
          <div className="grid items-center gap-5 md:grid-cols-[0.9fr_1.1fr]">
            <motion.div
              key={activeRelease.title}
              initial={{ opacity: 0, scale: 0.94, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`relative aspect-square overflow-hidden rounded-3xl border border-neon/30 bg-gradient-to-br ${activeRelease.accent} shadow-neon`}
            >
              <div className="absolute inset-7 rounded-full border border-white/15 bg-black/35 shadow-neon backdrop-blur-xl" />
              <div className="absolute inset-0 grid place-items-center">
                <Disc3 className="size-20 text-white/85 md:size-24" />
              </div>
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl border border-white/10 bg-black/45 p-3 backdrop-blur-xl">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-neon">
                  {activeRelease.type}
                </p>
                <h3 className="mt-1 text-2xl font-black uppercase text-white">
                  {activeRelease.title}
                </h3>
              </div>
            </motion.div>

            <div>
              <p className="text-xs font-black uppercase tracking-[0.34em] text-neon">
                {activeRelease.year}
              </p>
              <h3 className="mt-3 text-4xl font-black uppercase leading-none text-white md:text-6xl">
                {activeRelease.title}
              </h3>
              <p className="mt-4 text-lg font-bold text-white/65">{activeRelease.artist}</p>

              <div className="mt-7 flex items-center gap-3">
                <button
                  type="button"
                  onClick={showPrevious}
                  aria-label="Предыдущий релиз"
                  className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white transition hover:border-neon/60 hover:bg-neon/15 hover:shadow-neon"
                >
                  <ChevronLeft className="size-6" />
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center gap-3 rounded-full border border-neon/60 bg-neon/18 px-6 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon transition hover:bg-acid/24"
                >
                  <Play className="size-5 fill-white" />
                  Слушать
                </button>
                <button
                  type="button"
                  onClick={showNext}
                  aria-label="Следующий релиз"
                  className="grid size-11 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white transition hover:border-neon/60 hover:bg-neon/15 hover:shadow-neon"
                >
                  <ChevronRight className="size-6" />
                </button>
              </div>

              <div className="mt-6 flex gap-2">
                {releases.map((release, index) => (
                  <button
                    key={release.title}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Открыть релиз ${release.title}`}
                    className={`h-2 rounded-full transition ${
                      index === activeIndex ? "w-10 bg-neon shadow-neon" : "w-2 bg-white/25"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
