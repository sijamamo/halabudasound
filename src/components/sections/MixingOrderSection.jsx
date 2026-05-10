import { motion } from "framer-motion";
import { Archive, Check, FileArchive, Send, Trash2, Upload } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { mixServiceMeta } from "../../data/serviceOrders.js";
import {
  deleteServiceArchive,
  getServiceOrder,
  saveServiceOrderDraft,
  submitServiceOrder,
  uploadServiceArchive
} from "../../services/serviceOrdersService.js";
import { BackButton } from "../ui/BackButton.jsx";

const autosaveDelay = 700;

export function MixingOrderSection({ account, orderId, onBack, onComplete }) {
  const [order, setOrder] = useState(null);
  const [form, setForm] = useState({
    trackTitle: "",
    artistName: "",
    briefText: "",
    referenceLinks: "",
    desiredSound: ""
  });
  const [saveState, setSaveState] = useState("Черновик");
  const [error, setError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setUploading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    let isMounted = true;

    getServiceOrder({ userId: account.id, orderId })
      .then((nextOrder) => {
        if (!isMounted) return;
        setOrder(nextOrder);
        setForm({
          trackTitle: nextOrder.track_title || "",
          artistName: nextOrder.artist_name || "",
          briefText: nextOrder.brief_text || "",
          referenceLinks: nextOrder.reference_links || "",
          desiredSound: nextOrder.desired_sound || ""
        });
        setHasLoaded(true);
      })
      .catch((caughtError) => {
        if (isMounted) setError(caughtError.message);
      });

    return () => {
      isMounted = false;
      window.clearTimeout(saveTimer.current);
    };
  }, [account.id, orderId]);

  useEffect(() => {
    if (!hasLoaded || !order || !["paid", "draft"].includes(order.status)) return;

    window.clearTimeout(saveTimer.current);
    setSaveState("Сохраняем...");

    saveTimer.current = window.setTimeout(async () => {
      try {
        const nextOrder = await saveServiceOrderDraft({ userId: account.id, orderId, patch: form });
        setOrder(nextOrder);
        setSaveState("Черновик сохранён");
      } catch (caughtError) {
        setSaveState(`Не удалось сохранить: ${caughtError.message}`);
      }
    }, autosaveDelay);
  }, [account.id, form, hasLoaded, order, orderId]);

  const meta = useMemo(() => mixServiceMeta[order?.plan_type] || {}, [order?.plan_type]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const uploadArchive = async (file) => {
    if (!file) return;

    setUploading(true);
    setUploadError("");

    try {
      const nextOrder = await uploadServiceArchive({ userId: account.id, orderId, file });
      setOrder(nextOrder);
      setSaveState("Черновик сохранён");
    } catch (caughtError) {
      setUploadError(caughtError.message);
    } finally {
      setUploading(false);
    }
  };

  const deleteArchive = async () => {
    setUploadError("");

    try {
      const nextOrder = await deleteServiceArchive({ userId: account.id, order });
      setOrder(nextOrder);
      setSaveState("Черновик сохранён");
    } catch (caughtError) {
      setUploadError(caughtError.message);
    }
  };

  const saveNow = async () => {
    setError("");
    setSaveState("Сохраняем...");

    try {
      const nextOrder = await saveServiceOrderDraft({ userId: account.id, orderId, patch: form });
      setOrder(nextOrder);
      setSaveState("Черновик сохранён");
    } catch (caughtError) {
      setSaveState(`Не удалось сохранить: ${caughtError.message}`);
    }
  };

  const submit = async () => {
    setError("");
    await saveNow();

    try {
      await submitServiceOrder({ userId: account.id, orderId });
      onComplete();
    } catch (caughtError) {
      setError(caughtError.message);
    }
  };

  if (error && !order) {
    return (
      <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
        <div className="mx-auto max-w-3xl">
          <BackButton onClick={onBack} />
          <div className="glass-panel rounded-[1.5rem] p-6 text-white/70">{error}</div>
        </div>
      </section>
    );
  }

  if (!order) {
    return (
      <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
        <div className="mx-auto max-w-3xl">
          <BackButton onClick={onBack} />
          <div className="glass-panel rounded-[1.5rem] p-6 text-white/70">Загружаем заявку...</div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-6xl">
        <BackButton onClick={onBack} />
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">
              Заявка на услугу
            </p>
            <h2 className="mt-2 text-4xl font-black uppercase text-white">
              Сведение / Мастеринг
            </h2>
            <p className="mt-2 text-sm text-white/55">Пакет: {meta.label}</p>
          </div>
          <div className="rounded-full border border-neon/30 bg-neon/10 px-4 py-2 text-xs font-black uppercase tracking-[0.16em] text-neon">
            {saveState}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div className="glass-panel rounded-[1.5rem] p-5" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
            <h3 className="text-xl font-black uppercase text-white">Основная информация</h3>
            <div className="mt-5 grid gap-3">
              <Input label="Название трека" value={form.trackTitle} onChange={(value) => updateField("trackTitle", value)} />
              <Input label="Имя артиста / ник артиста" value={form.artistName} onChange={(value) => updateField("artistName", value)} />
              <Input label="Пакет" value={meta.label || ""} readOnly />
              <Input label="Срок выполнения" value={`Срок выполнения: ${order.deadline_text || meta.deadlineText || ""}`} readOnly />
              <Input label="Ссылки на референсы optional" value={form.referenceLinks} onChange={(value) => updateField("referenceLinks", value)} />
              <Input label="Желаемый звук / артисты-референсы optional" value={form.desiredSound} onChange={(value) => updateField("desiredSound", value)} />
            </div>
          </motion.div>

          <motion.div className="glass-panel rounded-[1.5rem] p-5" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <h3 className="text-xl font-black uppercase text-white">Файлы и ТЗ</h3>
            <div className="mt-5 rounded-3xl border border-dashed border-white/15 bg-white/[0.04] p-5">
              <div className="flex items-start gap-4">
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl border border-neon/35 bg-neon/12 shadow-neon">
                  <Archive className="size-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.12em] text-white">
                    Архив с дорожками
                  </p>
                  <ul className="mt-3 space-y-1 text-xs leading-5 text-white/55">
                    <li>ZIP, RAR или 7Z со всеми stems.</li>
                    <li>Вокал, бит, бэки, даблы и adlibs должны начинаться с одного места.</li>
                    <li>Файлы лучше подписать понятно: lead vocal, backs, beat, adlibs.</li>
                  </ul>
                </div>
              </div>

              {order.archive_url ? (
                <div className="mt-4 rounded-2xl border border-neon/30 bg-neon/10 p-4">
                  <div className="flex items-center gap-3">
                    <FileArchive className="size-5 text-neon" />
                    <div>
                      <p className="text-sm font-bold text-white">{order.archive_file_name}</p>
                      <p className="text-xs text-white/50">{formatFileSize(order.archive_file_size)}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ArchiveUploadButton disabled={isUploading} onUpload={uploadArchive}>
                      Заменить архив
                    </ArchiveUploadButton>
                    <button type="button" onClick={deleteArchive} className="premium-button-muted min-h-10 px-4 text-xs">
                      <Trash2 className="size-4" />
                      Удалить
                    </button>
                  </div>
                </div>
              ) : (
                <ArchiveUploadButton disabled={isUploading} onUpload={uploadArchive}>
                  {isUploading ? "Загружаем..." : "Загрузить архив"}
                </ArchiveUploadButton>
              )}
              {uploadError && <p className="mt-3 text-sm font-bold text-acid">{uploadError}</p>}
            </div>

            <textarea
              value={form.briefText}
              onChange={(event) => updateField("briefText", event.target.value)}
              placeholder="Опиши, как должен звучать трек: вайб, референсы, вокал, autotune, плотность мастера, эффекты..."
              className="mt-4 min-h-44 w-full resize-none rounded-3xl border border-white/10 bg-black/35 px-4 py-4 text-sm leading-6 text-white outline-none transition placeholder:text-white/35 focus:border-neon/60"
            />
          </motion.div>
        </div>

        {error && <p className="mt-4 rounded-2xl border border-acid/35 bg-acid/10 p-4 text-sm text-white/75">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={saveNow} className="premium-button-muted min-h-12 px-6">
            Сохранить черновик
          </button>
          <button type="button" onClick={submit} className="premium-button min-h-12 px-6">
            <Send className="size-4" />
            Отправить на сведение
          </button>
        </div>
      </div>
    </section>
  );
}

function Input({ label, value, onChange, type = "text", readOnly = false }) {
  return (
    <label className="block">
      <span className="text-[10px] font-black uppercase tracking-[0.18em] text-white/45">{label}</span>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(event) => onChange?.(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60"
      />
    </label>
  );
}

function ArchiveUploadButton({ children, disabled, onUpload }) {
  return (
    <label className="premium-button mt-4 inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 px-4 text-xs">
      <Upload className="size-4" />
      {children}
      <input
        type="file"
        accept=".zip,.rar,.7z,application/zip,application/x-rar-compressed,application/x-7z-compressed"
        disabled={disabled}
        className="hidden"
        onChange={(event) => onUpload(event.target.files[0])}
      />
    </label>
  );
}

function formatFileSize(size = 0) {
  if (!size) return "";
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}
