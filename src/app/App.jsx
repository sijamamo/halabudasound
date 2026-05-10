import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Header } from "../components/layout/Header.jsx";
import { HeroSection } from "../components/sections/HeroSection.jsx";
import { ServicesSection } from "../components/sections/ServicesSection.jsx";
import { DistributionSection } from "../components/sections/DistributionSection.jsx";
import { MixingMasteringSection } from "../components/sections/MixingMasteringSection.jsx";
import { MixingOrderSection } from "../components/sections/MixingOrderSection.jsx";
import { AdminServicesSection } from "../components/sections/AdminServicesSection.jsx";
import { AdminDistributionSection } from "../components/sections/AdminDistributionSection.jsx";
import { StaffSection } from "../components/sections/StaffSection.jsx";
import { ServiceChatSection } from "../components/sections/ServiceChatSection.jsx";
import { AboutSection } from "../components/sections/AboutSection.jsx";
import { CollaborationSection } from "../components/sections/CollaborationSection.jsx";
import { ReleasesSection } from "../components/sections/ReleasesSection.jsx";
import { AuthSection } from "../components/sections/AuthSection.jsx";
import { OnboardingSection } from "../components/sections/OnboardingSection.jsx";
import { ProfileSection } from "../components/sections/ProfileSection.jsx";
import { ReleaseUploadSection } from "../components/sections/ReleaseUploadSection.jsx";
import { VerifyEmailSection } from "../components/sections/VerifyEmailSection.jsx";
import { ConcertToast } from "../components/ui/ConcertToast.jsx";
import { CursorGlow } from "../components/ui/CursorGlow.jsx";
import { LoadingScreen } from "../components/ui/LoadingScreen.jsx";
import { ParticlesBackground } from "../components/ui/ParticlesBackground.jsx";
import { useAuthAccount } from "../hooks/useAuthAccount.js";

const activeUploadStorageKey = "halabuda-active-upload-purchase";
const activeServiceOrderStorageKey = "halabuda-active-service-order";
const activeServiceChatModeStorageKey = "halabuda-active-service-chat-mode";
const activePageStorageKey = "halabuda-active-page";
const routePages = new Set([
  "home",
  "services",
  "distribution",
  "mixing-mastering",
  "mixing-order",
  "service-chat",
  "staff",
  "admin-services",
  "admin-distribution",
  "artists",
  "releases",
  "collaboration",
  "auth",
  "verify-email",
  "onboarding",
  "profile"
]);

const getInitialPage = () => {
  const hashPage = window.location.hash.replace("#", "");
  if (routePages.has(hashPage)) {
    return hashPage;
  }

  const savedPage = window.localStorage.getItem(activePageStorageKey);
  if (routePages.has(savedPage)) {
    return savedPage;
  }

  return "home";
};

