import { motion } from "framer-motion";
import { Check, SlidersHorizontal, Sparkles } from "lucide-react";
import { useState } from "react";
import { startFondyPayment } from "../../services/paymentService.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";

const mixPlans = [
  {
    name: "BASIC MIX",
    planType: "basic_mix",
    price: "30$",
    priceValue: 30,
    stripeUrl: import.meta.env.VITE_STRIPE_BASIC_MIX_URL || "",
    description: "Базовое сведение для демо, синглов и треков с простой аранжировкой.",
    cta: "Выбрать BASIC MIX",
    features: [
      "До 8 дорожек",
      "Базовое сведение вокала и бита",
      "Чистка шума и лишних пауз",
      "Баланс громкости",
      "Простая эквализация и компрессия",
      "Финальный мастер для загрузки на площадки"
    ]
  },
  {
    name: "HALABUDA MIX",
    planType: "halabuda_mix",
    price: "70$",
    priceValue: 70,
    stripeUrl: import.meta.env.VITE_STRIPE_HALABUDA_MIX_URL || "",
    badge: "Лучший выбор",
    description: "Профессиональное сведение и мастеринг для полноценного релиза.",
    cta: "Выбрать HALABUDA MIX",
    featured: true,
    features: [
      "Профессиональное сведение и мастеринг",
      "Полная очистка исходников",
      "Ручной тюн вокала",
      "Сведение бита по стемсам",
      "Детальная работа с вокалом",
      "Пространство, глубина и плотность звучания",
      "Финальный мастер под стриминговые площадки",
      "Приоритетная обработка"
    ]
  }
];

const workSteps = [
  "Выбираешь пакет",
  "Загружаешь исходники",
  "Мы обрабатываем трек",
  "Получаешь готовый мастер"
];

export function MixingMasteringSection({ account, onBack, onRequireAuth, onPurchaseComplete }) {
  const [paymentError, setPaymentError] = useState("");
  const [payingPlan, setPayingPlan] = useState("");

  const choosePlan = async (plan) => {
    if (!account) {
      onRequireAuth();
      return;
    }

    setPaymentError("");
    setPayingPlan(plan.planType);

    try {
      await startFondyPayment({
        account,
        paymentKind: "mixing_mastering",
        planType: plan.planType,
        title: `Сведение / Мастеринг ${plan.name}`,
        price: plan.priceValue,
        successPage: "profile"
      });
      onPurchaseComplete?.();
    } catch (caughtError) {
      setPaymentError(caughtError.message);
      setPayingPlan("");
    }
  };

  return (
    <section id="mixing-mastering" className="relative z-10 h-screen overflow-y-auto px-5 pb-5 pt-20 md:px-8 md:pt-[5.5rem]">
      <div className="mx-auto max-w-6xl">
        <div className="mt-4 md:mt-6">
          <BackButton onClick={onBack} />
        </div>
        <div className="mx-auto mb-3 max-w-3xl text-center">
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.28em] text-neon">
            Услуга
          </p>
          <h2 className="text-3xl font-black uppercase leading-none text-white md:text-[2.35rem]">
            Сведение и мастеринг
          </h2>
          <p className="mt-2 text-xs font-semibold leading-5 text-white/62 md:text-sm">
            Доведи трек до чистого, плотного и готового к релизу звучания.
          </p>
        </div>

        {paymentError && (
          <p className="mx-auto mb-4 max-w-5xl rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/75">
            {paymentError}
          </p>
        )}

        <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2">
          {mixPlans.map((plan, index) => (
            <motion.article
              key={plan.name}
              variants={revealFromBottom}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              transition={{ ...revealTransition, delay: index * 0.08 }}
              whileHover={{ y: -6, scale: 1.008 }}
              className={`group glass-panel relative flex min-h-[28rem] flex-col overflow-hidden rounded-2xl p-4 transition duration-500 hover:border-neon/60 hover:shadow-neon-strong md:p-5 ${
                plan.featured ? "border-neon/60 bg-neon/[0.08] shadow-neon" : ""
              }`}
            >
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon to-transparent opacity-70" />
              <div className="absolute -right-20 -top-24 size-56 rounded-full bg-neon/18 blur-[80px] transition group-hover:bg-acid/24" />
              <div className="relative flex h-full flex-col">
                <div className="mb-3 flex items-start justify-between gap-4">
                  <div className="grid size-10 place-items-center rounded-2xl border border-neon/35 bg-neon/12 shadow-neon">
                    <SlidersHorizontal className="size-[18px] text-white" />
                  </div>
                  {plan.badge && (
                    <span className="rounded-full border border-neon/50 bg-neon/14 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-neon shadow-neon">
                      {plan.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-2xl font-black uppercase tracking-normal text-white md:text-[1.45rem]">
                  {plan.name}
                </h3>
                <p className="mt-1.5 text-4xl font-black leading-none text-white md:text-[2.35rem]">
                  {plan.price}
                </p>
                <p className="mt-2 min-h-[2.25rem] text-xs font-semibold leading-5 text-white/64">
                  {plan.description}
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2.5 text-xs font-semibold leading-5 text-white/70">
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-neon/12 ring-1 ring-neon/35">
                        <Check className="size-3 text-neon" />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => choosePlan(plan)}
                  disabled={payingPlan === plan.planType}
                  className="mt-4 min-h-10 rounded-full border border-neon/55 bg-neon/16 px-5 text-[11px] font-black uppercase tracking-[0.16em] text-white shadow-neon transition duration-300 hover:border-acid/80 hover:bg-acid/22 hover:shadow-neon-strong"
                >
                  {payingPlan === plan.planType ? "Открываем оплату..." : plan.cta}
                </button>
              </div>
            </motion.article>
          ))}
        </div>

        <motion.article
          variants={revealFromBottom}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.22 }}
          transition={{ ...revealTransition, delay: 0.12 }}
          className="glass-panel relative mx-auto mt-4 max-w-5xl overflow-hidden rounded-[1.25rem] p-3"
        >
          <div className="absolute -right-16 -top-20 size-40 rounded-full bg-neon/16 blur-[80px]" />
          <div className="relative mb-2 inline-flex items-center gap-2 rounded-full border border-neon/35 bg-neon/10 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-neon shadow-neon">
            <Sparkles className="size-3.5" />
            Как это работает
          </div>
          <div className="relative grid gap-2 md:grid-cols-4">
            {workSteps.map((step, index) => (
              <div key={step} className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                <span className="text-xl font-black text-neon/80">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-1 text-xs font-bold text-white/78">{step}</p>
              </div>
            ))}
          </div>
        </motion.article>
      </div>

    </section>
  );
}
