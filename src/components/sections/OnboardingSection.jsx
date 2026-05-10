import { motion } from "framer-motion";
import { useState } from "react";
import { roleOptions, sourceOptions } from "../../data/onboarding.js";
import { BackButton } from "../ui/BackButton.jsx";

export function OnboardingSection({ account, onBack, onSave }) {
  const [step, setStep] = useState(account.onboardingStep || "source");
  const [source, setSource] = useState(account.source || "");
  const [roles, setRoles] = useState(account.roles || []);

  const toggleRole = (role) => {
    setRoles((currentRoles) =>
      currentRoles.includes(role)
        ? currentRoles.filter((currentRole) => currentRole !== role)
        : [...currentRoles, role]
    );
  };

  const goNext = () => {
    if (step === "source") {
      if (!source) {
        return;
      }

      setStep("roles");
      onSave({ source, onboardingStep: "roles" });
      return;
    }

    if (roles.length === 0) {
      return;
    }

    onSave({ source, roles, onboardingStep: "done" });
  };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-5xl">
        <BackButton onClick={onBack} />
        <motion.div
          initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="glass-panel mx-auto overflow-hidden rounded-[1.5rem] p-6 md:p-10"
        >
          <p className="text-xs font-black uppercase tracking-[0.3em] text-neon">
            Мини-опрос
          </p>
          <h2 className="mt-4 text-4xl font-black uppercase leading-none text-white md:text-5xl">
            {step === "source" ? "Откуда ты про нас узнал?" : "Кто ты?"}
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-white/62">
            Это поможет Halabuda Sound понимать аудиторию и строить кабинет под артистов,
            менеджеров и фанатов.
          </p>

          {step === "source" ? (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sourceOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSource(option)}
                  className={`rounded-2xl border px-5 py-4 text-left text-sm font-black uppercase tracking-[0.12em] transition ${
                    source === option
                      ? "border-neon/70 bg-neon/20 text-white shadow-neon"
                      : "border-white/10 bg-white/[0.04] text-white/60 hover:border-neon/50"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {roleOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => toggleRole(option)}
                  className={`rounded-2xl border px-5 py-4 text-left text-sm font-black uppercase tracking-[0.12em] transition ${
                    roles.includes(option)
                      ? "border-neon/70 bg-neon/20 text-white shadow-neon"
                      : "border-white/10 bg-white/[0.04] text-white/60 hover:border-neon/50"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={goNext}
            className="mt-8 rounded-full border border-neon/70 bg-neon/22 px-7 py-4 text-xs font-black uppercase tracking-[0.18em] text-white shadow-neon transition hover:bg-acid/25 hover:shadow-neon-strong"
          >
            {step === "source" ? "Далее" : "Завершить"}
          </button>
        </motion.div>
      </div>
    </section>
  );
}