const pageAnimation = {
  initial: { opacity: 0, y: 24, scale: 0.98, filter: "blur(14px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
  exit: { opacity: 0, y: -20, scale: 0.98, filter: "blur(14px)" },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
};

export function App() {
  const [isConcertToastVisible, setConcertToastVisible] = useState(false);
  const [activePage, setActivePage] = useState(getInitialPage);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [selectedServiceOrderId, setSelectedServiceOrderId] = useState(() => window.localStorage.getItem(activeServiceOrderStorageKey));
  const [serviceChatMode, setServiceChatMode] = useState(() => window.localStorage.getItem(activeServiceChatModeStorageKey) || "user");
  const {
    account,
    register,
    login,
    loginWithGoogle,
    refreshAccount,
    resendVerificationEmail,
    verifyEmailCode,
    logout,
    updateAccount
  } = useAuthAccount();

  const showConcertToast = () => {
    setConcertToastVisible(true);
    window.setTimeout(() => setConcertToastVisible(false), 4300);
  };

  const navigateTo = (page) => {
    if (page !== "release-upload") {
      window.localStorage.removeItem(activeUploadStorageKey);
      setSelectedPurchase(null);
    }

    if (!["mixing-order", "service-chat"].includes(page)) {
      window.localStorage.removeItem(activeServiceOrderStorageKey);
      window.localStorage.removeItem(activeServiceChatModeStorageKey);
      setSelectedServiceOrderId(null);
      setServiceChatMode("user");
    }

    if (routePages.has(page)) {
      window.localStorage.setItem(activePageStorageKey, page);
      window.history.replaceState(null, "", `#${page}`);
    }

    setActivePage(page);
  };

  useEffect(() => {
    window.localStorage.removeItem(activeUploadStorageKey);
    if (!["mixing-order", "service-chat"].includes(getInitialPage())) {
      window.localStorage.removeItem(activeServiceOrderStorageKey);
      window.localStorage.removeItem(activeServiceChatModeStorageKey);
      setSelectedServiceOrderId(null);
    }
    const initialPage = getInitialPage();
    window.localStorage.setItem(activePageStorageKey, initialPage);
    window.history.replaceState(null, "", `#${initialPage}`);

    const handleHashChange = () => {
      const nextPage = window.location.hash.replace("#", "");
      if (routePages.has(nextPage)) {
        window.localStorage.setItem(activePageStorageKey, nextPage);
        window.localStorage.removeItem(activeUploadStorageKey);
        if (!["mixing-order", "service-chat"].includes(nextPage)) {
          window.localStorage.removeItem(activeServiceOrderStorageKey);
          window.localStorage.removeItem(activeServiceChatModeStorageKey);
          setSelectedServiceOrderId(null);
          setServiceChatMode("user");
        }
        setSelectedPurchase(null);
        setActivePage(nextPage);
      }
    };

    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  const openHome = () => navigateTo("home");

  useEffect(() => {
    if (!account || !["auth", "verify-email"].includes(activePage)) {
      return;
    }

    if (!account.isEmailVerified) {
      navigateTo("verify-email");
      return;
    }

    if (account.onboardingStep !== "done") {
      navigateTo("onboarding");
      return;
    }

    navigateTo("profile");
  }, [account, activePage]);

  const openProfileFlow = () => {
    if (!account) {
      navigateTo("auth");
      return;
    }

    if (!account.isEmailVerified) {
      navigateTo("verify-email");
      return;
    }

    if (account.onboardingStep !== "done") {
      navigateTo("onboarding");
      return;
    }

    navigateTo("profile");
  };

  const handleRegister = async (data) => {
    await register(data);
    navigateTo("verify-email");
  };

  const handleLogin = async (data) => {
    const loggedAccount = await login(data);

    if (!loggedAccount.isEmailVerified) {
      navigateTo("verify-email");
      return;
    }

    if (loggedAccount.onboardingStep !== "done") {
      navigateTo("onboarding");
      return;
    }

    navigateTo("profile");
  };

  const handleGoogleAuth = async () => {
    await loginWithGoogle();
  };

  const handleLogout = async () => {
    window.localStorage.removeItem(activeUploadStorageKey);
    await logout();
    setSelectedPurchase(null);
    navigateTo("home");
  };

  const resetAuthFlow = async () => {
    window.localStorage.removeItem(activeUploadStorageKey);
    window.localStorage.removeItem(activeServiceOrderStorageKey);
    window.localStorage.removeItem(activeServiceChatModeStorageKey);
    await logout();
    setSelectedPurchase(null);
    setSelectedServiceOrderId(null);
    setServiceChatMode("user");
    navigateTo("auth");
  };

  const openReleaseUpload = (purchase) => {
    window.localStorage.setItem(activeUploadStorageKey, purchase.id);
    setSelectedPurchase(purchase);
    setActivePage("release-upload");
  };

  const openMixingOrder = (order) => {
    window.localStorage.setItem(activeServiceOrderStorageKey, order.id);
    setSelectedServiceOrderId(order.id);
    setActivePage("mixing-order");
    window.localStorage.setItem(activePageStorageKey, "mixing-order");
    window.history.replaceState(null, "", "#mixing-order");
  };

  const openServiceChat = (order, mode = "user") => {
    window.localStorage.setItem(activeServiceOrderStorageKey, order.id);
    window.localStorage.setItem(activeServiceChatModeStorageKey, mode);
    setSelectedServiceOrderId(order.id);
    setServiceChatMode(mode);
    setActivePage("service-chat");
    window.localStorage.setItem(activePageStorageKey, "service-chat");
    window.history.replaceState(null, "", "#service-chat");
  };

  const closeReleaseUpload = () => {
    window.localStorage.removeItem(activeUploadStorageKey);
    setSelectedPurchase(null);
    navigateTo("profile");
  };

  return (
    <main className="relative h-screen overflow-hidden bg-void text-white">
      <LoadingScreen />
      <ParticlesBackground />
      <CursorGlow />
      <Header
        activePage={activePage}
        onNavigate={navigateTo}
        onHomeClick={openHome}
        onConcertClick={showConcertToast}
        account={account}
        onProfileClick={openProfileFlow}
      />
      <AnimatePresence mode="wait">
        {activePage === "home" && (
          <motion.div key="home" {...pageAnimation}>
            <HeroSection
              onNavigate={navigateTo}
              onConcertClick={showConcertToast}
            />
          </motion.div>
        )}
        {activePage === "services" && (
          <motion.div key="services" {...pageAnimation}>
            <ServicesSection
              onBack={openHome}
              onNavigate={navigateTo}
            />
          </motion.div>
        )}
        {activePage === "distribution" && (
          <motion.div key="distribution" {...pageAnimation}>
            <DistributionSection
              account={account}
              onBack={() => navigateTo("services")}
              onRequireAuth={() => navigateTo("auth")}
              onPurchaseComplete={() => navigateTo("profile")}
            />
          </motion.div>
        )}
        {activePage === "mixing-mastering" && (
          <motion.div key="mixing-mastering" {...pageAnimation}>
            <MixingMasteringSection
              account={account}
              onBack={() => navigateTo("services")}
              onRequireAuth={() => navigateTo("auth")}
              onPurchaseComplete={() => navigateTo("profile")}
            />
          </motion.div>
        )}
        {activePage === "mixing-order" && account && selectedServiceOrderId && (
          <motion.div key="mixing-order" {...pageAnimation}>
            <MixingOrderSection
              account={account}
              orderId={selectedServiceOrderId}
              onBack={() => navigateTo("profile")}
              onComplete={() => navigateTo("profile")}
            />
          </motion.div>
        )}
        {activePage === "service-chat" && account && selectedServiceOrderId && (
          <motion.div key="service-chat" {...pageAnimation}>
            <ServiceChatSection
              account={account}
              orderId={selectedServiceOrderId}
              mode={serviceChatMode}
              onBack={() => navigateTo(serviceChatMode === "staff" ? "staff" : "profile")}
            />
          </motion.div>
        )}
        {activePage === "staff" && account && (
          <motion.div key="staff" {...pageAnimation}>
            <StaffSection
              account={account}
              onBack={openHome}
              onOpenChat={(order) => openServiceChat(order, "staff")}
            />
          </motion.div>
        )}
        {activePage === "admin-services" && (
          <motion.div key="admin-services" {...pageAnimation}>
            <AdminServicesSection onBack={openHome} />
          </motion.div>
        )}
        {activePage === "admin-distribution" && (
          <motion.div key="admin-distribution" {...pageAnimation}>
            <AdminDistributionSection onBack={openHome} />
          </motion.div>
        )}
        {activePage === "artists" && (
          <motion.div key="artists" {...pageAnimation}>
            <AboutSection onBack={openHome} />
          </motion.div>
        )}
        {activePage === "releases" && (
          <motion.div key="releases" {...pageAnimation}>
            <ReleasesSection onBack={openHome} />
          </motion.div>
        )}
        {activePage === "collaboration" && (
          <motion.div key="collaboration" {...pageAnimation}>
            <CollaborationSection onBack={openHome} />
          </motion.div>
        )}
        {activePage === "auth" && (
          <motion.div key="auth" {...pageAnimation}>
            <AuthSection
              onBack={openHome}
              onRegister={handleRegister}
              onLogin={handleLogin}
              onGoogleAuth={handleGoogleAuth}
            />
          </motion.div>
        )}
        {activePage === "verify-email" && account && (
          <motion.div key="verify-email" {...pageAnimation}>
            <VerifyEmailSection
              account={account}
              onBack={openHome}
              onVerify={async () => {
                const refreshedAccount = await refreshAccount();
                if (refreshedAccount.isEmailVerified) {
                  navigateTo("onboarding");
                  return true;
                }
                return false;
              }}
              onVerifyCode={async (code) => {
                const verifiedAccount = await verifyEmailCode({ code });
                if (verifiedAccount.isEmailVerified) {
                  navigateTo("onboarding");
                }
              }}
              onResend={async () => {
                await resendVerificationEmail(account.email);
              }}
              onResetAuth={resetAuthFlow}
            />
          </motion.div>
        )}
        {activePage === "onboarding" && account && (
          <motion.div key="onboarding" {...pageAnimation}>
            <OnboardingSection
              account={account}
              onBack={openHome}
              onSave={async (patch) => {
                const nextAccount = await updateAccount(patch);
                if (nextAccount.onboardingStep === "done") {
                  navigateTo("profile");
                }
              }}
            />
          </motion.div>
        )}
        {activePage === "profile" && account && (
          <motion.div key="profile" {...pageAnimation}>
            <ProfileSection
              account={account}
              onBack={openHome}
              onUpdate={updateAccount}
              onLogout={handleLogout}
              onStartUpload={openReleaseUpload}
              onStartServiceOrder={openMixingOrder}
              onOpenServiceChat={(order) => openServiceChat(order, "user")}
              onOpenStaffPanel={() => navigateTo("staff")}
              onOpenDistributionRequests={() => navigateTo("admin-distribution")}
            />
          </motion.div>
        )}
        {activePage === "release-upload" && account && selectedPurchase && (
          <motion.div key="release-upload" {...pageAnimation}>
            <ReleaseUploadSection
              account={account}
              purchase={selectedPurchase}
              onBack={closeReleaseUpload}
              onComplete={() => {
                window.localStorage.removeItem(activeUploadStorageKey);
                setSelectedPurchase(null);
                navigateTo("profile");
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isConcertToastVisible && <ConcertToast />}
      </AnimatePresence>
    </main>
  );
}
