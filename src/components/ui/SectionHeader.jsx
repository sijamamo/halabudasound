import { motion } from "framer-motion";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";

export function SectionHeader({ eyebrow, title, text }) {
  return (
    <motion.div
      variants={revealFromBottom}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.4 }}
      transition={revealTransition}
      className="mx-auto mb-6 max-w-3xl text-center md:mb-8"
    >
      <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.28em] text-neon md:text-xs">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-black uppercase leading-none text-white md:text-5xl">
        {title}
      </h2>
      {text && <p className="mt-3 text-sm leading-6 text-white/62 md:text-base">{text}</p>}
    </motion.div>
  );
}
