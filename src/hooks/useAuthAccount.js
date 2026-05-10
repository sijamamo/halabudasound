import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient.js";
import { getUserBalance } from "../services/paymentService.js";

const storagePrefix = "halabuda-sound-profile";

const defaultProfile = {
  username: "",
  email: "",
  password: "",
  avatar: "",
  isEmailVerified: false,
  onboardingStep: "source",
  source: "",
  roles: [],
  plan: "Free",
  balance: 0,
  releases: []
};

export function useAuthAccount() {
  const [account, setAccount] = useState(null);
  const [isAuthLoading, setAuthLoading] = useState(Boolean(isSupabaseConfigured));

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        setAccount(buildAccountFromUser(data.session.user));
      }
      setAuthLoading(false);
    };

    loadSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAccount(buildAccountFromUser(session.user));
        return;
      }

      setAccount(null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!account?.id || !isSupabaseConfigured) {
      return;
    }

    let isMounted = true;
    getUserBalance(account.id).then((balance) => {
      if (isMounted) {
        setAccount((current) => (current?.id === account.id ? { ...current, balance } : current));
      }
    });

    return () => {
      isMounted = false;
    };
  }, [account?.id]);

  const saveAccount = (nextAccount) => {
    setAccount(nextAccount);
    if (nextAccount.id) {
      window.localStorage.setItem(getStorageKey(nextAccount.id), JSON.stringify(nextAccount));
    }
  };

  const register = async ({ email, username, password }) => {
    assertSupabase();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          avatar: ""
        },
        emailRedirectTo: `${window.location.origin}/#verify-email`
      }
    });

    if (error) {
      throw new Error(getAuthErrorMessage(error));
    }

    const nextAccount = buildAccountFromUser(data.user, { email, username });

    saveAccount(nextAccount);
    return nextAccount;
  };

  const login = async ({ email, password }) => {
    assertSupabase();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      throw new Error(getAuthErrorMessage(error));
    }

    const nextAccount = buildAccountFromUser(data.user);
    saveAccount(nextAccount);
    return nextAccount;
  };

  const loginWithGoogle = async () => {
    assertSupabase();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin
      }
    });

    if (error) {
      throw new Error(getAuthErrorMessage(error));
    }
  };

  const refreshAccount = async () => {
    assertSupabase();

    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) {
      throw new Error("Сессия не найдена. Если ты подтверждаешь через код, нажми именно кнопку «Подтвердить код».");
    }

    const { data, error } = await supabase.auth.getUser();
    if (error) {
      throw new Error(getAuthErrorMessage(error));
    }

    const nextAccount = buildAccountFromUser(data.user);
    saveAccount(nextAccount);
    return nextAccount;
  };

  const resendVerificationEmail = async (email = account?.email) => {
    assertSupabase();

    if (!email) {
      throw new Error("Email не найден. Войди в аккаунт ещё раз.");
    }

    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/#verify-email`
      }
    });

    if (error) {
      throw new Error(getAuthErrorMessage(error));
    }

    return true;
  };

  const verifyEmailCode = async ({ email = account?.email, code }) => {
    assertSupabase();

    if (!email) {
      throw new Error("Email не найден. Войди в аккаунт ещё раз.");
    }

    const cleanCode = String(code || "").trim();
    if (!cleanCode) {
      throw new Error("Введи код из письма.");
    }

    let result = null;
    let lastError = null;

    for (const type of ["signup", "email"]) {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token: cleanCode,
        type
      });

      if (!error) {
        result = data;
        lastError = null;
        break;
      }

      lastError = error;
    }

    if (lastError) {
      throw new Error(getAuthErrorMessage(lastError));
    }

    const nextAccount = buildAccountFromUser(result.user || result.session?.user);
    saveAccount(nextAccount);
    return nextAccount;
  };

  const updateAccount = async (patch) => {
    const nextAccount = {
      ...account,
      ...patch
    };

    saveAccount(nextAccount);

    if (supabase && account?.id && (patch.username || patch.avatar)) {
      await supabase.auth.updateUser({
        data: {
          username: nextAccount.username,
          avatar: nextAccount.avatar
        }
      });
    }

    return nextAccount;
  };

  const logout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccount(null);
  };

  return {
    account,
    isAuthLoading,
    register,
    login,
    loginWithGoogle,
    refreshAccount,
    resendVerificationEmail,
    verifyEmailCode,
    logout,
    updateAccount
  };
}

function assertSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase не настроен. Добавь VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY в .env и перезапусти dev-сервер."
    );
  }
}

function getAuthErrorMessage(error) {
  const message = `${error.message || ""}`.toLowerCase();

  if (message.includes("rate limit") || message.includes("email rate limit")) {
    return "Supabase временно ограничил отправку писем. Подожди немного или подключи свой SMTP в Supabase.";
  }

  if (message.includes("auth session missing")) {
    return "Сессия не найдена. Для кода нажми «Подтвердить код», а не кнопку проверки ссылки.";
  }

  if (message.includes("token") || message.includes("otp")) {
    return "Код неверный или уже истёк. Запроси новый код и попробуй ещё раз.";
  }

  if (message.includes("invalid login credentials")) {
    return "Неверная почта или пароль.";
  }

  if (message.includes("already registered") || message.includes("already exists")) {
    return "Этот email уже зарегистрирован. Попробуй войти или используй другую почту.";
  }

  return error.message;
}

function getStorageKey(userId) {
  return `${storagePrefix}:${userId}`;
}

function buildAccountFromUser(user, fallback = {}) {
  if (!user) {
    return null;
  }

  const savedProfile = window.localStorage.getItem(getStorageKey(user.id));
  const localProfile = savedProfile ? JSON.parse(savedProfile) : {};
  const metadata = user.user_metadata || {};

  return {
    ...defaultProfile,
    ...localProfile,
    id: user.id,
    email: user.email || fallback.email || "",
    username:
      localProfile.username ||
      metadata.username ||
      metadata.full_name ||
      metadata.name ||
      fallback.username ||
      "Halabuda User",
    avatar: localProfile.avatar || metadata.avatar || metadata.avatar_url || "",
    isEmailVerified: Boolean(user.email_confirmed_at || user.confirmed_at),
    onboardingStep: localProfile.onboardingStep || "source",
    source: localProfile.source || "",
    roles: localProfile.roles || [],
    plan: localProfile.plan || "Free",
    balance: Number(localProfile.balance || 0),
    releases: localProfile.releases || []
  };
}
