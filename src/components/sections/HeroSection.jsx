import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { LogoMark } from "../ui/LogoMark.jsx";
import { PrimaryButton } from "../ui/PrimaryButton.jsx";

export function HeroSection({ onNavigate, onConcertClick }) {
  const holdLastVideoFrame = (event) => {
    const video = event.currentTarget;

    video.pause();
    if (Number.isFinite(video.duration) && video.duration > 0.08) {
      video.currentTime = video.duration - 0.04;
    }
  };

  return (
    <section
      id="home"
      className="relative z-10 h-screen overflow-hidden px-5 pb-8 pt-24 md:px-8 md:pt-28"
    >
      <div className="absolute inset-0 -z-10">
        {/* Сюда вставлять видео-анимацию логотипа Halabuda Sound */}
        <video
          className="h-full w-full scale-110 object-cover opacity-45 blur-[2px] saturate-150"
          autoPlay
          muted
          playsInline
          poster="/images/hero-poster.svg"
          onEnded={holdLastVideoFrame}
        >
          <source src="/videos/logo-animation.mp4" type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(168,85,247,0.32),rgba(0,0,0,0.64)_38%,#000_78%)]" />
        <div className="absolute inset-0 bg-black/52" />
      </div>

      <div className="mx-auto flex h-[calc(100vh-7rem)] max-w-5xl flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 30, filter: "blur(16px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-5xl"
        >
          <LogoMark className="mb-5" />
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-neon/30 bg-neon/10 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neon shadow-neon md:text-xs md:tracking-[0.24em]">
            <Sparkles className="size-4" />
            HALABUDA SOUND WON'T LET YOU DOWN
          </div>
          <h1 className="neon-text text-4xl font-black uppercase leading-[0.9] tracking-normal text-white sm:text-5xl md:text-7xl lg:text-8xl">
            HALABUDA SOUND
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-xl font-extrabold text-white md:text-3xl">
            Музыкальный лейбл и дистрибьютор нового поколения
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/65 md:text-lg">
            Дистрибуция. Продвижение. Артисты. Полный контроль над релизами.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <PrimaryButton onClick={() => onNavigate("services")}>Услуги</PrimaryButton>
            <PrimaryButton onClick={() => onNavigate("artists")}>
              Наши артисты
            </PrimaryButton>
            <PrimaryButton onClick={() => onNavigate("releases")}>
              Релизы
            </PrimaryButton>
            <PrimaryButton onClick={() => onNavigate("collaboration")}>
              Сотрудничество
            </PrimaryButton>
            <PrimaryButton onClick={onConcertClick}>
              Концерты
            </PrimaryButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
