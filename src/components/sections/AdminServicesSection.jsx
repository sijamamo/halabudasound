import { motion } from "framer-motion";
import { Download, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { mixServiceMeta, serviceOrderStatusLabels } from "../../data/serviceOrders.js";
import { listAdminServiceOrders, updateAdminServiceOrder } from "../../services/serviceOrdersService.js";
import { BackButton } from "../ui/BackButton.jsx";

const adminStatuses = ["submitted", "accepted", "in_progress", "needs_changes", "completed", "rejected", "cancelled"];

export function AdminServicesSection({ onBack }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [adminNotes, setAdminNotes] = useState("");
  const [status, setStatus] = useState("submitted");
  const [error, setError] = useState("");

  const load = async () => {
    setError("");
    try {
      const nextOrders = await listAdminServiceOrders();
      setOrders(nextOrders);
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openOrder = (order) => {
    setSelectedOrder(order);
    setAdminNotes(order.admin_notes || "");
    setStatus(order.status);
  };

  const save = async () => {
    if (!selectedOrder) return;

    try {
      const nextOrder = await updateAdminServiceOrder({
        orderId: selectedOrder.id,
        status,
        adminNotes
      });
      setSelectedOrder(nextOrder);
      setOrders((current) => current.map((order) => (order.id === nextOrder.id ? nextOrder : order)));
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <div className="mb-6">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">Админка</p>
          <h2 className="mt-2 text-4xl font-black uppercase text-white">Услуги</h2>
        </div>
        {error && <p className="mb-4 rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/70">{error}</p>}
        <div className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="glass-panel rounded-[1.5rem] p-5">
            <div className="grid gap-3">
              {orders.map((order) => {
                const meta = mixServiceMeta[order.plan_type] || {};
                return (
                  <button
                    key={order.id}
                    type="button"
                    onClick={() => openOrder(order)}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:border-neon/50 hover:bg-neon/10"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="font-black uppercase text-white">{order.track_title || "Без названия"}</p>
                      <span className="rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neon">
                        {serviceOrderStatusLabels[order.status] || order.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-white/45">
                      {new Date(order.created_at).toLocaleString("ru-RU")} • {meta.label} • {order.artist_name || "артист не указан"}
                    </p>
                  </button>
                );
              })}
              {orders.length === 0 && <p className="text-sm text-white/50">Заявок пока нет.</p>}
            </div>
          </div>

          <motion.div className="glass-panel rounded-[1.5rem] p-5" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
            {selectedOrder ? (
              <>
                <h3 className="text-2xl font-black uppercase text-white">{selectedOrder.track_title || "Заявка"}</h3>
                <div className="mt-4 space-y-2 text-sm leading-6 text-white/65">
                  <p>Пользователь: {selectedOrder.user_id}</p>
                  <p>Тариф: {mixServiceMeta[selectedOrder.plan_type]?.label}</p>
                  <p>Артист: {selectedOrder.artist_name || "не указан"}</p>
                  <p>Дедлайн: {selectedOrder.deadline || "не указан"}</p>
                  <p>Референсы: {selectedOrder.reference_links || "не указаны"}</p>
                  <p>Желаемый звук: {selectedOrder.desired_sound || "не указан"}</p>
                </div>
                <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-sm leading-6 text-white/70">
                  {selectedOrder.brief_text || "ТЗ не заполнено"}
                </div>
                {selectedOrder.archive_url && (
                  <a
                    href={selectedOrder.archive_url}
                    target="_blank"
                    rel="noreferrer"
                    className="premium-button mt-4 inline-flex min-h-11 items-center gap-2 px-5 text-xs"
                  >
                    <Download className="size-4" />
                    Скачать архив
                  </a>
                )}
                <label className="mt-4 block">
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">Статус</span>
                  <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none focus:border-neon/60"
                  >
                    {adminStatuses.map((item) => (
                      <option key={item} value={item}>{serviceOrderStatusLabels[item]}</option>
                    ))}
                  </select>
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(event) => setAdminNotes(event.target.value)}
                  placeholder="admin_notes"
                  className="mt-3 min-h-32 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none focus:border-neon/60"
                />
                <button type="button" onClick={save} className="premium-button mt-4 min-h-11 px-5">
                  <Save className="size-4" />
                  Сохранить
                </button>
              </>
            ) : (
              <p className="text-sm text-white/50">Выбери заявку слева.</p>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
