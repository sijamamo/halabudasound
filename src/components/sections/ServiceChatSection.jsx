import { CheckCircle2, MessageCircle, Send, Upload, X } from "lucide-react";
import { useEffect, useState } from "react";
import { serviceOrderStatusLabels } from "../../data/serviceOrders.js";
import {
  getCurrentStaffProfile,
  getServiceOrder,
  getStaffServiceOrder,
  listServiceOrderMessages,
  sendServiceOrderMessage,
  uploadServiceResultFile,
  confirmServiceOrderCompletion
} from "../../services/serviceOrdersService.js";
import { BackButton } from "../ui/BackButton.jsx";

export function ServiceChatSection({ account, orderId, mode = "user", onBack }) {
  const [order, setOrder] = useState(null);
  const [staffProfile, setStaffProfile] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isUploading, setUploading] = useState(false);
  const [isConfirming, setConfirming] = useState(false);
  const [isConfirmModalOpen, setConfirmModalOpen] = useState(false);

  const load = async () => {
    setError("");

    try {
      const profile = await getCurrentStaffProfile(account.id);
      setStaffProfile(profile);
      const nextOrder = mode === "staff"
        ? await getStaffServiceOrder(orderId)
        : await getServiceOrder({ userId: account.id, orderId });
      const nextMessages = await listServiceOrderMessages({ orderId });
      setOrder(nextOrder);
      setMessages(nextMessages);
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  useEffect(() => {
    load();
  }, [account.id, orderId, mode]);

  const send = async () => {
    if (!message.trim()) return;

    try {
      const senderRole = mode === "staff" ? staffProfile?.role || "engineer" : "user";
      await sendServiceOrderMessage({
        orderId,
        senderId: account.id,
        senderRole,
        message: message.trim()
      });
      setMessage("");
      await load();
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const sendResultFile = async (file) => {
    if (!file || mode !== "staff") return;

    setError("");
    setSuccessMessage("");
    setUploading(true);

    try {
      const senderRole = staffProfile?.role || "engineer";
      await uploadServiceResultFile({
        orderId,
        senderId: account.id,
        senderRole,
        file
      });
      setSuccessMessage("Файл отправлен клиенту в чат.");
      await load();
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setUploading(false);
    }
  };

  const confirmCompletion = async () => {
    if (!order || mode !== "user") return;

    setError("");
    setSuccessMessage("");
    setConfirming(true);

    try {
      const completedOrder = await confirmServiceOrderCompletion({ userId: account.id, orderId: order.id });
      setOrder((current) => ({ ...current, ...completedOrder, status: "completed" }));
      setSuccessMessage("Заказ подтверждён и закрыт. Он останется в истории.");
      setConfirmModalOpen(false);
      await load();
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setConfirming(false);
    }
  };

  const canUserConfirm = mode === "user" && ["accepted", "in_progress", "needs_changes"].includes(order?.status);
  const canStaffUpload = mode === "staff" && order && order.status !== "completed" && order.status !== "rejected";
  const clientName = order?.customer_name || order?.artist_name || "Клиент";
  const clientAvatar = order?.customer_avatar || "";
  const engineerName = order?.assigned_engineer_name || staffProfile?.display_name || "Звукарь";
  const chatPartner = mode === "staff"
    ? { name: clientName, avatar: clientAvatar, label: "Клиент" }
    : { name: engineerName, avatar: "", label: "Звукарь" };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-5xl">
        <BackButton onClick={onBack} />
        <div className="glass-panel overflow-hidden rounded-[1.5rem]">
          <div className="border-b border-white/10 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">
                  Чат
                </p>
                <h2 className="mt-2 text-3xl font-black uppercase text-white">
                  {order?.track_title || "Сведение / Мастеринг"}
                </h2>
                <p className="mt-2 text-sm text-white/50">
                  {order ? serviceOrderStatusLabels[order.status] : "Загружаем..."}
                </p>
              </div>
              {order && (
                <div className="flex items-center gap-3 rounded-2xl border border-neon/25 bg-neon/10 px-4 py-3 shadow-neon">
                  <ChatAvatar name={chatPartner.name} avatar={chatPartner.avatar} />
                  <div className="text-left">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-neon">
                      {chatPartner.label}
                    </p>
                    <p className="mt-1 max-w-[14rem] truncate text-sm font-black uppercase text-white">
                      {chatPartner.name}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {error && <p className="m-5 rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/70">{error}</p>}
          {successMessage && (
            <p className="m-5 rounded-2xl border border-neon/30 bg-neon/10 p-4 text-sm font-bold text-white/75">
              {successMessage}
            </p>
          )}
          {order?.status === "completed" && (
            <div className="m-5 rounded-2xl border border-neon/35 bg-neon/12 p-4 text-sm font-bold text-white/75 shadow-neon">
              Заказ выполнен. Чат остаётся доступным для истории и финальных вопросов.
            </div>
          )}

          <div className="max-h-[52vh] min-h-[20rem] space-y-3 overflow-y-auto p-5">
            {messages.map((item) => {
              if (isCompletionSystemMessage(item.message)) {
                return <SystemNotice key={item.id} text="Заказ выполнен. Клиент подтвердил выполнение работы." />;
              }

              const mine = item.sender_id === account.id;
              const senderName = getSenderName({ item, account, order, staffProfile });
              const senderAvatar = getSenderAvatar({ item, account, order });
              return (
                <div key={item.id} className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}>
                  {!mine && <ChatAvatar name={senderName} avatar={senderAvatar} small />}
                  <div className={`max-w-[78%] rounded-2xl border p-3 ${
                    mine
                      ? "border-neon/45 bg-neon/18 text-white shadow-neon"
                      : "border-white/10 bg-white/[0.05] text-white/75"
                  }`}>
                    <p className="text-[10px] font-black uppercase tracking-[0.16em] text-white/40">
                      {senderName}
                    </p>
                    <MessageText text={item.message} />
                    <p className="mt-2 text-[10px] text-white/35">
                      {new Date(item.created_at).toLocaleString("ru-RU")}
                    </p>
                  </div>
                  {mine && <ChatAvatar name={senderName} avatar={senderAvatar} small />}
                </div>
              );
            })}
            {messages.length === 0 && (
              <div className="grid min-h-56 place-items-center text-center text-white/45">
                <div>
                  <MessageCircle className="mx-auto mb-3 size-8 text-neon" />
                  Сообщений пока нет.
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-white/10 p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              {canStaffUpload && (
                <label className={`premium-button-muted min-h-11 cursor-pointer px-5 text-xs ${isUploading ? "pointer-events-none opacity-60" : ""}`}>
                  <Upload className="size-4" />
                  {isUploading ? "Отправляем файл..." : "Отправить WAV/MP3"}
                  <input
                    type="file"
                    accept="audio/wav,audio/mpeg,.wav,.mp3"
                    className="hidden"
                    onChange={(event) => sendResultFile(event.target.files?.[0])}
                  />
                </label>
              )}
              {canUserConfirm && (
                <button
                  type="button"
                  onClick={() => setConfirmModalOpen(true)}
                  disabled={isConfirming}
                  className="premium-button min-h-11 px-5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCircle2 className="size-4" />
                  {isConfirming ? "Закрываем..." : "Подтвердить выполнение заказа"}
                </button>
              )}
            </div>
            <div className="flex gap-3">
              <input
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") send();
                }}
                placeholder="Написать сообщение..."
                className="min-h-12 flex-1 rounded-full border border-white/10 bg-black/35 px-5 text-sm text-white outline-none placeholder:text-white/35 focus:border-neon/60"
              />
              <button type="button" onClick={send} className="premium-button min-h-12 px-5">
                <Send className="size-4" />
                Отправить
              </button>
            </div>
          </div>
        </div>
      </div>
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/80 px-5 backdrop-blur-xl">
          <div className="glass-panel w-full max-w-lg rounded-[1.5rem] p-5">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                  Подтверждение заказа
                </p>
                <h3 className="mt-2 text-2xl font-black uppercase text-white">
                  Вы подтверждаете выполнение заказа?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white transition hover:border-neon/50"
              >
                <X className="size-5" />
              </button>
            </div>
            <p className="text-sm leading-6 text-white/60">
              После подтверждения заказ перейдёт в выполненные. Чат останется доступен у тебя и у звукаря.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={confirmCompletion}
                disabled={isConfirming}
                className="premium-button min-h-12 px-5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isConfirming ? "Закрываем..." : "Да, подтверждаю"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={isConfirming}
                className="premium-button-muted min-h-12 px-5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Нет, вернуться
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function SystemNotice({ text }) {
  return (
    <div className="flex justify-center">
      <div className="rounded-full border border-neon/35 bg-neon/12 px-4 py-2 text-center text-[11px] font-black uppercase tracking-[0.12em] text-white/75 shadow-neon">
        {text}
      </div>
    </div>
  );
}

function isCompletionSystemMessage(text) {
  return text === "Заказ выполнен. Клиент подтвердил выполнение работы.";
}

function ChatAvatar({ name, avatar, small = false }) {
  const sizeClass = small ? "size-9 text-xs" : "size-12 text-sm";
  const initial = (name || "H").trim().charAt(0).toUpperCase();

  return (
    <div className={`grid shrink-0 place-items-center overflow-hidden rounded-full border border-neon/45 bg-neon/18 font-black text-white shadow-neon ${sizeClass}`}>
      {avatar ? (
        <img src={avatar} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span>{initial}</span>
      )}
    </div>
  );
}

function getSenderName({ item, account, order, staffProfile }) {
  if (item.sender_id === account.id) return account.username || account.email || "Вы";
  if (item.sender_role === "user") return order?.customer_name || order?.artist_name || "Клиент";
  return order?.assigned_engineer_name || staffProfile?.display_name || "Звукарь";
}

function getSenderAvatar({ item, account, order }) {
  if (item.sender_id === account.id) return account.avatar || "";
  if (item.sender_role === "user") return order?.customer_avatar || "";
  return "";
}

function MessageText({ text }) {
  const parts = text.split(/(https?:\/\/\S+)/g);

  return (
    <p className="mt-1 whitespace-pre-wrap text-sm leading-6">
      {parts.map((part, index) => {
        if (!part.startsWith("http")) return <span key={`${part}-${index}`}>{part}</span>;

        return (
          <a
            key={`${part}-${index}`}
            href={part}
            target="_blank"
            rel="noreferrer"
            className="font-black text-neon underline decoration-neon/40 underline-offset-4"
          >
            Скачать файл
          </a>
        );
      })}
    </p>
  );
}
