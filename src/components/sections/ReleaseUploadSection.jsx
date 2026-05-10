import { motion } from "framer-motion";
import { Check, FileAudio, ImagePlus, Loader2, Save, Trash2, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { genreOptions, languageOptions, releasePlanMeta } from "../../data/distribution.js";
import {
  deleteReleaseCover,
  getOrCreateDraftRelease,
  saveDraftRelease,
  saveReleaseAudio,
  saveReleaseCover,
  submitDraftRelease
} from "../../services/distributionService.js";
import { BackButton } from "../ui/BackButton.jsx";

const initialReleaseInfo = {
  releaseTitle: "",
  artistName: "",
  artistSpotifyStatus: "has",
  additionalArtists: [],
  labelName: "",
  primaryGenre: "",
  secondaryGenre: "",
  language: "",
  releaseDate: "",
  explicitContent: false,
  copyrightOwner: "",
  phonogramCopyrightOwner: "",
  upc: ""
};

export function ReleaseUploadSection({ account, purchase, onBack, onComplete }) {
  const [step, setStep] = useState(1);
  const [draftRelease, setDraftRelease] = useState(null);
  const [releaseInfo, setReleaseInfo] = useState(initialReleaseInfo);
  const [coverAsset, setCoverAsset] = useState(null);
  const [tracks, setTracks] = useState([createEmptyTrack()]);
  const [error, setError] = useState("");
  const [coverWarning, setCoverWarning] = useState("");
  const [coverUploadError, setCoverUploadError] = useState("");
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveError, setSaveError] = useState("");
  const [isDirty, setDirty] = useState(false);
  const [isDraftLoading, setDraftLoading] = useState(true);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isCoverUploading, setCoverUploading] = useState(false);
  const [uploadingTrackIndex, setUploadingTrackIndex] = useState(null);
  const didHydrate = useRef(false);
  const saveTimer = useRef(null);
  const meta = releasePlanMeta[purchase.plan_type];
  const trackLimit = meta.limit;

  const coverPreview = coverAsset?.file_url || "";
  const isSaving = saveStatus === "saving";

  const restoreDraft = useCallback(async () => {
    setDraftLoading(true);
    setError("");

    try {
      const draft = await getOrCreateDraftRelease({ userId: account.id, purchase });
      setDraftRelease(draft.release);
      setReleaseInfo(mapReleaseToForm(draft.release, draft.tracks));
      setCoverAsset(draft.assets.find((asset) => asset.asset_type === "cover") || null);
      setTracks(mapTracksToForm(draft.tracks, draft.assets, trackLimit));
      didHydrate.current = true;
      setDirty(false);
      setSaveStatus("idle");
      setSaveError("");
    } catch (caughtError) {
      setError(caughtError.message);
      setSaveError(caughtError.message);
      setSaveStatus("error");
    } finally {
      setDraftLoading(false);
    }
  }, [account.id, purchase]);

  const saveDraftNow = useCallback(async () => {
    if (!draftRelease || !didHydrate.current) {
      return;
    }

    setSaveStatus("saving");
    setSaveError("");

    try {
      await saveDraftRelease({
        userId: account.id,
        releaseId: draftRelease.id,
        releaseInfo,
        tracks,
        planType: purchase.plan_type
      });
      setDirty(false);
      setSaveStatus("saved");
      setSaveError("");
    } catch (caughtError) {
      setError(caughtError.message);
      setSaveError(caughtError.message);
      setSaveStatus("error");
    }
  }, [account.id, draftRelease, purchase.plan_type, releaseInfo, tracks]);

  useEffect(() => {
    restoreDraft();
  }, [restoreDraft]);

  useEffect(() => {
    if (!didHydrate.current || !draftRelease || !isDirty) {
      return;
    }

    setSaveStatus("saving");
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveDraftNow();
    }, 750);

    return () => window.clearTimeout(saveTimer.current);
  }, [draftRelease, isDirty, saveDraftNow]);

  useEffect(() => {
    const warnBeforeUnload = (event) => {
      if (!isDirty && !isSaving) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [isDirty, isSaving]);

  const markChanged = () => {
    setDirty(true);
    setError("");
  };

  const updateReleaseInfo = (field, value) => {
    setReleaseInfo((current) => ({ ...current, [field]: value }));
    markChanged();
  };

  const addArtist = () => {
    setReleaseInfo((current) => ({
      ...current,
      additionalArtists: [...current.additionalArtists, { id: crypto.randomUUID(), name: "", spotifyStatus: "has" }]
    }));
    markChanged();
  };

  const updateAdditionalArtist = (id, field, value) => {
    setReleaseInfo((current) => ({
      ...current,
      additionalArtists: current.additionalArtists.map((artist) =>
        artist.id === id ? { ...artist, [field]: value } : artist
      )
    }));
    markChanged();
  };

  const removeAdditionalArtist = (id) => {
    setReleaseInfo((current) => ({
      ...current,
      additionalArtists: current.additionalArtists.filter((artist) => artist.id !== id)
    }));
    markChanged();
  };

  const updateTrack = (index, field, value) => {
    setTracks((currentTracks) =>
      currentTracks.map((track, currentIndex) =>
        currentIndex === index ? { ...track, [field]: value } : track
      )
    );
    markChanged();
  };

  const addTrack = () => {
    if (tracks.length >= trackLimit) return;
    setTracks((currentTracks) => [...currentTracks, createEmptyTrack()]);
    markChanged();
  };

  const removeTrack = (index) => {
    if (tracks.length === 1) return;
    setTracks((currentTracks) => currentTracks.filter((_, currentIndex) => currentIndex !== index));
    markChanged();
  };

  const uploadCover = async (file) => {
    let activeRelease = draftRelease;

    console.log("cover file selected", {
      name: file?.name,
      type: file?.type,
      size: file?.size,
      userId: account.id,
      releaseId: activeRelease?.id,
      bucket: "release-covers"
    });

    if (!file) return;

    setCoverUploading(true);
    setError("");
    setCoverWarning("");
    setCoverUploadError("");
    setSaveError("");

    try {
      if (!activeRelease?.id) {
        const draft = await getOrCreateDraftRelease({ userId: account.id, purchase });
        activeRelease = draft.release;
        setDraftRelease(draft.release);
        setReleaseInfo(mapReleaseToForm(draft.release, draft.tracks));
        setTracks(mapTracksToForm(draft.tracks, draft.assets, trackLimit));
        didHydrate.current = true;
      }

      const validation = await validateCoverFile(file);
      console.log("cover image dimensions", validation.dimensions || null);
      if (validation.error) {
        setCoverUploadError(validation.error);
        setSaveStatus(coverAsset ? "saved" : "idle");
        return;
      }

      setCoverWarning(validation.warning || "");
      const asset = await saveReleaseCover({ userId: account.id, releaseId: activeRelease.id, file });
      setCoverAsset(asset);
      setDirty(false);
      setSaveStatus("saved");
      setSaveError("");
    } catch (caughtError) {
      console.error("Cover upload failed:", caughtError);
      setCoverUploadError(caughtError.message);
      setSaveStatus(coverAsset ? "saved" : "idle");
    } finally {
      setCoverUploading(false);
    }
  };

  const removeCover = async () => {
    if (!draftRelease || !coverAsset) return;

    setCoverUploading(true);
    setSaveStatus("saving");
    setError("");
    setCoverWarning("");
    setCoverUploadError("");
    setSaveError("");

    try {
      await deleteReleaseCover({ userId: account.id, releaseId: draftRelease.id, asset: coverAsset });
      setCoverAsset(null);
      setSaveStatus("idle");
    } catch (caughtError) {
      console.error("Cover upload failed:", caughtError);
      setError(caughtError.message);
      setSaveError(caughtError.message);
      setSaveStatus("error");
    } finally {
      setCoverUploading(false);
    }
  };

  const uploadTrackAudio = async (index, file) => {
    if (!file || !draftRelease) return;

    setUploadingTrackIndex(index);
    setSaveStatus("saving");
    setError("");
    setSaveError("");

    try {
      const asset = await saveReleaseAudio({ userId: account.id, releaseId: draftRelease.id, file });
      setTracks((currentTracks) =>
        currentTracks.map((track, currentIndex) =>
          currentIndex === index
            ? {
                ...track,
                audioUrl: asset.file_url,
                audioFileName: asset.file_name,
                audioMimeType: asset.mime_type,
                audioFileSize: asset.file_size
              }
            : track
        )
      );
      setDirty(true);
      setSaveStatus("saving");
    } catch (caughtError) {
      setError(caughtError.message);
      setSaveError(caughtError.message);
      setSaveStatus("error");
    } finally {
      setUploadingTrackIndex(null);
    }
  };

  const goNext = async () => {
    setError("");
    await saveDraftNow();
    setStep((currentStep) => Math.min(currentStep + 1, 4));
  };

  const jumpToStep = async (nextStep) => {
    setError("");
    await saveDraftNow();
    setStep(nextStep);
  };

  const submit = async (status) => {
    if (status === "submitted") {
      const validationError =
        validateStep(1, releaseInfo, coverAsset, tracks) ||
        validateStep(2, releaseInfo, coverAsset, tracks) ||
        validateStep(3, releaseInfo, coverAsset, tracks);

      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setSubmitting(true);
    setError("");

    try {
      await saveDraftNow();

      if (status === "submitted") {
        await submitDraftRelease({
          userId: account.id,
          purchase,
          releaseId: draftRelease.id
        });
      }

      onComplete();
    } catch (caughtError) {
      setError(caughtError.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (isDraftLoading) {
    return (
      <section className="relative z-10 grid h-screen place-items-center px-5 pt-24">
        <div className="glass-panel rounded-[1.5rem] p-6 text-center">
          <Loader2 className="mx-auto mb-4 size-7 animate-spin text-neon" />
          <p className="text-sm font-bold text-white/65">Восстанавливаем черновик...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 h-screen overflow-y-auto px-5 pb-8 pt-24 md:px-8 md:pt-28">
      <div className="mx-auto max-w-7xl">
        <BackButton onClick={onBack} />
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-neon">
              Загрузка релиза
            </p>
            <h2 className="mt-3 text-4xl font-black uppercase leading-none text-white md:text-6xl">
              {meta.label}
            </h2>
            <p className="mt-3 text-sm text-white/55">Лимит: {meta.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AutosaveIndicator status={saveStatus} error={saveError} />
            <div className="flex gap-2">
              {[1, 2, 3, 4].map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => jumpToStep(item)}
                  className={`grid size-9 place-items-center rounded-full border text-xs font-black ${
                    step >= item
                      ? "border-neon/70 bg-neon/20 text-white shadow-neon"
                      : "border-white/10 bg-white/[0.04] text-white/35 hover:border-neon/50 hover:text-white"
                  } transition`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 18, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className="glass-panel rounded-[1.5rem] p-5 md:p-7"
        >
          {step === 1 && (
            <ReleaseInfoStep
              purchase={purchase}
              releaseInfo={releaseInfo}
              updateReleaseInfo={updateReleaseInfo}
              addArtist={addArtist}
              updateAdditionalArtist={updateAdditionalArtist}
              removeAdditionalArtist={removeAdditionalArtist}
            />
          )}
          {step === 2 && (
            <CoverStep
              coverPreview={coverPreview}
              coverAsset={coverAsset}
              warning={coverWarning}
              uploadError={coverUploadError}
              isUploading={isCoverUploading}
              onUpload={uploadCover}
              onDelete={removeCover}
            />
          )}
          {step === 3 && (
            <TracksStep
              tracks={tracks}
              trackLimit={trackLimit}
              updateTrack={updateTrack}
              addTrack={addTrack}
              removeTrack={removeTrack}
              uploadTrackAudio={uploadTrackAudio}
              uploadingTrackIndex={uploadingTrackIndex}
            />
          )}
          {step === 4 && (
            <ReviewStep
              meta={meta}
              releaseInfo={releaseInfo}
              tracks={tracks}
              coverPreview={coverPreview}
            />
          )}

          {error && (
            <p className="mt-5 rounded-2xl border border-acid/35 bg-acid/10 p-4 text-sm text-white/75">
              {error}
            </p>
          )}

          <div className="mt-7 flex flex-wrap gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={async () => {
                  await saveDraftNow();
                  setStep((currentStep) => currentStep - 1);
                }}
                className="min-h-12 rounded-full border border-white/10 bg-white/[0.04] px-6 text-xs font-black uppercase tracking-[0.16em] text-white/65 transition hover:text-white"
              >
                Назад
              </button>
            )}
            {step < 4 ? (
              <button
                type="button"
                onClick={goNext}
                className="min-h-12 rounded-full border border-neon/60 bg-neon/18 px-6 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon transition hover:bg-acid/24"
              >
                Далее
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSubmitting || isSaving}
                  onClick={() => submit("draft")}
                  className="inline-flex min-h-12 items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-6 text-xs font-black uppercase tracking-[0.16em] text-white/70 transition hover:text-white disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  Сохранить черновик
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || isSaving}
                  onClick={() => submit("submitted")}
                  className="inline-flex min-h-12 items-center gap-3 rounded-full border border-neon/70 bg-neon/22 px-6 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon transition hover:bg-acid/25 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                  Отправить на проверку
                </button>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function AutosaveIndicator({ status, error }) {
  const meta = {
    idle: { text: "Черновик", icon: Save, className: "border-white/10 bg-white/[0.04] text-white/50" },
    saved: { text: "Черновик сохранён", icon: Check, className: "border-neon/35 bg-neon/10 text-white/65" },
    saving: { text: "Сохраняем...", icon: Loader2, className: "border-white/10 bg-white/[0.05] text-white/60" },
    error: { text: `Не удалось сохранить${error ? `: ${error}` : ""}`, icon: WifiOff, className: "border-acid/35 bg-acid/10 text-white/70" }
  }[status];
  const Icon = meta.icon;

  return (
    <div className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-xs font-bold ${meta.className}`}>
      <Icon className={`size-4 ${status === "saving" ? "animate-spin" : ""}`} />
      {meta.text}
    </div>
  );
}

function ReleaseInfoStep({
  purchase,
  releaseInfo,
  updateReleaseInfo,
  addArtist,
  updateAdditionalArtist,
  removeAdditionalArtist
}) {
  return (
    <div>
      <StepTitle title="Информация о релизе" text="Заполни метаданные релиза для дистрибуции." />
      <div className="grid gap-3 md:grid-cols-2">
        <ReadonlyField label="Тип релиза" value={purchase.plan_type.toUpperCase()} />
        <Input label="Название релиза" value={releaseInfo.releaseTitle} onChange={(value) => updateReleaseInfo("releaseTitle", value)} />
        <ArtistFields
          releaseInfo={releaseInfo}
          updateReleaseInfo={updateReleaseInfo}
          addArtist={addArtist}
          updateAdditionalArtist={updateAdditionalArtist}
          removeAdditionalArtist={removeAdditionalArtist}
        />
        <Input label="Лейбл" value={releaseInfo.labelName} onChange={(value) => updateReleaseInfo("labelName", value)} optional />
        <Select label="Основной жанр" value={releaseInfo.primaryGenre} options={genreOptions} onChange={(value) => updateReleaseInfo("primaryGenre", value)} />
        <Select label="Вторичный жанр" value={releaseInfo.secondaryGenre} options={genreOptions} onChange={(value) => updateReleaseInfo("secondaryGenre", value)} optional />
        <Select label="Язык релиза" value={releaseInfo.language} options={languageOptions} onChange={(value) => updateReleaseInfo("language", value)} />
        <Input label="Дата релиза" type="date" value={releaseInfo.releaseDate} onChange={(value) => updateReleaseInfo("releaseDate", value)} />
        <Toggle label="Есть маты / explicit content" checked={releaseInfo.explicitContent} onChange={(value) => updateReleaseInfo("explicitContent", value)} />
        <Input label="UPC" value={releaseInfo.upc} onChange={(value) => updateReleaseInfo("upc", value)} optional />
        <Input label="Copyright owner" value={releaseInfo.copyrightOwner} onChange={(value) => updateReleaseInfo("copyrightOwner", value)} />
        <Input label="Phonogram copyright owner" value={releaseInfo.phonogramCopyrightOwner} onChange={(value) => updateReleaseInfo("phonogramCopyrightOwner", value)} />
      </div>
    </div>
  );
}

function ArtistFields({
  releaseInfo,
  updateReleaseInfo,
  addArtist,
  updateAdditionalArtist,
  removeAdditionalArtist
}) {
  return (
    <div className="space-y-3 md:col-span-2">
      <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-4">
        <Input
          label="Имя артиста / ник артиста"
          value={releaseInfo.artistName}
          onChange={(value) => updateReleaseInfo("artistName", value)}
        />
        <SpotifyChoice
          value={releaseInfo.artistSpotifyStatus}
          onChange={(value) => updateReleaseInfo("artistSpotifyStatus", value)}
        />
      </div>

      {releaseInfo.additionalArtists.map((artist, index) => (
        <div key={artist.id} className="rounded-3xl border border-white/10 bg-white/[0.035] p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-neon">
              Дополнительный артист {index + 1}
            </p>
            <button
              type="button"
              onClick={() => removeAdditionalArtist(artist.id)}
              className="text-xs font-black uppercase tracking-[0.14em] text-white/40 transition hover:text-white"
            >
              Удалить
            </button>
          </div>
          <Input
            label="Ник дополнительного артиста"
            value={artist.name}
            onChange={(value) => updateAdditionalArtist(artist.id, "name", value)}
          />
          <SpotifyChoice
            value={artist.spotifyStatus}
            onChange={(value) => updateAdditionalArtist(artist.id, "spotifyStatus", value)}
          />
        </div>
      ))}

      <button type="button" onClick={addArtist} className="premium-button-muted px-5 py-3">
        Добавить артиста
      </button>
    </div>
  );
}

function SpotifyChoice({ value, onChange }) {
  const options = [
    { value: "has", label: "У артиста есть профиль исполнителя Spotify" },
    { value: "none", label: "У артиста нет профиля исполнителя Spotify" }
  ];

  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={`rounded-2xl border px-4 py-3 text-left text-xs font-bold leading-5 transition duration-300 hover:border-neon/60 hover:bg-neon/10 hover:text-white ${
            value === option.value
              ? "border-neon/60 bg-neon/18 text-white shadow-neon"
              : "border-white/10 bg-black/35 text-white/50"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function CoverStep({ coverPreview, coverAsset, warning, uploadError, isUploading, onUpload, onDelete }) {
  const [isDragging, setDragging] = useState(false);
  const inputRef = useRef(null);
  const zoneRef = useRef(null);

  const pickFile = (file) => {
    setDragging(false);
    if (!file) return;
    onUpload(file);
  };

  useEffect(() => {
    const zone = zoneRef.current;
    if (!zone) return undefined;

    const stopBrowserFileOpen = (event) => {
      if (!hasDraggedFile(event)) return;
      event.preventDefault();
    };

    const handleDragEnter = (event) => {
      if (!hasDraggedFile(event)) return;
      event.preventDefault();
      event.stopPropagation();
      setDragging(true);
    };

    const handleDragOver = (event) => {
      if (!hasDraggedFile(event)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "copy";
      setDragging(true);
    };

    const handleDragLeave = (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!zone.contains(event.relatedTarget)) {
        setDragging(false);
      }
    };

    const handleDrop = (event) => {
      if (!hasDraggedFile(event)) return;
      event.preventDefault();
      event.stopPropagation();
      pickFile(getDroppedFile(event));
    };

    window.addEventListener("dragover", stopBrowserFileOpen);
    window.addEventListener("drop", stopBrowserFileOpen);
    zone.addEventListener("dragenter", handleDragEnter);
    zone.addEventListener("dragover", handleDragOver);
    zone.addEventListener("dragleave", handleDragLeave);
    zone.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragover", stopBrowserFileOpen);
      window.removeEventListener("drop", stopBrowserFileOpen);
      zone.removeEventListener("dragenter", handleDragEnter);
      zone.removeEventListener("dragover", handleDragOver);
      zone.removeEventListener("dragleave", handleDragLeave);
      zone.removeEventListener("drop", handleDrop);
    };
  }, [onUpload]);

  return (
    <div>
      <StepTitle title="Обложка" text="Загрузи финальную квадратную обложку релиза." />
      <div className="grid gap-5 md:grid-cols-[0.8fr_1.2fr]">
        <div
          ref={zoneRef}
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
          }}
          className={`grid min-h-72 cursor-pointer place-items-center rounded-3xl border border-dashed p-5 text-center transition ${
            isDragging
              ? "border-neon/80 bg-neon/15 shadow-neon"
              : "border-white/15 bg-white/[0.04] hover:border-neon/50"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            disabled={isUploading}
            onChange={(event) => {
              pickFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          {isUploading ? (
            <div>
              <Loader2 className="mx-auto mb-4 size-10 animate-spin text-neon" />
              <p className="text-sm font-bold text-white">Загружаем обложку...</p>
            </div>
          ) : coverPreview ? (
            <div>
              <img src={coverPreview} alt="Cover preview" className="aspect-square w-full max-w-72 rounded-2xl object-cover" />
              <p className="mt-3 text-sm font-bold text-white">Обложка загружена</p>
              <p className="mt-3 text-xs text-white/45">{coverAsset?.file_name}</p>
            </div>
          ) : (
            <div>
              <ImagePlus className="mx-auto mb-4 size-10 text-neon" />
              <p className="text-sm font-bold text-white">
                {isDragging ? "Отпусти файл, чтобы загрузить обложку" : "Перетащи обложку сюда или нажми для выбора"}
              </p>
            </div>
          )}
        </div>
        <div className="space-y-3">
          {coverAsset && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={isUploading}
                className="rounded-full border border-neon/50 bg-neon/14 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-white shadow-neon disabled:opacity-40"
              >
                Заменить обложку
              </button>
              <button
                type="button"
                onClick={onDelete}
                disabled={isUploading}
                className="inline-flex items-center gap-2 rounded-full border border-acid/35 bg-acid/10 px-4 py-2 text-xs font-black uppercase tracking-[0.14em] text-white/70 disabled:opacity-40"
              >
                <Trash2 className="size-4" />
                Удалить
              </button>
            </div>
          )}
          {warning && (
            <p className="rounded-2xl border border-yellow-400/25 bg-yellow-400/10 p-3 text-sm leading-6 text-yellow-100/80">
              {warning}
            </p>
          )}
          {uploadError && (
            <p className="rounded-2xl border border-acid/35 bg-acid/10 p-3 text-sm font-bold leading-6 text-white/75">
              {uploadError}
            </p>
          )}
          <Requirements
            items={[
              "JPG или PNG",
              "Квадратная обложка",
              "Минимум 3000x3000 px желательно",
              "Без размытости",
              "Без запрещённых логотипов платформ",
              "Без лишнего текста типа “new single out now”"
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function TracksStep({ tracks, trackLimit, updateTrack, addTrack, removeTrack, uploadTrackAudio, uploadingTrackIndex }) {
  return (
    <div>
      <StepTitle title="Треки" text={`Загрузи аудио и текст песни. Лимит: ${trackLimit} треков.`} />
      <Requirements
        items={[
          "WAV preferred",
          "MP3 допустим для теста",
          "Файл должен быть финальным мастерингом",
          "Без тишины в начале/конце",
          "Без клиппинга"
        ]}
      />
      <div className="mt-5 space-y-4">
        {tracks.map((track, index) => (
          <div key={track.localId} className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm font-black uppercase tracking-[0.18em] text-neon">
                Трек {index + 1}
              </p>
              {trackLimit > 1 && tracks.length > 1 && (
                <button type="button" onClick={() => removeTrack(index)} className="text-xs font-bold text-white/45">
                  Удалить
                </button>
              )}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <ReadonlyField label="Номер трека" value={String(index + 1)} />
              <label className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white/70">
                <span className="mb-2 flex items-center gap-2 text-xs font-black uppercase tracking-[0.16em] text-white/40">
                  <FileAudio className="size-4 text-neon" />
                  Audio file
                </span>
                <input
                  type="file"
                  accept="audio/wav,audio/mpeg,audio/mp3"
                  disabled={uploadingTrackIndex === index}
                  onChange={(event) => uploadTrackAudio(index, event.target.files[0])}
                />
                {uploadingTrackIndex === index && (
                  <p className="mt-2 inline-flex items-center gap-2 text-xs text-neon">
                    <Loader2 className="size-3 animate-spin" />
                    Загружаем аудио...
                  </p>
                )}
                {track.audioFileName && <p className="mt-2 text-xs text-neon">{track.audioFileName}</p>}
                {track.audioUrl && (
                  <audio
                    controls
                    src={track.audioUrl}
                    className="mt-3 w-full max-w-full rounded-xl"
                  >
                    Ваш браузер не поддерживает прослушивание аудио.
                  </audio>
                )}
              </label>
              <textarea
                value={track.lyrics}
                onChange={(event) => updateTrack(index, "lyrics", event.target.value)}
                placeholder="Текст песни — optional"
                className="min-h-28 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none placeholder:text-white/35"
              />
            </div>
          </div>
        ))}
      </div>
      {trackLimit > 1 && (
        <button
          type="button"
          onClick={addTrack}
          disabled={tracks.length >= trackLimit}
          className="mt-5 rounded-full border border-neon/50 bg-neon/14 px-5 py-3 text-xs font-black uppercase tracking-[0.16em] text-white shadow-neon disabled:opacity-40"
        >
          Добавить трек
        </button>
      )}
    </div>
  );
}

function ReviewStep({ meta, releaseInfo, tracks, coverPreview }) {
  return (
    <div>
      <StepTitle title="Проверка" text="Проверь данные перед сохранением или отправкой на модерацию." />
      <div className="grid gap-5 md:grid-cols-[0.7fr_1.3fr]">
        {coverPreview && <img src={coverPreview} alt="Cover" className="aspect-square w-full rounded-3xl object-cover" />}
        <div className="space-y-4">
          <Summary label="Пакет" value={meta.label} />
          <Summary label="Название релиза" value={releaseInfo.releaseTitle} />
          <Summary label="Артист" value={releaseInfo.artistName} />
          <Summary label="Дата релиза" value={releaseInfo.releaseDate} />
          <Summary label="Жанр" value={releaseInfo.primaryGenre} />
          <Summary label="Explicit / clean" value={releaseInfo.explicitContent ? "Explicit" : "Clean"} />
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-neon">Треки</p>
            <ul className="mt-3 space-y-2">
              {tracks.map((track, index) => (
                <li key={track.localId} className="text-sm text-white/70">
                  {index + 1}. {track.trackTitle || "Без названия"} - {track.artistName || "Артист не указан"}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepTitle({ title, text }) {
  return (
    <div className="mb-6">
      <h3 className="text-3xl font-black uppercase text-white">{title}</h3>
      <p className="mt-2 text-sm text-white/55">{text}</p>
    </div>
  );
}

function Input({ label, value, onChange, type = "text", optional = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-black uppercase tracking-[0.16em] text-white/40">
        {label} {optional && <span className="text-white/25">optional</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm text-white outline-none transition focus:border-neon/60"
      />
    </label>
  );
}

function Select({ label, value, options, onChange, optional = false }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-black uppercase tracking-[0.16em] text-white/40">
        {label} {optional && <span className="text-white/25">optional</span>}
      </span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full appearance-none rounded-2xl border border-white/10 bg-black/70 px-4 py-3 pr-11 text-sm font-bold text-white outline-none shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition duration-300 hover:border-neon/45 hover:bg-neon/10 hover:shadow-neon focus:border-neon/70 focus:bg-black/85 focus:shadow-neon"
        >
          <option value="">Выбрать</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-neon">
          ▾
        </span>
      </span>
    </label>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`rounded-2xl border px-4 py-3 text-left text-sm font-bold transition ${
        checked ? "border-neon/60 bg-neon/18 text-white shadow-neon" : "border-white/10 bg-black/35 text-white/50"
      }`}
    >
      {label}: {checked ? "Да" : "Нет"}
    </button>
  );
}

function ReadonlyField({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-white/35">{label}</p>
      <p className="mt-1 text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function Requirements({ items }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-neon">Требования</p>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-sm leading-6 text-white/62">
            <Check className="mt-1 size-4 shrink-0 text-neon" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Summary({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-neon">{label}</p>
      <p className="mt-2 text-sm font-bold text-white">{value || "Не указано"}</p>
    </div>
  );
}

function createEmptyTrack() {
  return {
    localId: crypto.randomUUID(),
    trackTitle: "",
    artistName: "",
    featuredArtists: "",
    versionInfo: "",
    isrc: "",
    explicitContent: false,
    lyrics: "",
    audioUrl: "",
    audioFileName: ""
  };
}

function validateCoverFile(file) {
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    return Promise.resolve({
      error: "Неверный формат файла. Загрузи JPG или PNG.",
      warning: "",
      dimensions: null
    });
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      const { naturalWidth: width, naturalHeight: height } = image;
      URL.revokeObjectURL(objectUrl);

      if (width !== height) {
        resolve({
          error: "Обложка должна быть квадратной.",
          warning: "",
          dimensions: { width, height }
        });
        return;
      }

      resolve({
        error: "",
        warning:
          width < 3000 || height < 3000
            ? `Рекомендуемый размер — 3000×3000 px. Сейчас: ${width}×${height} px.`
            : "",
        dimensions: { width, height }
      });
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        error: "Не удалось прочитать изображение. Загрузи JPG или PNG.",
        warning: "",
        dimensions: null
      });
    };

    image.src = objectUrl;
  });
}

function hasDraggedFile(event) {
  return Array.from(event.dataTransfer?.types || []).includes("Files");
}

function getDroppedFile(event) {
  const fileFromList = event.dataTransfer?.files?.[0];
  if (fileFromList) return fileFromList;

  const items = Array.from(event.dataTransfer?.items || []);
  const fileItem = items.find((item) => item.kind === "file");
  return fileItem?.getAsFile() || null;
}

function mapReleaseToForm(release, tracks = []) {
  return {
    releaseTitle: release.release_title || "",
    artistName: release.artist_name || "",
    artistSpotifyStatus: "has",
    additionalArtists: parseAdditionalArtists(tracks[0]?.featured_artists),
    labelName: release.label_name || "",
    primaryGenre: release.primary_genre || "",
    secondaryGenre: release.secondary_genre || "",
    language: release.language || "",
    releaseDate: release.release_date || "",
    explicitContent: Boolean(release.explicit_content),
    copyrightOwner: release.copyright_owner || "",
    phonogramCopyrightOwner: release.phonogram_copyright_owner || "",
    upc: release.upc || ""
  };
}

function mapTracksToForm(tracks, assets, trackLimit = 30) {
  if (!tracks.length) {
    return [createEmptyTrack()];
  }

  return tracks.slice(0, trackLimit).map((track) => {
    const audioAsset = assets.find((asset) => asset.asset_type === "audio" && asset.file_url === track.audio_url);
    return {
      localId: track.id || crypto.randomUUID(),
      trackTitle: track.track_title || "",
      artistName: track.artist_name || "",
      featuredArtists: track.featured_artists || "",
      versionInfo: track.version_info || "",
      isrc: track.isrc || "",
      explicitContent: Boolean(track.explicit_content),
      lyrics: track.lyrics || "",
      audioUrl: track.audio_url || "",
      audioFileName: audioAsset?.file_name || (track.audio_url ? "Аудио загружено" : "")
    };
  });
}

function parseAdditionalArtists(value = "") {
  return String(value || "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => ({
      id: crypto.randomUUID(),
      name,
      spotifyStatus: "has"
    }));
}

function validateStep(step, releaseInfo, coverAsset, tracks) {
  if (step === 1) {
    if (!releaseInfo.releaseTitle) return "Название релиза обязательно.";
    if (!releaseInfo.artistName) return "Артист обязателен.";
    if (!releaseInfo.primaryGenre) return "Основной жанр обязателен.";
    if (!releaseInfo.language) return "Язык релиза обязателен.";
    if (!releaseInfo.releaseDate) return "Дата релиза обязательна.";
    if (!releaseInfo.copyrightOwner) return "Copyright owner обязателен.";
    if (!releaseInfo.phonogramCopyrightOwner) return "Phonogram copyright owner обязателен.";
  }

  if (step === 2 && !coverAsset?.file_url) {
    return "Загрузи обложку релиза.";
  }

  if (step === 3) {
    for (const [index, track] of tracks.entries()) {
      if (!track.audioUrl) return `Загрузи аудио для трека ${index + 1}.`;
    }
  }

  return "";
}
