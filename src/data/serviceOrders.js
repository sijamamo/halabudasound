export const mixServiceMeta = {
  basic_mix: {
    label: "BASIC MIX",
    title: "Сведение / Мастеринг",
    price: 30,
    deadlineText: "4–7 дней",
    stripeUrl: import.meta.env.VITE_STRIPE_BASIC_MIX_URL || ""
  },
  halabuda_mix: {
    label: "HALABUDA MIX",
    title: "Сведение / Мастеринг",
    price: 70,
    deadlineText: "1–3 дня",
    stripeUrl: import.meta.env.VITE_STRIPE_HALABUDA_MIX_URL || ""
  }
};

export const serviceOrderStatusLabels = {
  paid: "Ожидает заполнения",
  draft: "Черновик",
  submitted: "Отправлено звукарям",
  accepted: "Взято в работу",
  in_progress: "В работе",
  needs_changes: "Нужны правки",
  completed: "Готово",
  rejected: "Отклонено",
  cancelled: "Отменено"
};
