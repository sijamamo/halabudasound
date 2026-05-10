import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { services } from "../../data/services.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";
import { SectionHeader } from "../ui/SectionHeader.jsx";

export function ServicesSection({ onBack, onNavigate }) {
  return (
    <section id="services" className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <SectionHeader
          eyebrow="Услуги"
          title="Выбери, что нужно для релиза"
          text="От дистрибуции до визуала и звука. Сначала выбираешь услугу, дальше открывается отдельная страница с деталями."
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {services.map((service, index) => {
            const Icon = service.icon;
            const isAvailable = ["distribution", "mixing-mastering"].includes(service.page);

            return (
              <motion.button
                key={service.title}
                type="button"
                onClick={() => {
                  if (isAvailable) {
                    onNavigate(service.page);
                  }
                }}
                variants={revealFromBottom}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ ...revealTransition, delay: index * 0.06 }}
                whileHover={{ y: -8, scale: 1.012 }}
                whileTap={{ scale: 0.985 }}
                className="glass-panel group relative flex min-h-[20rem] flex-col overflow-hidden rounded-2xl p-5 text-left transition duration-500 hover:border-neon/70 hover:shadow-neon-strong disabled:cursor-not-allowed"
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon to-transparent opacity-60" />
                <div className="absolute -right-16 -top-16 size-44 rounded-full bg-neon/14 blur-3xl transition group-hover:bg-acid/24" />
                <div className="relative flex h-full flex-col">
                  <div className="flex min-h-13 items-start justify-between gap-4">
                    <div className="grid size-13 place-items-center rounded-2xl border border-neon/35 bg-neon/12 shadow-neon">
                      <Icon className="size-6 text-white" />
                    </div>
                    <span className="rounded-full border border-neon/35 bg-neon/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-neon">
                      {service.note}
                    </span>
                  </div>

                  <h3 className="mt-7 min-h-[3.75rem] text-2xl font-black uppercase leading-tight tracking-[0.02em] text-white">
                    {service.title}
                  </h3>
                  <p className="mt-4 flex-1 text-sm leading-6 text-white/62">
                    {service.text}
                  </p>

                  <div className="mt-7 inline-flex min-h-11 w-fit items-center gap-2 rounded-full border border-neon/40 bg-neon/10 px-4 text-xs font-black uppercase tracking-[0.16em] text-white transition group-hover:border-acid/70 group-hover:bg-acid/20 group-hover:shadow-neon">
                    {service.cta}
                    <ArrowUpRight className="size-4" />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
