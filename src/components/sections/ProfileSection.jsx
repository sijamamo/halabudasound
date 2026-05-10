import { motion } from "framer-motion";
import { AlertCircle, ClipboardList, CreditCard, DollarSign, ImagePlus, PackageOpen, Upload, Wallet, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { releasePlanMeta, releaseStatusLabels } from "../../data/distribution.js";
import { mixServiceMeta, serviceOrderStatusLabels } from "../../data/serviceOrders.js";
import { topUpAmounts, topUpPaymentLinks } from "../../data/payments.js";
import { listUserPurchases } from "../../services/distributionService.js";
import { startFondyPayment } from "../../services/paymentService.js";
import { getCurrentStaffProfile, listUserServiceOrders } from "../../services/serviceOrdersService.js";
import { BackButton } from "../ui/BackButton.jsx";

export function ProfileSection({
  account,
  onBack,
  onUpdate,
  onLogout,
  onStartUpload,
  onStartServiceOrder,
  onOpenServiceChat,
  onOpenStaffPanel,
  onOpenDistributionRequests
}) {
  const [isProfileEditorOpen, setProfileEditorOpen] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(topUpAmounts[1]);
  const [customAmount, setCustomAmount] = useState("");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [purchases, setPurchases] = useState([]);
  const [serviceOrders, setServiceOrders] = useState([]);
  const [staffProfile, setStaffProfile] = useState(null);
  const [isLoadingPurchases, setLoadingPurchases] = useState(true);
  const [purchaseError, setPurchaseError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadPurchases = async () => {
      setLoadingPurchases(true);
      setPurchaseError("");

      try {
        const [nextPurchases, nextServiceOrders, nextStaffProfile] = await Promise.all([
          listUserPurchases(account.id),
          listUserServiceOrders(account.id),
          getCurrentStaffProfile(account.id).catch(() => null)
        ]);
        if (isMounted) {
          setPurchases(nextPurchases);
          setServiceOrders(nextServiceOrders);
          setStaffProfile(nextStaffProfile);
        }
      } catch (caughtError) {
        if (isMounted) {
          setPurchaseError(caughtError.message);
        }
      } finally {
        if (isMounted) {
          setLoadingPurchases(false);
        }
      }
    };

    loadPurchases();

    return () => {
      isMounted = false;
    };
  }, [account.id]);

  const startTopUp = async () => {
    const amount = customAmount ? Number(customAmount) : selectedAmount;

    if (!Number.isFinite(amount) || amount < 5) {
      setPaymentMessage("Минимальная сумма пополнения 5$.");
      return;
    }

    try {
      await startFondyPayment({
        account,
        paymentKind: "topup",
        planType: "balance_topup",
        title: `Пополнение баланса Halabuda Sound на ${amount}$`,
        price: amount,
        successPage: "profile"
      });
    } catch (caughtError) {
      const paymentLink = customAmount ? "" : topUpPaymentLinks[amount];
      if (paymentLink) {
        window.open(paymentLink, "_blank", "noopener,noreferrer");
        return;
      }
      setPaymentMessage(caughtError.message);
    }
  };
  const siteRoleLabel = staffProfile?.role === "admin"
    ? "Админ"
    : staffProfile?.role === "engineer"
      ? "Сотрудник"
      : "Фанат";

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-6 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
          <motion.div
            initial={{ opacity: 0, y: 24, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className="glass-panel rounded-[1.5rem] p-5 md:p-6"
          >
            <div className="flex items-center gap-4">
              <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border border-neon/50 bg-neon/15 shadow-neon">
                {account.avatar ? (
                  <img src={account.avatar} alt={account.username} className="h-full w-full object-cover" />
                ) : (
                  <Upload className="size-7 text-white" />
                )}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.25em] text-neon">
                  Мой профиль
                </p>
                <h2 className="mt-2 text-3xl font-black uppercase text-white">{account.username}</h2>
                <p className="mt-1 text-sm text-white/45">{account.email}</p>
                <span className="mt-3 inline-flex rounded-full border border-neon/35 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-neon">
                  {siteRoleLabel}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {staffProfile && (
                <button
                  type="button"
                  onClick={onOpenStaffPanel}
                  className="premium-button inline-flex w-full items-center justify-center gap-3 px-5 py-3"
                >
                  <ClipboardList className="size-5 text-neon" />
                  Просмотреть заявки
                </button>
              )}
              {staffProfile?.role === "admin" && (
                <button
                  type="button"
                  onClick={onOpenDistributionRequests}
                  className="premium-button inline-flex w-full items-center justify-center gap-3 px-5 py-3"
                >
                  <PackageOpen className="size-5 text-neon" />
                  Заявки на дистрибуцию
                </button>
              )}
              <button
                type="button"
                onClick={() => setProfileEditorOpen(true)}
                className="premium-button inline-flex w-full items-center justify-center gap-3 px-5 py-3"
              >
                <ImagePlus className="size-5 text-neon" />
                Редактировать профиль
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="premium-button-muted w-full px-5 py-3"
              >
                Выйти
              </button>
            </div>
          </motion.div>

          <div className="grid gap-4 md:grid-cols-2">
            <InfoCard title="План" value={account.plan} text="Сейчас базовый Free. Платные планы добавим позже." />
            <div className="glass-panel rounded-[1.5rem] p-5">
              <div className="mb-4 flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full border border-neon/40 bg-neon/12">
                  <Wallet className="size-5 text-white" />
                </div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                  Баланс
                </p>
              </div>
              <p className="text-4xl font-black text-white">${account.balance.toFixed(2)}</p>
              <div className="mt-5 grid grid-cols-4 gap-2">
                {topUpAmounts.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => {
                      setSelectedAmount(amount);
                      setCustomAmount("");
                      setPaymentMessage("");
                    }}
                    className={`cursor-pointer rounded-full border px-3 py-2 text-xs font-black transition duration-300 ease-out hover:-translate-y-px hover:scale-[1.02] hover:border-neon/60 hover:bg-neon/15 hover:text-white hover:shadow-neon active:translate-y-0 active:scale-[0.99] ${
                      selectedAmount === amount
                        ? "border-neon/70 bg-neon/20 text-white shadow-neon"
                        : "border-white/10 bg-white/[0.04] text-white/50"
                    }`}
                  >
                    ${amount}
                  </button>
                ))}
              </div>
              <input
                value={customAmount}
                onChange={(event) => {
                  setCustomAmount(event.target.value);
                  setPaymentMessage("");
                }}
                type="number"
                min="5"
                placeholder="Своя сумма от 5$"
                className="mt-3 w-full rounded-full border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60"
              />
              <button
                type="button"
                onClick={startTopUp}
                className="premium-button mt-3 inline-flex w-full items-center justify-center gap-3 px-4 py-3 tracking-[0.14em]"
              >
                <CreditCard className="size-4" />
                Пополнить через checkout
              </button>
              {paymentMessage && (
                <p className="mt-3 flex gap-2 rounded-2xl border border-acid/30 bg-acid/10 p-3 text-xs leading-5 text-white/65">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-acid" />
                  {paymentMessage}
                </p>
              )}
            </div>
            <div className="glass-panel rounded-[1.5rem] p-5 md:col-span-2">
              <div className="mb-4 flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full border border-neon/40 bg-neon/12">
                  <PackageOpen className="size-5 text-white" />
                </div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                  Мои услуги
                </p>
              </div>
              {isLoadingPurchases ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                  Загружаем услуги...
                </p>
              ) : purchaseError ? (
                <p className="rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/65">
                  {purchaseError}
                </p>
              ) : serviceOrders.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                  У вас пока нет купленных услуг.
                </p>
              ) : (
                <div className="grid gap-3">
                  {serviceOrders.map((order) => (
                    <ServiceOrderCard
                      key={order.id}
                      order={order}
                      onStart={() => onStartServiceOrder(order)}
                      onOpenChat={() => onOpenServiceChat(order)}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="glass-panel rounded-[1.5rem] p-5 md:col-span-2">
              <div className="mb-4 flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-full border border-neon/40 bg-neon/12">
                  <PackageOpen className="size-5 text-white" />
                </div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                  Мои покупки и загрузки
                </p>
              </div>
              {isLoadingPurchases ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                  Загружаем покупки...
                </p>
              ) : purchaseError ? (
                <p className="rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/65">
                  {purchaseError}
                </p>
              ) : purchases.length === 0 ? (
                <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                  У вас пока нет активных пакетов для загрузки. Выберите пакет в разделе
                  Дистрибуция.
                </p>
              ) : (
                <div className="grid gap-3">
                  {purchases.map((purchase) => (
                    <PurchaseCard
                      key={purchase.id}
                      purchase={purchase}
                      onStartUpload={() => onStartUpload(purchase)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {isProfileEditorOpen && (
        <ProfileEditorModal
          account={account}
          onClose={() => setProfileEditorOpen(false)}
          onSave={(patch) => {
            onUpdate(patch);
            setProfileEditorOpen(false);
          }}
        />
      )}
    </section>
  );
}

function PurchaseCard({ purchase, onStartUpload }) {
  const meta = releasePlanMeta[purchase.plan_type];
  const release = purchase.release;
  const isAvailable = purchase.status === "paid" && !release;
  const isDraft = release?.status === "draft";
  const canContinue = purchase.status === "paid" && isDraft;
  const canEdit = release && !["approved", "delivered"].includes(release.status);

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-black uppercase text-white">
              {isDraft ? "Черновик релиза" : release?.status === "review" ? "Релиз на рассмотрении" : meta?.label || purchase.plan_type}
            </p>
            <span className="rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neon">
              {release ? releaseStatusLabels[release.status] : purchase.status}
            </span>
          </div>
          <p className="mt-2 text-sm font-bold text-white/70">
            {release ? release.release_title || meta?.title : meta?.title}
          </p>
          <p className="mt-1 text-xs leading-5 text-white/45">
            ${purchase.price} • куплено {new Date(purchase.paid_at || purchase.created_at).toLocaleDateString("ru-RU")} • лимит {meta?.description}
          </p>
          {isDraft && (
            <p className="mt-1 text-xs leading-5 text-white/45">
              Последнее сохранение: {new Date(release.updated_at || release.created_at).toLocaleString("ru-RU")}
            </p>
          )}
        </div>
        {isAvailable || canContinue || canEdit ? (
          <button
            type="button"
            onClick={onStartUpload}
            className="premium-button min-h-11 px-5 tracking-[0.14em]"
          >
            {isAvailable ? "Начать загрузку" : canContinue ? "Продолжить заполнение" : "Редактировать релиз"}
          </button>
        ) : (
          <p className="text-sm font-bold text-white/45">
            {release ? releaseStatusLabels[release.status] : "Пакет использован"}
          </p>
        )}
      </div>
    </div>
  );
}

function ServiceOrderCard({ order, onStart, onOpenChat }) {
  const meta = mixServiceMeta[order.plan_type] || {};
  const isEditable = ["paid", "draft"].includes(order.status);
  const buttonLabel = order.status === "paid" ? "Начать" : order.status === "draft" ? "Продолжить" : "";
  const hasEngineer = ["accepted", "in_progress", "needs_changes", "completed"].includes(order.status) && order.assigned_engineer_id;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-lg font-black uppercase text-white">
              Сведение / Мастеринг
            </p>
            <span className="rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neon">
              {serviceOrderStatusLabels[order.status] || order.status}
            </span>
          </div>
          <p className="mt-2 text-sm font-bold text-white/70">
            {meta.label || order.plan_type}
          </p>
          <p className="mt-1 text-xs leading-5 text-white/45">
            ${order.price} • куплено {new Date(order.paid_at || order.created_at).toLocaleDateString("ru-RU")}
            {order.track_title ? ` • ${order.track_title}` : ""}
          </p>
          {order.status === "submitted" && (
            <p className="mt-2 text-xs font-bold leading-5 text-white/55">
              Заявка отправлена. Ожидайте, пока звукарь примет работу.
            </p>
          )}
          {hasEngineer && (
            <p className="mt-2 text-xs font-bold leading-5 text-white/55">
              Звукарь: {order.assigned_engineer_name || "назначен"}
            </p>
          )}
          {order.status === "completed" && (
            <p className="mt-2 text-xs font-bold leading-5 text-white/55">
              Заказ завершён и сохранён в истории.
            </p>
          )}
          {order.status === "rejected" && order.admin_notes && (
            <p className="mt-2 text-xs font-bold leading-5 text-white/55">
              Причина отклонения: {order.admin_notes}
            </p>
          )}
        </div>
        {isEditable ? (
          <button
            type="button"
            onClick={onStart}
            className="premium-button min-h-11 px-5 tracking-[0.14em]"
          >
            {buttonLabel}
          </button>
        ) : hasEngineer ? (
          <button
            type="button"
            onClick={onOpenChat}
            className="premium-button min-h-11 px-5 tracking-[0.14em]"
          >
            {order.status === "completed" ? "Открыть чат" : "Открыть чат со звукарем"}
          </button>
        ) : (
          <p className="text-sm font-bold text-white/45">
            {serviceOrderStatusLabels[order.status] || order.status}
          </p>
        )}
      </div>
    </div>
  );
}

function InfoCard({ title, value, text }) {
  return (
    <div className="glass-panel rounded-[1.5rem] p-5">
      <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">{title}</p>
      <p className="mt-4 text-4xl font-black uppercase text-white">{value}</p>
      <p className="mt-3 text-sm leading-6 text-white/50">{text}</p>
    </div>
  );
}

function ProfileEditorModal({ account, onClose, onSave }) {
  const [username, setUsername] = useState(account.username);
  const [preview, setPreview] = useState(account.avatar || "");
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const imageRef = useRef(null);

  const readFile = (file) => {
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Нужна картинка: JPG, PNG или WEBP.");
      return;
    }

    if (file.size > 12 * 1024 * 1024) {
      setError("Файл слишком большой. Для сайта лучше до 12 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setError("");
    };
    reader.readAsDataURL(file);
  };

  const cropAvatar = () => {
    if (!preview) {
      onSave({ username });
      return;
    }

    const image = imageRef.current;
    if (!image) {
      onSave({ username, avatar: preview });
      return;
    }

    const outputSize = 512;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    canvas.width = outputSize;
    canvas.height = outputSize;

    const imageAspect = image.naturalWidth / image.naturalHeight;
    const coverWidth = imageAspect > 1 ? outputSize * imageAspect : outputSize;
    const coverHeight = imageAspect > 1 ? outputSize : outputSize / imageAspect;
    const drawWidth = coverWidth * zoom;
    const drawHeight = coverHeight * zoom;
    const drawX = (outputSize - drawWidth) / 2 + offsetX * outputSize * 0.35;
    const drawY = (outputSize - drawHeight) / 2 + offsetY * outputSize * 0.35;

    context.fillStyle = "#050505";
    context.fillRect(0, 0, outputSize, outputSize);
    context.drawImage(image, drawX, drawY, drawWidth, drawHeight);

    onSave({
      username,
      avatar: canvas.toDataURL("image/jpeg", 0.88)
    });
  };

  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 px-5 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, filter: "blur(12px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        className="glass-panel w-full max-w-lg rounded-[1.5rem] p-5"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
              Аватарка
            </p>
            <h3 className="mt-2 text-2xl font-black uppercase text-white">Редактировать</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white"
          >
            <X className="size-5" />
          </button>
        </div>

        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder="Никнейм"
          className="mb-4 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60"
        />

        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            readFile(event.dataTransfer.files[0]);
          }}
          className={`grid min-h-56 place-items-center rounded-3xl border border-dashed p-5 text-center transition ${
            isDragging
              ? "border-neon/80 bg-neon/15 shadow-neon"
              : "border-white/15 bg-white/[0.04]"
          }`}
        >
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) => readFile(event.target.files[0])}
          />
          {preview ? (
            <div className="relative size-52 overflow-hidden rounded-full border border-neon/50 bg-black shadow-neon">
              <img
                ref={imageRef}
                src={preview}
                alt="Предпросмотр аватарки"
                className="h-full w-full object-cover"
                style={{
                  transform: `translate(${offsetX * 35}%, ${offsetY * 35}%) scale(${zoom})`
                }}
              />
              <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-inset ring-white/20" />
            </div>
          ) : (
            <div>
              <Upload className="mx-auto mb-4 size-9 text-neon" />
              <p className="text-sm font-bold text-white">Перетащи фото сюда</p>
              <p className="mt-2 text-xs text-white/45">или нажми, чтобы выбрать файл</p>
            </div>
          )}
        </label>

        {preview && (
          <div className="mt-4 grid gap-3">
            <label className="text-xs font-black uppercase tracking-[0.18em] text-white/55">
              Zoom
              <input
                type="range"
                min="1"
                max="2.4"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="mt-2 w-full accent-purple-500"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-black uppercase tracking-[0.18em] text-white/55">
                Сдвиг X
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={offsetX}
                  onChange={(event) => setOffsetX(Number(event.target.value))}
                  className="mt-2 w-full accent-purple-500"
                />
              </label>
              <label className="text-xs font-black uppercase tracking-[0.18em] text-white/55">
                Сдвиг Y
                <input
                  type="range"
                  min="-1"
                  max="1"
                  step="0.02"
                  value={offsetY}
                  onChange={(event) => setOffsetY(Number(event.target.value))}
                  className="mt-2 w-full accent-purple-500"
                />
              </label>
            </div>
          </div>
        )}

        {error && <p className="mt-3 text-sm font-bold text-acid">{error}</p>}

        <button
          type="button"
          onClick={cropAvatar}
          className="premium-button mt-5 w-full px-5 py-3"
        >
          Применить
        </button>
      </motion.div>
    </div>
  );
}
