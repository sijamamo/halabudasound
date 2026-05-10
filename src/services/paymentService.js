import { supabase } from "../lib/supabaseClient.js";

export async function startFondyPayment({ account, paymentKind, planType, title, price, successPage = "profile" }) {
  if (!supabase) {
    throw new Error("Supabase не настроен. Без него Fondy оплату не создать.");
  }

  if (!account?.id) {
    throw new Error("Сначала нужно войти в аккаунт.");
  }

  const amount = Number(price);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Некорректная сумма оплаты.");
  }

  const { data, error } = await supabase.functions.invoke("create-fondy-payment", {
    body: {
      paymentKind,
      planType,
      title,
      amount,
      currency: "USD",
      successUrl: `${window.location.origin}/#${successPage}`,
      cancelUrl: window.location.href,
      customerName: account.username,
      customerAvatar: account.avatar
    }
  });

  if (error) {
    console.error("Fondy payment function failed:", error);
    throw new Error(getCheckoutErrorMessage(error));
  }

  if (!data?.url) {
    throw new Error("Fondy не вернул ссылку на оплату.");
  }

  window.location.href = data.url;
}

export const startStripeCheckout = startFondyPayment;

export async function getUserBalance(userId) {
  if (!supabase || !userId) return 0;

  const { data, error } = await supabase
    .from("user_balances")
    .select("balance")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.warn("User balance load failed:", error);
    return 0;
  }

  return Number(data?.balance || 0);
}

function getCheckoutErrorMessage(error) {
  const message = `${error.message || ""}`.toLowerCase();

  if (message.includes("not found") || message.includes("failed to send")) {
    return "Функция create-fondy-payment ещё не задеплоена в Supabase.";
  }

  if (message.includes("unauthorized") || message.includes("jwt")) {
    return "Сессия истекла. Войди в аккаунт заново и повтори оплату.";
  }

  return error.message || "Не удалось создать оплату Fondy.";
}
