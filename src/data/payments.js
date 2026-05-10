export const topUpAmounts = [10, 25, 50, 100];

export const topUpPaymentLinks = {
  10: import.meta.env.VITE_STRIPE_TOPUP_10 || "",
  25: import.meta.env.VITE_STRIPE_TOPUP_25 || "",
  50: import.meta.env.VITE_STRIPE_TOPUP_50 || "",
  100: import.meta.env.VITE_STRIPE_TOPUP_100 || ""
};
