import { motion } from "framer-motion";
import { Mail, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { BackButton } from "../ui/BackButton.jsx";

export function AuthSection({ onBack, onRegister, onLogin, onGoogleAuth }) {
  const [mode, setMode] = useState("register");
  const [form, setForm] = useState({
    email: "",
    username: "",
    password: "",
    repeatPassword: ""
  });
  const [error, setError] = useState("");
  const [isSubmitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      if (mode === "register") {
        if (!form.email || !form.username || !form.password || !form.repeatPassword) {
          throw new Error("Заполни все поля.");
        }

        if (form.password.length < 6) {
          throw new Error("Пароль должен быть минимум 6 символов.");
        }

        if (form.password !== form.repeatPassword) {
          throw new Error("Пароли не совпадают.");
        }

        await onRegister({
          email: form.email.trim(),
          username: form.username.trim(),
          password: form.password
        });
        return;
      }

      if (!form.email || !form.password) {
        throw new Error("Впиши почту и пароль.");
      }

      await onLogin({
        email: form.email.trim(),
        password: form.password
      });
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setSubmitting(true);
    setError("");

    try {
      await onGoogleAuth();
    } catch (caughtError) {
      setError(caughtError.message);
      setSubmitting(false);
    }
  };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-5xl">
        <BackButton onClick={onBack} />
        <motion.div
          initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="glass-panel mx-auto grid max-w-4xl overflow-hidden rounded-[1.5rem] md:grid-cols-[0.9fr_1.1fr]"
        >
          <div className="relative min-h-64 overflow-hidden border-b border-white/10 bg-radial-purple p-6 md:border-b-0 md:border-r md:p-8">
            <div className="absolute -left-20 top-10 size-56 rounded-full bg-neon/25 blur-[80px]" />
            <div className="relative">
              <div className="mb-6 grid size-14 place-items-center rounded-full border border-neon/50 bg-neon/15 shadow-neon">
                {mode === "register" ? (
                  <Mail className="size-6 text-white" />
                ) : (
                  <ShieldCheck className="size-6 text-white" />
                )}
              </div>
              <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">
                Halabuda ID
              </p>
              <h2 className="mt-4 text-4xl font-black uppercase leading-none text-white md:text-5xl">
                {mode === "register" ? "Создай аккаунт" : "Вход в аккаунт"}
              </h2>
              <p className="mt-4 text-sm leading-6 text-white/62">
                Кабинет артиста и фаната: профиль, баланс, планы и будущие релизы через
                Halabuda Sound.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-5 md:p-8">
            <div className="mb-5 grid grid-cols-2 gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`rounded-full px-4 py-3 text-xs font-black uppercase tracking-[0.16em] transition ${
                  mode === "register" ? "bg-neon/25 text-white shadow-neon" : "text-white/45"
                }`}
              >
                Регистрация
              </button>
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`rounded-full px-4 py-3 text-xs font-black uppercase tracking-[0.16em] transition ${
                  mode === "login" ? "bg-neon/25 text-white shadow-neon" : "text-white/45"
                }`}
              >
                Вход
              </button>
            </div>

            <button
              type="button"
              onClick={handleGoogleAuth}
              className="mb-5 flex w-full items-center justify-center gap-3 rounded-full border border-white/12 bg-white/[0.05] px-5 py-3 text-xs font-black uppercase tracking-[0.16em] text-white/80 transition hover:border-neon/50 hover:text-white hover:shadow-neon"
            >
              <span className="grid size-6 place-items-center rounded-full bg-white text-sm font-black text-black">
                G
              </span>
              Продолжить через Google
            </button>

            <div className="space-y-3">
              <input
                value={form.email}
                onChange={(event) => updateField("email", event.target.value)}
                type="email"
                placeholder="Email"
                className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60 focus:shadow-neon"
              />
              {mode === "register" && (
                <input
                  value={form.username}
                  onChange={(event) => updateField("username", event.target.value)}
                  type="text"
                  placeholder="Логин / никнейм"
                  className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60 focus:shadow-neon"
                />
              )}
              <input
                value={form.password}
                onChange={(event) => updateField("password", event.target.value)}
                type="password"
                placeholder="Пароль"
                className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60 focus:shadow-neon"
              />
              {mode === "register" && (
                <input
                  value={form.repeatPassword}
                  onChange={(event) => updateField("repeatPassword", event.target.value)}
                  type="password"
                  placeholder="Повтори пароль"
                  className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60 focus:shadow-neon"
                />
              )}
            </div>

            {error && <p className="mt-4 text-sm font-bold text-acid">{error}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-6 w-full rounded-full border border-neon/70 bg-neon/22 px-6 py-4 text-xs font-black uppercase tracking-[0.18em] text-white shadow-neon transition hover:bg-acid/25 hover:shadow-neon-strong"
            >
              {isSubmitting ? "Загрузка..." : mode === "register" ? "Зарегистрироваться" : "Войти"}
            </button>
          </form>
        </motion.div>
      </div>
    </section>
  );
}
