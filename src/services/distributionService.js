import { supabase } from "../lib/supabaseClient.js";

export async function createDevPurchase({ userId, planType, price }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("purchases")
    .insert({
      user_id: userId,
      plan_type: planType,
      status: "paid",
      price,
      currency: "USD",
      paid_at: new Date().toISOString()
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listUserPurchases(userId) {
  assertSupabase();

  const [{ data: purchases, error: purchasesError }, { data: releases, error: releasesError }] =
    await Promise.all([
      supabase
        .from("purchases")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("releases")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
    ]);

  if (purchasesError) {
    throw new Error(purchasesError.message);
  }

  if (releasesError) {
    throw new Error(releasesError.message);
  }

  return purchases.map((purchase) => ({
    ...purchase,
    release: pickReleaseForPurchase(releases, purchase.id)
  }));
}

export async function getPurchaseWithRelease({ userId, purchaseId }) {
  assertSupabase();

  const { data: purchase, error: purchaseError } = await supabase
    .from("purchases")
    .select("*")
    .eq("id", purchaseId)
    .eq("user_id", userId)
    .single();

  if (purchaseError) {
    throw new Error(purchaseError.message);
  }

  const { data: releases, error: releaseError } = await supabase
    .from("releases")
    .select("*")
    .eq("purchase_id", purchase.id)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (releaseError) {
    throw new Error(releaseError.message);
  }

  return { ...purchase, release: releases?.[0] || null };
}

export async function getOrCreateDraftRelease({ userId, purchase }) {
  assertSupabase();

  if (purchase.user_id !== userId) {
    throw new Error("Нельзя открыть чужую покупку.");
  }

  const { data: existingReleases, error: existingError } = await supabase
    .from("releases")
    .select("*")
    .eq("purchase_id", purchase.id)
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (existingError) {
    throw new Error(existingError.message);
  }

  const existingRelease = existingReleases?.[0] || null;
  const release = existingRelease || (await createDraftRelease({ userId, purchase }));
  const [{ data: tracks, error: tracksError }, { data: assets, error: assetsError }] =
    await Promise.all([
      supabase
        .from("tracks")
        .select("*")
        .eq("release_id", release.id)
        .order("track_number", { ascending: true }),
      supabase
        .from("release_assets")
        .select("*")
        .eq("release_id", release.id)
        .order("created_at", { ascending: false })
    ]);

  if (tracksError) {
    throw new Error(tracksError.message);
  }

  if (assetsError) {
    throw new Error(assetsError.message);
  }

  return {
    release,
    tracks: tracks || [],
    assets: assets || []
  };
}

export async function saveDraftRelease({ userId, releaseId, releaseInfo, tracks, planType }) {
  assertSupabase();

  const trackLimit = getTrackLimit(planType);
  const limitedTracks = tracks.slice(0, trackLimit);

  const { error: releaseError } = await supabase
    .from("releases")
    .update({
      artist_name: draftText(releaseInfo.artistName),
      release_title: draftText(releaseInfo.releaseTitle),
      primary_genre: draftText(releaseInfo.primaryGenre),
      secondary_genre: releaseInfo.secondaryGenre || null,
      language: draftText(releaseInfo.language),
      release_date: releaseInfo.releaseDate || getTodayDate(),
      explicit_content: Boolean(releaseInfo.explicitContent),
      copyright_owner: draftText(releaseInfo.copyrightOwner),
      phonogram_copyright_owner: draftText(releaseInfo.phonogramCopyrightOwner),
      label_name: releaseInfo.labelName || null,
      upc: releaseInfo.upc || null
    })
    .eq("id", releaseId)
    .eq("user_id", userId);

  if (releaseError) {
    throw new Error(releaseError.message);
  }

  const { error: deleteTracksError } = await supabase
    .from("tracks")
    .delete()
    .eq("release_id", releaseId);

  if (deleteTracksError) {
    throw new Error(deleteTracksError.message);
  }

  if (limitedTracks.length === 0) {
    return;
  }

  const { error: tracksError } = await supabase.from("tracks").insert(
    limitedTracks.map((track, index) => ({
      release_id: releaseId,
      track_number: index + 1,
      track_title: draftText(track.trackTitle) || draftText(releaseInfo.releaseTitle) || `Трек ${index + 1}`,
      artist_name: draftText(track.artistName) || draftText(releaseInfo.artistName),
      featured_artists: track.featuredArtists || formatAdditionalArtists(releaseInfo.additionalArtists) || null,
      version_info: track.versionInfo || null,
      isrc: track.isrc || null,
      explicit_content: Boolean(track.explicitContent),
      lyrics: track.lyrics || null,
      audio_url: draftText(track.audioUrl)
    }))
  );

  if (tracksError) {
    throw new Error(tracksError.message);
  }
}

export async function saveReleaseCover({ userId, releaseId, file }) {
  assertSupabase();

  const release = await getOwnedRelease({ userId, releaseId });
  if (release.status !== "draft") {
    throw new Error("Обложку можно менять только у черновика релиза.");
  }

  const extension = getFileExtension(file.name, file.type);
  const path = `${userId}/${releaseId}/cover-${Date.now()}.${extension}`;
  console.log("cover upload target", {
    userId,
    releaseId,
    bucket: "release-covers",
    path
  });

  const { publicUrl } = await uploadReleaseFile({
    bucket: "release-covers",
    userId,
    releaseId,
    file,
    path
  });

  const payload = {
    release_id: releaseId,
    asset_type: "cover",
    file_url: publicUrl,
    file_name: file.name,
    mime_type: file.type,
    file_size: file.size
  };

  const { data: existingCovers, error: existingError } = await supabase
    .from("release_assets")
    .select("id")
    .eq("release_id", releaseId)
    .eq("asset_type", "cover")
    .order("created_at", { ascending: false })
    .limit(1);

  if (existingError) {
    logSupabaseError("load existing cover asset", existingError, { publicUrl });
    throw new Error(
      `Файл загружен, но не удалось проверить старую запись обложки. URL файла: ${publicUrl}`
    );
  }

  const existingCover = existingCovers?.[0] || null;
  const request = existingCover
    ? supabase.from("release_assets").update(payload).eq("id", existingCover.id).select("*")
    : supabase.from("release_assets").insert(payload).select("*");

  const { data, error } = await request;

  if (error) {
    logSupabaseError("insert cover asset", error, { publicUrl });
    throw new Error(
      `Файл загружен, но не удалось сохранить запись обложки. ${error.message}. URL файла: ${publicUrl}`
    );
  }

  return data?.[0] || {
    ...payload,
    id: existingCover?.id || crypto.randomUUID(),
    created_at: new Date().toISOString()
  };
}

export async function deleteReleaseCover({ userId, releaseId, asset }) {
  assertSupabase();
  await getOwnedRelease({ userId, releaseId });

  if (asset?.file_url) {
    const path = getStoragePathFromPublicUrl(asset.file_url, "release-covers");
    if (path) {
      const { error: storageError } = await supabase.storage.from("release-covers").remove([path]);
      if (storageError) {
        logSupabaseError("delete cover storage object", storageError, { path });
      }
    }
  }

  const { error } = await supabase
    .from("release_assets")
    .delete()
    .eq("release_id", releaseId)
    .eq("asset_type", "cover");

  if (error) {
    logSupabaseError("delete cover asset", error);
    throw new Error(`Не удалось удалить обложку: ${error.message}`);
  }
}

export async function saveReleaseAudio({ userId, releaseId, file }) {
  assertSupabase();

  await getOwnedRelease({ userId, releaseId });
  const { publicUrl } = await uploadReleaseFile({
    bucket: "release-audio",
    userId,
    releaseId,
    file,
    path: `${userId}/${releaseId}/audio-${Date.now()}.${getFileExtension(file.name, file.type)}`
  });

  const { data, error } = await supabase
    .from("release_assets")
    .insert({
      release_id: releaseId,
      asset_type: "audio",
      file_url: publicUrl,
      file_name: file.name,
      mime_type: file.type,
      file_size: file.size
    })
    .select("*")
    .single();

  if (error) {
    logSupabaseError("insert audio asset", error, { publicUrl });
    throw new Error(
      `Аудио загрузилось, но запись в release_assets не сохранилась: ${error.message}. URL файла: ${publicUrl}`
    );
  }

  return data;
}

export async function submitDraftRelease({ userId, purchase, releaseId }) {
  assertSupabase();

  if (purchase.user_id !== userId) {
    throw new Error("Нельзя отправить чужую покупку.");
  }

  const { data: release, error: releaseError } = await supabase
    .from("releases")
    .update({ status: "review" })
    .eq("id", releaseId)
    .eq("user_id", userId)
    .eq("purchase_id", purchase.id)
    .select("*")
    .single();

  if (releaseError) {
    throw new Error(releaseError.message);
  }

  const { error: purchaseError } = await supabase
    .from("purchases")
    .update({
      status: "used",
      used_at: new Date().toISOString()
    })
    .eq("id", purchase.id)
    .eq("user_id", userId);

  if (purchaseError) {
    throw new Error(purchaseError.message);
  }

  return release;
}

export async function listAdminDistributionReleases() {
  assertSupabase();

  const { data: releases, error: releasesError } = await supabase
    .from("releases")
    .select("*")
    .neq("status", "draft")
    .order("updated_at", { ascending: false });

  if (releasesError) {
    logSupabaseError("load admin distribution releases", releasesError);
    throw new Error(getAdminDistributionErrorMessage(releasesError));
  }

  if (!releases?.length) {
    return [];
  }

  const releaseIds = releases.map((release) => release.id);
  const [{ data: tracks, error: tracksError }, { data: assets, error: assetsError }] =
    await Promise.all([
      supabase
        .from("tracks")
        .select("*")
        .in("release_id", releaseIds)
        .order("track_number", { ascending: true }),
      supabase
        .from("release_assets")
        .select("*")
        .in("release_id", releaseIds)
        .order("created_at", { ascending: false })
    ]);

  if (tracksError) {
    logSupabaseError("load admin distribution tracks", tracksError);
    throw new Error(getAdminDistributionErrorMessage(tracksError));
  }

  if (assetsError) {
    logSupabaseError("load admin distribution assets", assetsError);
    throw new Error(getAdminDistributionErrorMessage(assetsError));
  }

  return releases.map((release) => ({
    ...release,
    tracks: (tracks || []).filter((track) => track.release_id === release.id),
    assets: (assets || []).filter((asset) => asset.release_id === release.id)
  }));
}

export async function updateAdminDistributionReleaseStatus({ releaseId, status, adminNotes = "" }) {
  assertSupabase();

  const { data, error } = await supabase.rpc("admin_update_distribution_release_status", {
    p_release_id: releaseId,
    p_status: status,
    p_admin_notes: adminNotes || null
  });

  if (error) {
    logSupabaseError("admin update distribution release status", error, { releaseId, status });
    throw new Error(
      "Supabase не обновил заявку на дистрибуцию. Выполни SQL-функцию admin_update_distribution_release_status в Supabase SQL Editor."
    );
  }

  return data;
}

export async function uploadReleaseFile({ bucket, userId, releaseId, file, path }) {
  assertSupabase();

  if (!releaseId) {
    throw new Error("Сначала нужно создать черновик релиза, потом загружать файл.");
  }

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: true
  });

  if (error) {
    logSupabaseError(`storage upload to ${bucket}`, error, { path, type: file.type, size: file.size });
    throw new Error(getStorageErrorMessage(error, bucket));
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return {
    publicUrl: data.publicUrl,
    path
  };
}

async function createDraftRelease({ userId, purchase }) {
  const { data, error } = await supabase
    .from("releases")
    .insert({
      user_id: userId,
      purchase_id: purchase.id,
      release_type: purchase.plan_type,
      status: "draft",
      artist_name: "",
      release_title: "",
      primary_genre: "",
      language: "",
      release_date: getTodayDate(),
      explicit_content: false,
      copyright_owner: "",
      phonogram_copyright_owner: ""
    })
    .select("*");

  if (error) {
    throw new Error(error.message);
  }

  if (!data?.[0]) {
    throw new Error("Черновик релиза не создался. Проверь RLS policy для таблицы releases.");
  }

  return data[0];
}

async function getOwnedRelease({ userId, releaseId }) {
  const { data, error } = await supabase
    .from("releases")
    .select("*")
    .eq("id", releaseId)
    .eq("user_id", userId)
    .limit(1);

  if (error) {
    logSupabaseError("load owned release before file upload", error, { releaseId });
    throw new Error(`Не удалось найти черновик релиза перед upload: ${error.message}`);
  }

  if (!data?.[0]) {
    throw new Error("Черновик релиза не найден. Открой загрузку заново из профиля.");
  }

  return data[0];
}

function pickReleaseForPurchase(releases, purchaseId) {
  const candidates = releases.filter((release) => release.purchase_id === purchaseId);
  const statusPriority = {
    review: 1,
    submitted: 2,
    rejected: 3,
    approved: 4,
    delivered: 5,
    draft: 6
  };

  return (
    candidates.sort((left, right) => {
      const priorityDiff = (statusPriority[left.status] || 99) - (statusPriority[right.status] || 99);
      if (priorityDiff !== 0) return priorityDiff;
      return new Date(right.updated_at || right.created_at) - new Date(left.updated_at || left.created_at);
    })[0] || null
  );
}

function getFileExtension(fileName, mimeType) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (extension) return extension.replace(/[^a-z0-9]/g, "") || "file";
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/png") return "png";
  if (mimeType === "audio/mpeg") return "mp3";
  if (mimeType === "audio/wav") return "wav";
  return "file";
}

function draftText(value) {
  return value?.trim() || "";
}

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatAdditionalArtists(artists = []) {
  return artists
    .map((artist) => artist.name?.trim())
    .filter(Boolean)
    .join(", ");
}

function getStorageErrorMessage(error, bucket) {
  const message = `${error.message || ""} ${error.error || ""}`.toLowerCase();

  if (message.includes("bucket") && (message.includes("not found") || message.includes("does not exist"))) {
    return `Storage bucket ${bucket} не найден. Создай bucket в Supabase Storage.`;
  }

  if (
    message.includes("row-level security") ||
    message.includes("rls") ||
    message.includes("permission") ||
    message.includes("unauthorized") ||
    message.includes("not authorized")
  ) {
    return `Нет прав на загрузку файла. Проверь Storage policies для ${bucket}.`;
  }

  return `Storage не принял файл: ${error.message}`;
}

function getAdminDistributionErrorMessage(error) {
  const message = `${error.message || ""} ${error.details || ""} ${error.hint || ""}`.toLowerCase();

  if (message.includes("permission") || message.includes("rls") || message.includes("row-level security")) {
    return "Нет доступа к заявкам на дистрибуцию. Проверь admin policies для releases, tracks и release_assets.";
  }

  if (message.includes("does not exist") || message.includes("schema cache")) {
    return "Supabase не видит нужные таблицы/поля для дистрибуции. Проверь SQL schema и обнови schema cache.";
  }

  return error.message;
}

function getStoragePathFromPublicUrl(publicUrl, bucket) {
  const marker = `/object/public/${bucket}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex === -1) return "";
  return decodeURIComponent(publicUrl.slice(markerIndex + marker.length));
}

function logSupabaseError(action, error, context = {}) {
  console.error(`[Halabuda Sound] Supabase ${action} failed`, {
    message: error.message,
    details: error.details,
    hint: error.hint,
    code: error.code,
    context
  });
}

function getTrackLimit(planType) {
  if (planType === "single") return 1;
  if (planType === "ep") return 5;
  return 30;
}

function assertSupabase() {
  if (!supabase) {
    throw new Error("Supabase не настроен или .env не подхвачен.");
  }
}
