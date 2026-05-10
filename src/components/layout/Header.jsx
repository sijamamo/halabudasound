import { LogIn, Menu, UserRound, Wallet, X } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { navigationItems } from "../../data/navigation.js";
import { LogoMark } from "../ui/LogoMark.jsx";

export function Header({
  activePage,
  onNavigate,
  onHomeClick,
  onConcertClick,
  account,
  onProfileClick
}) {
  const [isOpen, setIsOpen] = useState(false);

  const handleMobileClick = () => setIsOpen(false);
  const openProfile = () => {
    onProfileClick();
  };
  const openPage = (page) => {
    onNavigate(page);
    handleMobileClick();
  };

  return (
    <header className="fixed left-0 right-0 top-0 z-50 px-4 py-4 md:px-8">
      <nav className="glass-panel mx-auto flex max-w-[92rem] items-center gap-5 rounded-full px-3 py-3 xl:gap-6">
        <button type="button" onClick={onHomeClick} aria-label="Halabuda Sound" className="shrink-0">
          <LogoMark />
        </button>

        <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 px-3 xl:gap-4 xl:px-5 lg:flex">
          {navigationItems.map((item) => (
            <button
              key={item.page}
              type="button"
              onClick={() => onNavigate(item.page)}
              className={`min-h-12 whitespace-nowrap rounded-full border px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.12em] transition hover:border-neon/60 hover:bg-neon/16 hover:text-white hover:shadow-neon xl:px-4 xl:text-xs xl:tracking-[0.16em] ${
                activePage === item.page || (item.page === "services" && activePage === "distribution")
                  ? "border-neon/70 bg-neon/20 text-white shadow-neon"
                  : "border-neon/25 bg-neon/8 text-white/80"
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onConcertClick}
            className="min-h-12 whitespace-nowrap rounded-full border border-neon/40 bg-neon/10 px-3 py-3 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-white transition hover:bg-neon/25 hover:shadow-neon xl:px-4 xl:text-xs xl:tracking-[0.16em]"
          >
            Концерты
          </button>
        </div>

        <div className="ml-auto hidden shrink-0 items-center gap-4 md:flex">
          {account && (
            <div className="inline-flex min-h-12 min-w-[7.2rem] items-center justify-center gap-2 rounded-full border border-neon/35 bg-black/40 px-4 text-xs font-black uppercase tracking-[0.14em] text-white shadow-neon">
              <Wallet className="size-4 text-neon" />
              ${account.balance.toFixed(2)}
            </div>
          )}
          <button
            type="button"
            onClick={openProfile}
            onPointerUp={openProfile}
            className={`inline-flex min-h-12 min-w-[10.6rem] items-center justify-center gap-2 rounded-full border px-5 py-3 text-xs font-black uppercase tracking-[0.16em] transition hover:border-neon/70 hover:bg-neon/25 hover:text-white hover:shadow-neon-strong ${
              ["auth", "verify-email", "onboarding", "profile"].includes(activePage)
                ? "border-neon/80 bg-neon/25 text-white shadow-neon-strong"
                : account
                  ? "border-neon/45 bg-neon/12 text-white"
                  : "border-acid/70 bg-acid/18 text-white shadow-neon"
            }`}
          >
            {account ? <UserRound className="size-4" /> : <LogIn className="size-4" />}
            <span>{account ? "Мой профиль" : "Зарегаться / Войти"}</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="Открыть меню"
          onClick={() => setIsOpen((value) => !value)}
          className="grid size-12 place-items-center justify-self-end rounded-full border border-white/10 bg-white/[0.06] text-white md:hidden"
        >
          {isOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -12, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="glass-panel mx-auto mt-3 max-w-7xl rounded-3xl p-3 md:hidden"
        >
          {[
            ...navigationItems,
            { label: "Концерты", page: "concerts" },
            ...(account ? [{ label: `Баланс $${account.balance.toFixed(2)}`, page: "balance" }] : []),
            { label: account ? "Мой профиль" : "Зарегаться / Войти", page: "profile" }
          ].map((item) =>
            item.label === "Концерты" ? (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onConcertClick();
                  handleMobileClick();
                }}
                className="block w-full rounded-2xl px-4 py-4 text-left text-sm font-black uppercase tracking-[0.18em] text-white"
              >
                {item.label}
              </button>
            ) : item.page === "balance" ? (
              <div
                key={item.page}
                className="block rounded-2xl border border-neon/30 bg-black/35 px-4 py-4 text-sm font-black uppercase tracking-[0.18em] text-neon"
              >
                {item.label}
              </div>
            ) : item.page === "profile" ? (
              <button
                key={item.page}
                type="button"
                onClick={() => {
                  onProfileClick();
                  handleMobileClick();
                }}
                className="block w-full rounded-2xl border border-neon/20 bg-neon/8 px-4 py-4 text-left text-sm font-black uppercase tracking-[0.18em] text-white/85"
              >
                {item.label}
              </button>
            ) : (
              <a
                key={item.page}
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  openPage(item.page);
                }}
                className="block rounded-2xl border border-neon/20 bg-neon/8 px-4 py-4 text-sm font-black uppercase tracking-[0.18em] text-white/85"
              >
                {item.label}
              </a>
            )
          )}
        </motion.div>
      )}
    </header>
  );
}
