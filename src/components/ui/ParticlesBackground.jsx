import { motion } from "framer-motion";

const particles = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  top: `${(index * 53) % 100}%`,
  delay: (index % 7) * 0.35,
  size: 2 + (index % 4)
}));

export function ParticlesBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 noise-mask opacity-35" />
      <div className="absolute -left-28 top-10 h-80 w-80 rounded-full bg-neon/20 blur-[110px]" />
      <div className="absolute right-[-10%] top-1/3 h-[34rem] w-[34rem] rounded-full bg-acid/16 blur-[140px]" />
      <div className="absolute bottom-[-20%] left-1/4 h-[30rem] w-[30rem] rounded-full bg-purple-800/18 blur-[130px]" />
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="absolute rounded-full bg-neon shadow-neon"
          style={{
            left: particle.left,
            top: particle.top,
            width: particle.size,
            height: particle.size
          }}
          animate={{ y: [-8, 16, -8], opacity: [0.2, 0.85, 0.2], scale: [1, 1.8, 1] }}
          transition={{
            duration: 4 + (particle.id % 5),
            delay: particle.delay,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />
      ))}
    </div>
  );
}
