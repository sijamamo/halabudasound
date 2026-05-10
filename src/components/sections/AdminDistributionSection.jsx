import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Disc3, ImageIcon, Music2, Save, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { releasePlanMeta, releaseStatusLabels } from "../../data/distribution.js";
import {
  listAdminDistributionReleases,
  updateAdminDistributionReleaseStatus
} from "../../services/distributionService.js";
import { BackButton } from "../ui/BackButton.jsx";

const adminStatusActions = [
  { status: "review", label: "На рассмотрении" },
  { status: "approved", label: "Одобрить" },
  { status: "delivered", label: "Доставлено" }
];

export function AdminDistributionSection({ onBack }) {
  const [releases, setReleases] = useState([]);
  const [selectedRelease, setSelectedRelease] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [isRejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const selectedCover = useMemo(
    () => selectedRelease?.assets?.find((asset) => asset.asset_type === "cover"),
    [selectedRelease]
  );

  const load = async () => {
    setError("");
    setLoading(true);

    try {
      const nextReleases = await listAdminDistributionReleases();
      setReleases(nextReleases);
      setSelectedRelease((current) => {
        if (!current) return nextReleases[0] || null;
        return nextReleases.find((release) => release.id === current.id) || nextReleases[0] || null;
      });
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async ({ status, adminNotes = "" }) => {
    if (!selectedRelease) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updatedRelease = await updateAdminDistributionReleaseStatus({
        releaseId: selectedRelease.id,
        status,
        adminNotes
      });
      const nextRelease = { ...selectedRelease, ...updatedRelease, tracks: selectedRelease.tracks, assets: selectedRelease.assets };
      setSelectedRelease(nextRelease);
      setReleases((current) => current.map((release) => (release.id === nextRelease.id ? nextRelease : release)));
      setSuccess(status === "approved" ? "Заявка одобрена." : status === "rejected" ? "Заявка отклонена." : "Статус обновлён.");
      setRejectModalOpen(false);
      setRejectReason("");
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <div className="mb-6">
          <p className="text-xs font-black uppercase tracking-[0.28em] text-neon">Админка</p>
          <h2 className="mt-2 text-4xl font-black uppercase text-white md:text-5xl">
            Заявки на дистрибуцию
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/55">
            Здесь собираются релизы, которые артисты отправили на проверку. Можно перевести заявку на рассмотрение, одобрить, отклонить или отметить доставленной.
          </p>
        </div>

        {error && (
          <p className="mb-4 rounded-2xl border border-acid/30 bg-acid/10 p-4 text-sm text-white/75">
            {error}
          </p>
        )}
        {success && (
          <p className="mb-4 rounded-2xl border border-neon/30 bg-neon/10 p-4 text-sm text-white/75">
            {success}
          </p>
        )}

        <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="glass-panel rounded-[1.5rem] p-5">
            <div className="mb-4 flex items-center gap-3">
              <div className="grid size-11 place-items-center rounded-full border border-neon/40 bg-neon/12">
                <Disc3 className="size-5 text-white" />
              </div>
              <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                Все заявки
              </p>
            </div>

            {isLoading ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                Загружаем заявки...
              </p>
            ) : releases.length === 0 ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm text-white/50">
                Заявок на дистрибуцию пока нет.
              </p>
            ) : (
              <div className="grid gap-3">
                {releases.map((release) => {
                  const meta = releasePlanMeta[release.release_type] || {};
                  const isActive = selectedRelease?.id === release.id;

                  return (
                    <button
                      key={release.id}
                      type="button"
                      onClick={() => {
                        setSelectedRelease(release);
                        setSuccess("");
                        setError("");
                      }}
                      className={`rounded-2xl border p-4 text-left transition duration-300 hover:-translate-y-px hover:border-neon/50 hover:bg-neon/10 hover:shadow-neon ${
                        isActive ? "border-neon/55 bg-neon/10 shadow-neon" : "border-white/10 bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-black uppercase text-white">
                          {release.release_title || "Без названия"}
                        </p>
                        <span className="rounded-full border border-neon/30 bg-neon/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-neon">
                          {releaseStatusLabels[release.status] || release.status}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-5 text-white/45">
                        {meta.label || release.release_type} • {release.artist_name || "артист не указан"} • {formatDate(release.updated_at || release.created_at)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <motion.div
            className="glass-panel rounded-[1.5rem] p-5"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {selectedRelease ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">
                      {releasePlanMeta[selectedRelease.release_type]?.label || selectedRelease.release_type}
                    </p>
                    <h3 className="mt-2 text-3xl font-black uppercase text-white">
                      {selectedRelease.release_title || "Без названия"}
                    </h3>
                    <p className="mt-2 text-sm text-white/50">
                      Артист: {selectedRelease.artist_name || "не указан"}
                    </p>
                  </div>
                  <span className="rounded-full border border-neon/35 bg-neon/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.18em] text-neon">
                    {releaseStatusLabels[selectedRelease.status] || selectedRelease.status}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 md:grid-cols-[0.72fr_1fr]">
                  <div className="overflow-hidden rounded-3xl border border-white/10 bg-black/35">
                    {selectedCover ? (
                      <img src={selectedCover.file_url} alt="Обложка релиза" className="aspect-square w-full object-cover" />
                    ) : (
                      <div className="grid aspect-square place-items-center text-white/35">
                        <ImageIcon className="size-10" />
                      </div>
                    )}
                  </div>
                  <div className="grid gap-2 text-sm leading-6 text-white/65">
                    <InfoRow label="Жанр" value={selectedRelease.primary_genre} />
                    <InfoRow label="Вторичный жанр" value={selectedRelease.secondary_genre} />
                    <InfoRow label="Язык" value={selectedRelease.language} />
                    <InfoRow label="Дата релиза" value={formatDate(selectedRelease.release_date)} />
                    <InfoRow label="Explicit" value={selectedRelease.explicit_content ? "Да" : "Нет"} />
                    <InfoRow label="Лейбл" value={selectedRelease.label_name} />
                    <InfoRow label="UPC" value={selectedRelease.upc} />
                    <InfoRow label="Copyright" value={selectedRelease.copyright_owner} />
                    <InfoRow label="Phonogram" value={selectedRelease.phonogram_copyright_owner} />
                  </div>
                </div>

                <div className="mt-5 rounded-3xl border border-white/10 bg-black/30 p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Music2 className="size-4 text-neon" />
                    <p className="text-xs font-black uppercase tracking-[0.2em] text-neon">Треки</p>
                  </div>
                  <div className="grid gap-2">
                    {selectedRelease.tracks?.length ? (
                      selectedRelease.tracks.map((track) => (
                        <div key={track.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-sm text-white/70">
                          {track.track_number}. {track.track_title || "Без названия"} — {track.artist_name || "артист не указан"}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-white/45">Треки не найдены.</p>
                    )}
                  </div>
                </div>

                {selectedRelease.admin_notes && (
                  <p className="mt-4 rounded-2xl border border-acid/25 bg-acid/10 p-4 text-sm leading-6 text-white/70">
                    Причина/заметка: {selectedRelease.admin_notes}
                  </p>
                )}

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {adminStatusActions.map((action) => (
                    <button
                      key={action.status}
                      type="button"
                      disabled={isSaving}
                      onClick={() => updateStatus({ status: action.status })}
                      className="premium-button min-h-12 px-5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {action.status === "approved" ? <CheckCircle2 className="size-4" /> : <Save className="size-4" />}
                      {isSaving ? "Сохраняем..." : action.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setRejectModalOpen(true)}
                    className="premium-button-muted min-h-12 px-5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <X className="size-4" />
                    Отклонить
                  </button>
                </div>
              </>
            ) : (
              <p className="text-sm text-white/50">Выбери заявку слева.</p>
            )}
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {isRejectModalOpen && (
          <motion.div
            className="fixed inset-0 z-50 grid place-items-center bg-black/75 px-5 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 18 }}
              className="glass-panel w-full max-w-xl rounded-[1.5rem] p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.24em] text-neon">Отклонение заявки</p>
                  <h3 className="mt-2 text-3xl font-black uppercase text-white">Укажи причину</h3>
                </div>
                <button type="button" onClick={() => setRejectModalOpen(false)} className="premium-button-muted size-11 p-0">
                  <X className="size-5" />
                </button>
              </div>
              <textarea
                value={rejectReason}
                onChange={(event) => setRejectReason(event.target.value)}
                placeholder="Например: обложка не подходит, не хватает аудио, неверные метаданные..."
                className="mt-5 min-h-36 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-neon/60"
              />
              <button
                type="button"
                disabled={isSaving}
                onClick={() => updateStatus({ status: "rejected", adminNotes: rejectReason || "Заявка отклонена без причины." })}
                className="premium-button mt-4 min-h-12 w-full px-5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Отклонить заявку
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function InfoRow({ label, value }) {
  return (
    <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <span className="text-white/35">{label}:</span> {value || "не указано"}
    </p>
  );
}

function formatDate(value) {
  if (!value) return "не указано";
  return new Date(value).toLocaleDateString("ru-RU");
}
