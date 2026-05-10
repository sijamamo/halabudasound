export const revealTransition = {
  duration: 0.7,
  ease: [0.22, 1, 0.36, 1]
};

export const revealFromBottom = {
  hidden: { opacity: 0, y: 34, filter: "blur(10px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" }
};
