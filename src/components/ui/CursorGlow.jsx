import { useEffect, useRef } from "react";

export function CursorGlow() {
  const cursorRef = useRef(null);

  useEffect(() => {
    let frame = 0;

    const handleMouseMove = (event) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        if (!cursorRef.current) {
          return;
        }

        cursorRef.current.style.transform = `translate3d(${event.clientX - 18}px, ${
          event.clientY - 18
        }px, 0)`;
      });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <div
      ref={cursorRef}
      className="pointer-events-none fixed left-0 top-0 z-[80] hidden size-9 rounded-full border border-neon/45 bg-neon/10 shadow-neon will-change-transform md:block"
    />
  );
}
