import { Download, MessageCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { mixServiceMeta, serviceOrderStatusLabels } from "../../data/serviceOrders.js";
import {
  getCurrentStaffProfile,
  listStaffServiceOrders,
  updateEngineerServiceOrder
} from "../../services/serviceOrdersService.js";
import { BackButton } from "../ui/BackButton.jsx";

export function StaffSection({ account, onBack, onOpenChat }) {
  const [staffProfile, setStaffProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isRejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [isLoading, setLoading] = useState(true);

  const load = async () => {
    setError("");
    setLoading(true);

    try {
      const profile = await getCurrentStaffProfile(account.id);
      setStaffProfile(profile);

      if (!profile) {
        setOrders([]);
        return;
      }

      const nextOrders = await listStaffServiceOrders();
      setOrders(nextOrders);
      setSelectedOrder((current) => current ? nextOrders.find((order) => order.id === current.id) || current : null);
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    const intervalId = window.setInterval(() => {
      load();
    }, 12000);

    const handleFocus = () => {
      load();
    };

    window.addEventListener("focus", handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [account.id]);

  const changeStatus = async (status, adminNotes = "") => {
    if (!selectedOrder || !staffProfile) return;

    try {
      setError("");
      const nextOrder = await updateEngineerServiceOrder({
        orderId: selectedOrder.id,
        status,
        staffProfile,
        adminNotes
      });
      const patchedOrder = {
        ...selectedOrder,
        ...nextOrder,
        status,
        admin_notes: adminNotes || selectedOrder.admin_notes
      };
      setSelectedOrder(status === "rejected" ? null : patchedOrder);
      setOrders((current) => {
        if (status === "rejected") {
          return current.filter((order) => order.id !== selectedOrder.id);
        }

        return current.map((order) => (order.id === selectedOrder.id ? patchedOrder : order));
      });
      setSuccessMessage(status === "in_progress" ? "Заказ принят." : "Заказ отклонён.");
      setRejectModalOpen(false);
      setRejectReason("");
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  const rejectOrder = () => {
    if (!rejectReason.trim()) {
      setError("Укажи причину отклонения заказа.");
      return;
    }

    changeStatus("rejected", rejectReason.trim());
  };

  const queueOrders = orders.filter((order) => order.status === "submitted" && !order.assigned_engineer_id);
  const myOrders = orders.filter((order) => {
    const assignedToMe = order.assigned_engineer_id === account.id;
    const assignedToAdminView = staffProfile?.role === "admin" && order.assigned_engineer_id;
    return (assignedToMe || assignedToAdminView) && ["accepted", "in_progress", "needs_changes", "completed"].includes(order.status);
  });

  const isSelectedQueueOrder = selectedOrder?.status === "submitted" && !selectedOrder?.assigned_engineer_id;
  const isSelectedMyOrder = selectedOrder?.assigned_engineer_id;

  if (!isLoading && !staffProfile) {
    return (
      <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
        <div className="mx-auto max-w-3xl">
          <BackButton onClick={onBack} />
          <div className="glass-panel rounded-[1.5rem] p-8 text-center">
            <h2 className="text-3xl font-black uppercase text-white">Нет доступа</h2>
            <p className="mt-3 text-sm text-white/55">Эта страница доступна только работникам Halabuda Sound.</p>
            <div className="mx-auto mt-5 max-w-xl rounded-2xl border border-neon/25 bg-black/35 p-4 text-left">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-neon">
                Текущий аккаунт сайта
              </p>
              <p className="mt-3 break-all text-xs leading-5 text-white/60">
                user_id: {account.id}
              </p>
              <p className="mt-1 break-all text-xs leading-5 text-white/60">
                email: {account.email}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <div className="mb-6">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">Staff panel</p>
          <h2 className="mt-2 text-4xl font-black uppercase text-white">Заявки на сведение / мастеринг</h2>
          <p className="mt-2 text-sm text-white/50">
            {staffProfile?.display_name || staffProfile?.email} · {staffProfile?.role}
          </p>
        </div>

        {error && <p className="mb-4 rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/70">{error}</p>}
        {successMessage && (
          <p className="mb-4 rounded-2xl border border-neon/30 bg-neon/10 p-4 text-sm font-bold text-white/75">
            {successMessage}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-[1fr_0.95fr]">
          <div className="glass-panel rounded-[1.5rem] p-5">
            <div className="grid gap-3">
              <StaffOrderList
                title="Новые заявки"
                emptyText="Новых заявок пока нет."
                orders={queueOrders}
                selectedOrder={selectedOrder}
                onSelect={setSelectedOrder}
              />
              <StaffOrderList
                title="Мои заказы"
                emptyText="Принятых заказов пока нет."
                orders={myOrders}
                selectedOrder={selectedOrder}
                onSelect={setSelectedOrder}
              />
            </div>
          </div>

          <div className="glass-panel rounded-[1.5rem] p-5">
            {selectedOrder ? (
              <>
                <h3 className="text-2xl font-black uppercase text-white">{selectedOrder.track_title || "Заявка"}</h3>
                <div className="mt-4 space-y-2 text-sm leading-6 text-white/65">
                  <p>Артист: {selectedOrder.artist_name || "не указан"}</p>
                  <p>Тариф: {mixServiceMeta[selectedOrder.plan_type]?.label}</p>
                  <p>Срок выполнения: {selectedOrder.deadline_text || mixServiceMeta[selectedOrder.plan_type]?.deadlineText}</p>
                  <p>Дата покупки: {new Date(selectedOrder.paid_at || selectedOrder.created_at).toLocaleString("ru-RU")}</p>
                  <p>Дата отправки: {selectedOrder.submitted_at ? new Date(selectedOrder.submitted_at).toLocaleString("ru-RU") : "не отправлено"}</p>
                  <p>Референсы: {selectedOrder.reference_links || "не указаны"}</p>
                  <p>Желаемый звук: {selectedOrder.desired_sound || "не указан"}</p>
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-6 text-white/70">
                  {selectedOrder.brief_text || "ТЗ не заполнено"}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedOrder.archive_url && (
                    <a
                      href={selectedOrder.archive_url}
                      target="_blank"
                      rel="noreferrer"
                      className="premium-button inline-flex min-h-11 items-center gap-2 px-5 text-xs"
                    >
                      <Download className="size-4" />
                      Скачать архив
                    </a>
                  )}
                  {isSelectedMyOrder && (
                    <button
                      type="button"
                      onClick={() => onOpenChat(selectedOrder)}
                      className="premium-button-muted min-h-11 px-5 text-xs"
                    >
                      <MessageCircle className="size-4" />
                      Чат с клиентом
                    </button>
                  )}
                </div>
                {isSelectedQueueOrder && (
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => changeStatus("in_progress")}
                      className="premium-button min-h-11 px-4 text-xs"
                    >
                      Начать работу
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectModalOpen(true)}
                      className="premium-button-muted min-h-11 px-4 text-xs"
                    >
                      Отклонить
                    </button>
                  </div>
                )}
                {isSelectedMyOrder && selectedOrder.status !== "completed" && (
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onOpenChat(selectedOrder)}
                      className="premium-button min-h-11 px-4 text-xs"
                    >
                      Отправить работу
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChat(selectedOrder)}
                      className="premium-button-muted min-h-11 px-4 text-xs"
                    >
                      Открыть чат
                    </button>
                  </div>
                )}
                {selectedOrder.status === "completed" && (
                  <p className="mt-5 rounded-2xl border border-neon/25 bg-neon/10 p-4 text-sm font-bold text-white/70">
                    Заказ завершён и остался в истории.
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-white/50">Выбери заявку слева.</p>
            )}
          </div>
        </div>
      </div>
      {isRejectModalOpen && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/80 px-5 backdrop-blur-xl">
          <div className="glass-panel w-full max-w-lg rounded-[1.5rem] p-5">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                  Отклонение заказа
                </p>
                <h3 className="mt-2 text-2xl font-black uppercase text-white">
                  Укажи причину
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="grid size-10 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white transition hover:border-neon/50"
              >
                <X className="size-5" />
              </button>
            </div>
            <textarea
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Например: исходники повреждены, нет нужных дорожек, архив неполный..."
              className="min-h-40 w-full resize-none rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-white/35 focus:border-neon/60"
            />
            <button
              type="button"
              onClick={rejectOrder}
              className="premium-button mt-4 min-h-12 w-full px-5"
            >
              Отклонить заказ
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function StaffOrderList({ title, emptyText, orders, selectedOrder, onSelect }) {
  return (
    <div>
      <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-neon">{title}</p>
      <div className="grid gap-3">
        {orders.map((order) => {
          const meta = mixServiceMeta[order.plan_type] || {};
          const isActive = selectedOrder?.id === order.id;

          return (
            <button
              key={order.id}
              type="button"
              onClick={() => onSelect(order)}
              className={`rounded-2xl border p-4 text-left transition hover:border-neon/50 hover:bg-neon/10 ${
                isActive ? "border-neon/55 bg-neon/10 shadow-neon" : "border-white/10 bg-white/[0.04]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="font-black uppercase text-white">{order.track_title || "Без названия"}</p>
                <span className="rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neon">
                  {serviceOrderStatusLabels[order.status] || order.status}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-white/45">
                отправлено {order.submitted_at ? new Date(order.submitted_at).toLocaleString("ru-RU") : "не отправлено"} · {meta.label} · {order.artist_name || "артист не указан"} · срок {order.deadline_text || meta.deadlineText}
              </p>
              {order.assigned_engineer_name && (
                <p className="mt-1 text-xs font-bold text-white/45">
                  Звукарь: {order.assigned_engineer_name}
                </p>
              )}
            </button>
          );
        })}
        {orders.length === 0 && <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/50">{emptyText}</p>}
      </div>
    </div>
  );
}
