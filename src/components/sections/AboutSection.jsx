import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { useState } from "react";
import { members, socialIconMap } from "../../data/socials.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";
import { SectionHeader } from "../ui/SectionHeader.jsx";

function SocialButton({ social }) {
  const { label, href } = social;
  const Icon = socialIconMap[label];

  return (
    <a
      href={href}
      aria-label={label}
      target="_blank"
      rel="noreferrer"
      className="inline-flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 transition duration-300 hover:border-neon/60 hover:bg-neon/15 hover:text-white hover:shadow-neon"
    >
      <Icon className="size-5" />
    </a>
  );
}

function MemberCard({ item, index }) {
  const [imageLoaded, setImageLoaded] = useState(Boolean(item.image));

  return (
    <motion.article
      variants={revealFromBottom}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      transition={{ ...revealTransition, delay: index * 0.1 }}
      className="glass-panel group relative overflow-hidden rounded-2xl p-5 transition duration-500 hover:border-neon/60 hover:shadow-neon"
    >
      <div className="absolute -right-20 -top-20 size-48 rounded-full bg-neon/14 blur-[60px] transition group-hover:bg-acid/22" />
      <div className="relative">
        <div className="mb-5 h-40 overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(circle_at_50%_30%,rgba(168,85,247,0.35),rgba(255,255,255,0.04)_44%,rgba(255,255,255,0.02))] md:h-48">
          {item.founder && (
            <div className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 rounded-full border border-neon/50 bg-black/55 px-3 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-neon shadow-neon backdrop-blur-xl">
              <Crown className="size-3.5 fill-neon/30" />
              Founder
            </div>
          )}
          {imageLoaded && (
            <img
              src={item.image}
              alt={item.name}
              className="h-full w-full object-cover opacity-90 grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
              onError={() => setImageLoaded(false)}
            />
          )}
        </div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-neon">{item.role}</p>
        <h3 className="mt-2 text-2xl font-black uppercase text-white">{item.name}</h3>
        <div className="mt-5 flex gap-3">
          {item.socials.map((social) => (
            <SocialButton key={social.label} social={social} />
          ))}
        </div>
      </div>
    </motion.article>
  );
}

export function AboutSection({ onBack }) {
  return (
    <section id="about" className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <SectionHeader
          eyebrow="Наши артисты"
          title="Siyama и Playzee"
          text="Основной состав Halabuda Sound. Артисты, вокруг которых строится звук, визуал и движение лейбла."
        />

        <div className="mx-auto grid max-w-5xl gap-5 md:grid-cols-2">
          {members.map((member, index) => (
            <MemberCard key={member.name} item={member} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
