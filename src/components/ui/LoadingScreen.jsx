import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

export function LoadingScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-[90] grid place-items-center bg-black"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <motion.div
            className="text-center"
            initial={{ scale: 0.92, filter: "blur(12px)" }}
            animate={{ scale: 1, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mx-auto mb-6 size-16 rounded-full border border-neon/50 bg-neon/10 shadow-neon" />
            <p className="neon-text text-sm font-black uppercase tracking-[0.42em] text-white">
              Halabuda Sound
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
