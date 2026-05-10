import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useState } from "react";
import { releasePlans, subscriptionPlan } from "../../data/pricing.js";
import { startFondyPayment } from "../../services/paymentService.js";
import { revealFromBottom, revealTransition } from "../../hooks/useScrollReveal.js";
import { BackButton } from "../ui/BackButton.jsx";
import { SectionHeader } from "../ui/SectionHeader.jsx";

export function DistributionSection({ account, onBack, onRequireAuth, onPurchaseComplete }) {
  const [paymentError, setPaymentError] = useState("");
  const [payingPlan, setPayingPlan] = useState("");

  const openPayment = async (plan) => {
    if (!account) {
      onRequireAuth();
      return;
    }

    setPaymentError("");
    setPayingPlan(plan.name);

    try {
      await startFondyPayment({
        account,
        paymentKind: "distribution",
        planType: plan.planType,
        title: `Дистрибуция ${plan.name}`,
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
    <section id="distribution" className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <SectionHeader
          eyebrow="Дистрибуция"
          title="Релиз без лишнего шума"
          text="Загружай музыку на все площадки, выбирай формат релиза и сохраняй контроль над своими роялти."
        />

        {paymentError && (
          <p className="mb-4 rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/75">
            {paymentError}
          </p>
        )}

        <div className="grid items-stretch gap-4 lg:grid-cols-3">
          {releasePlans.map((plan, index) => {
            const Icon = plan.icon;
            return (
              <motion.article
                key={plan.name}
                variants={revealFromBottom}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                transition={{ ...revealTransition, delay: index * 0.08 }}
                whileHover={{ y: -10, scale: 1.015 }}
                className={`group glass-panel relative flex min-h-[28rem] flex-col overflow-hidden rounded-2xl p-5 transition duration-500 hover:-translate-y-1 hover:border-neon/60 hover:shadow-neon-strong md:p-6 ${
                  plan.featured ? "border-neon/60 bg-neon/[0.08] shadow-neon" : ""
                }`}
              >
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-neon to-transparent opacity-70" />
                <div className="absolute -right-14 -top-14 size-40 rounded-full bg-neon/16 blur-3xl transition group-hover:bg-acid/24" />
                <div className="relative flex h-full flex-col">
                  <div className="mb-6 flex items-start justify-between gap-4">
                    <div className="grid size-12 place-items-center rounded-2xl border border-neon/30 bg-neon/12 shadow-neon">
                      <Icon className="size-5 text-white" />
                    </div>
                    {plan.badge && (
                      <span className="rounded-full border border-neon/50 bg-neon/14 px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-neon shadow-neon">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-black uppercase tracking-normal text-white">
                    {plan.name}
                  </h3>
                  <p className="mt-3 text-5xl font-black leading-none text-white">
                    {plan.price}
                  </p>
                  <ul className="mt-7 flex-1 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3 text-sm leading-6 text-white/68">
                        <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-neon/12 ring-1 ring-neon/35">
                          <Check className="size-3.5 text-neon" />
                        </span>
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => openPayment(plan)}
                    disabled={payingPlan === plan.name}
                    className="mt-8 min-h-12 rounded-full border border-neon/55 bg-neon/16 px-5 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon transition duration-300 hover:border-acid/80 hover:bg-acid/22 hover:shadow-neon-strong"
                  >
                    {payingPlan === plan.name ? "Открываем оплату..." : plan.cta}
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>

        <SubscriptionBlock />
      </div>
    </section>
  );
}

function SubscriptionBlock() {
  const Icon = subscriptionPlan.icon;

  return (
    <motion.article
      variants={revealFromBottom}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.22 }}
      transition={{ ...revealTransition, delay: 0.12 }}
      className="glass-panel group relative mt-5 overflow-hidden rounded-[1.75rem] border-neon/50 p-5 shadow-neon transition duration-500 hover:-translate-y-1 hover:border-acid/70 hover:shadow-neon-strong md:p-7"
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-acid to-transparent" />
      <div className="absolute -right-16 -top-24 size-72 rounded-full bg-neon/20 blur-[90px] transition group-hover:bg-acid/28" />
      <div className="absolute -bottom-24 left-1/4 size-64 rounded-full bg-purple-900/20 blur-[100px]" />
      <div className="relative grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div>
          <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-neon/45 bg-neon/12 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-neon shadow-neon">
            <Icon className="size-4 fill-neon/30 text-neon" />
            Главное предложение
          </div>
          <h3 className="text-4xl font-black uppercase leading-none text-white md:text-6xl">
            {subscriptionPlan.name}
          </h3>
          <p className="mt-4 text-5xl font-black leading-none text-white">
            {subscriptionPlan.price}
          </p>
          <p className="mt-5 max-w-xl text-base leading-7 text-white/62">
            {subscriptionPlan.subtitle}
          </p>
          <button
            type="button"
            className="mt-8 min-h-14 rounded-full border border-neon/70 bg-neon/22 px-8 text-xs font-black uppercase tracking-[0.18em] text-white shadow-neon transition duration-300 hover:border-acid/80 hover:bg-acid/28 hover:shadow-neon-strong md:text-sm"
          >
            {subscriptionPlan.cta}
          </button>
        </div>

        <ul className="grid gap-3 sm:grid-cols-2">
          {subscriptionPlan.features.map((feature) => (
            <li
              key={feature}
              className="flex min-h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-5 text-white/70"
            >
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-neon/14 ring-1 ring-neon/35">
                <Check className="size-3.5 text-neon" />
              </span>
              {feature}
            </li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}
