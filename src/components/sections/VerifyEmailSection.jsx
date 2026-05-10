import { motion } from "framer-motion";
import { MailCheck, RotateCcw } from "lucide-react";
import { useState } from "react";
import { BackButton } from "../ui/BackButton.jsx";

export function VerifyEmailSection({ account, onBack, onVerify, onVerifyCode, onResend, onResetAuth }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isChecking, setChecking] = useState(false);
  const [isResending, setResending] = useState(false);

  const checkCurrentEmail = async () => {
    setError("");
    setMessage("");
    setChecking(true);

    try {
      const isVerified = await onVerify();
      if (!isVerified) {
        setError("Email ещё не подтверждён. Перейди по ссылке из письма или введи код ниже.");
      }
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setChecking(false);
    }
  };

  const submitCode = async () => {
    setError("");
    setMessage("");
    setChecking(true);

    try {
      await onVerifyCode(code);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setChecking(false);
    }
  };

  const resend = async () => {
    setError("");
    setMessage("");
    setResending(true);

    try {
      await onResend();
      setMessage("Письмо с кодом отправлено ещё раз.");
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-4xl">
        <BackButton onClick={onBack} />
        <motion.div
          initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="glass-panel mx-auto overflow-hidden rounded-[1.5rem] p-6 text-center md:p-12"
        >
          <div className="mx-auto mb-6 grid size-16 place-items-center rounded-full border border-neon/50 bg-neon/15 shadow-neon">
            <MailCheck className="size-7 text-white" />
          </div>
          <p className="text-xs font-black uppercase tracking-[0.3em] text-neon">
            Подтверждение email
          </p>
          <h2 className="neon-text mx-auto mt-4 max-w-3xl text-4xl font-black uppercase leading-none text-white md:text-6xl">
            Проверь почту
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-6 text-white/62 md:text-base">
            Мы отправили письмо на <span className="font-bold text-white">{account.email}</span>.
            Перейди по ссылке из письма или введи код подтверждения, если ты включил OTP-код в шаблоне Supabase.
          </p>
          <div className="mx-auto mt-7 grid max-w-xl gap-3">
            <input
              value={code}
              onChange={(event) => {
                setCode(event.target.value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8));
                setError("");
                setMessage("");
              }}
              autoComplete="one-time-code"
              placeholder="Код из письма"
              className="min-h-14 rounded-full border border-white/10 bg-black/40 px-6 text-center text-lg font-black tracking-[0.35em] text-white outline-none transition placeholder:text-sm placeholder:tracking-[0.12em] placeholder:text-white/30 focus:border-neon/70 focus:shadow-neon"
            />
            <button
              type="button"
              onClick={submitCode}
              disabled={isChecking || code.length < 6}
              className="premium-button min-h-13 px-7 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isChecking ? "Проверяем..." : "Подтвердить код"}
            </button>
          </div>
          <button
            type="button"
            onClick={checkCurrentEmail}
            disabled={isChecking}
            className="mt-5 rounded-full border border-neon/70 bg-neon/22 px-7 py-4 text-xs font-black uppercase tracking-[0.18em] text-white shadow-neon transition hover:bg-acid/25 hover:shadow-neon-strong disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isChecking ? "Проверяем..." : "Я подтвердил email"}
          </button>
          <button
            type="button"
            onClick={resend}
            disabled={isResending}
            className="mx-auto mt-3 inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-5 py-3 text-[11px] font-black uppercase tracking-[0.16em] text-white/65 transition hover:border-neon/50 hover:bg-neon/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="size-4" />
            {isResending ? "Отправляем..." : "Отправить код ещё раз"}
          </button>
          <button
            type="button"
            onClick={onResetAuth}
            className="mx-auto mt-3 inline-flex items-center justify-center rounded-full border border-white/10 bg-black/35 px-5 py-3 text-[11px] font-black uppercase tracking-[0.16em] text-white/45 transition hover:border-acid/50 hover:bg-acid/10 hover:text-white"
          >
            Выйти и зарегистрироваться заново
          </button>
          {message && (
            <p className="mx-auto mt-5 max-w-xl rounded-2xl border border-neon/30 bg-neon/10 p-3 text-sm font-bold text-white/75">
              {message}
            </p>
          )}
          {error && (
            <p className="mx-auto mt-5 max-w-xl rounded-2xl border border-acid/30 bg-acid/10 p-3 text-sm font-bold text-white/75">
              {error}
            </p>
          )}
        </motion.div>
      </div>
    </section>
  );
}
