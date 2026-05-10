export function PrimaryButton({ children, onClick, href, variant = "solid" }) {
  const className =
    variant === "ghost"
      ? "border border-white/12 bg-white/[0.04] text-white hover:border-neon/60 hover:bg-neon/10 hover:shadow-neon"
      : "border border-neon/55 bg-neon/18 text-white shadow-neon backdrop-blur-xl hover:border-acid/80 hover:bg-acid/24 hover:shadow-neon-strong";

  const content = (
    <span
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 text-xs font-extrabold uppercase tracking-[0.14em] transition duration-300 md:min-h-12 md:px-6 md:text-sm ${className}`}
    >
      {children}
    </span>
  );

  if (href) {
    return (
      <a href={href} className="inline-flex" onClick={onClick}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className="inline-flex">
      {content}
    </button>
  );
}
