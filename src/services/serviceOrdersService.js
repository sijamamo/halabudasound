import { supabase } from "../lib/supabaseClient.js";

export async function createDevServiceOrder({ userId, planType, price, customerName = "", customerAvatar = "" }) {
  assertSupabase();
  const deadlineText = planType === "halabuda_mix" ? "1–3 дня" : "4–7 дней";

  const { data, error } = await supabase
    .from("service_orders")
    .insert({
      user_id: userId,
      service_type: "mixing_mastering",
      plan_type: planType,
      status: "paid",
      price,
      currency: "USD",
      customer_name: customerName || null,
      customer_avatar: customerAvatar || null,
      deadline_text: deadlineText,
      paid_at: new Date().toISOString()
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function listUserServiceOrders(userId) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getServiceOrder({ userId, orderId }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*")
    .eq("id", orderId)
    .eq("user_id", userId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function saveServiceOrderDraft({ userId, orderId, patch }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .update({
      status: "draft",
      track_title: patch.trackTitle || null,
      artist_name: patch.artistName || null,
      brief_text: patch.briefText || null,
      reference_links: patch.referenceLinks || null,
      desired_sound: patch.desiredSound || null
    })
    .eq("id", orderId)
    .eq("user_id", userId)
    .in("status", ["paid", "draft"])
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function submitServiceOrder({ userId, orderId }) {
  assertSupabase();

  const order = await getServiceOrder({ userId, orderId });
  if (!order.track_title?.trim()) throw new Error("Укажи название трека.");
  if (!order.artist_name?.trim()) throw new Error("Укажи имя артиста.");
  if (!order.archive_url) throw new Error("Загрузи архив с дорожками.");
  if (!order.brief_text?.trim()) throw new Error("Заполни ТЗ по звучанию.");

  const { data, error } = await supabase
    .from("service_orders")
    .update({
      status: "submitted",
      submitted_at: new Date().toISOString()
    })
    .eq("id", orderId)
    .eq("user_id", userId)
    .in("status", ["paid", "draft"])
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function uploadServiceArchive({ userId, orderId, file }) {
  assertSupabase();

  const extension = getArchiveExtension(file.name);
  if (!["zip", "rar", "7z"].includes(extension)) {
    throw new Error("Неверный формат файла. Загрузи ZIP, RAR или 7Z.");
  }

  const path = `${userId}/${orderId}/stems-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("service-files").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || "application/octet-stream",
    upsert: true
  });

  if (uploadError) {
    console.error("Service archive upload failed:", uploadError);
    throw new Error(getStorageErrorMessage(uploadError));
  }

  const { data } = supabase.storage.from("service-files").getPublicUrl(path);
  const { data: order, error } = await supabase
    .from("service_orders")
    .update({
      status: "draft",
      archive_url: data.publicUrl,
      archive_file_name: file.name,
      archive_mime_type: file.type || "application/octet-stream",
      archive_file_size: file.size
    })
    .eq("id", orderId)
    .eq("user_id", userId)
    .in("status", ["paid", "draft"])
    .select("*")
    .single();

  if (error) {
    throw new Error(`Архив загружен, но запись не сохранилась: ${error.message}. URL файла: ${data.publicUrl}`);
  }

  return order;
}

export async function deleteServiceArchive({ userId, order }) {
  assertSupabase();

  const path = getStoragePathFromPublicUrl(order.archive_url, "service-files");
  if (path) {
    const { error: storageError } = await supabase.storage.from("service-files").remove([path]);
    if (storageError) console.error("Service archive delete failed:", storageError);
  }

  const { data, error } = await supabase
    .from("service_orders")
    .update({
      archive_url: null,
      archive_file_name: null,
      archive_mime_type: null,
      archive_file_size: null
    })
    .eq("id", order.id)
    .eq("user_id", userId)
    .in("status", ["paid", "draft"])
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function listAdminServiceOrders() {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function updateAdminServiceOrder({ orderId, status, adminNotes }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .update({
      status,
      admin_notes: adminNotes || null
    })
    .eq("id", orderId)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function getCurrentStaffProfile(userId) {
  assertSupabase();

  const { data: rpcData, error: rpcError } = await supabase.rpc("get_my_staff_profile");

  if (!rpcError && Array.isArray(rpcData)) {
    return rpcData[0] || null;
  }

  if (rpcError) {
    console.warn("get_my_staff_profile RPC unavailable, falling back to direct select", rpcError);
  }

  const { data, error } = await supabase
    .from("staff_users")
    .select("*")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data || null;
}

export async function listStaffServiceOrders() {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*")
    .in("status", ["submitted", "accepted", "in_progress", "needs_changes", "completed", "rejected"])
    .order("submitted_at", { ascending: false, nullsFirst: false });

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getStaffServiceOrder(orderId) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_orders")
    .select("*")
    .eq("id", orderId)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function updateEngineerServiceOrder({ orderId, status, staffProfile, adminNotes = "" }) {
  assertSupabase();

  const { data: rpcData, error: rpcError } = await supabase.rpc("staff_update_service_order_status", {
    p_order_id: orderId,
    p_status: status,
    p_admin_notes: adminNotes || null
  });

  if (!rpcError) {
    return Array.isArray(rpcData) ? rpcData[0] : rpcData;
  }

  console.error("staff_update_service_order_status failed:", rpcError);
  throw new Error(`RPC staff_update_service_order_status не сработал: ${rpcError.message}`);
}

export async function uploadServiceResultFile({ orderId, senderId, senderRole, file }) {
  assertSupabase();

  const extension = getArchiveExtension(file.name);
  if (!["wav", "mp3"].includes(extension)) {
    throw new Error("Можно отправить только WAV или MP3.");
  }

  const path = `${senderId}/${orderId}/result-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage.from("service-files").upload(path, file, {
    cacheControl: "3600",
    contentType: file.type || (extension === "wav" ? "audio/wav" : "audio/mpeg"),
    upsert: true
  });

  if (uploadError) {
    console.error("Service result upload failed:", uploadError);
    throw new Error(getStorageErrorMessage(uploadError));
  }

  const { data } = supabase.storage.from("service-files").getPublicUrl(path);
  const sizeMb = (file.size / 1024 / 1024).toFixed(2);
  return sendServiceOrderMessage({
    orderId,
    senderId,
    senderRole,
    message: `Готовая работа: ${file.name} (${sizeMb} MB)\n${data.publicUrl}`
  });
}

export async function confirmServiceOrderCompletion({ userId, orderId }) {
  assertSupabase();

  const { data: rpcData, error: rpcError } = await supabase.rpc("confirm_service_order_completion", {
    p_order_id: orderId
  });

  if (!rpcError) {
    return Array.isArray(rpcData) ? rpcData[0] : rpcData;
  }

  console.warn("confirm_service_order_completion RPC unavailable, falling back to direct update", rpcError);

  const { data, error, count } = await supabase
    .from("service_orders")
    .update({ status: "completed" }, { count: "exact" })
    .eq("id", orderId)
    .eq("user_id", userId)
    .in("status", ["accepted", "in_progress", "needs_changes"])
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (count === 0) {
    throw new Error("Supabase не закрыл заказ. Выполни SQL-функцию confirm_service_order_completion в Supabase SQL Editor.");
  }
  return data || { id: orderId, status: "completed" };
}

export async function listServiceOrderMessages({ orderId }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_order_messages")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(getServiceMessageError(error));
  return data || [];
}

export async function sendServiceOrderMessage({ orderId, senderId, senderRole, message }) {
  assertSupabase();

  const { data, error } = await supabase
    .from("service_order_messages")
    .insert({
      order_id: orderId,
      sender_id: senderId,
      sender_role: senderRole,
      message
    })
    .select("*")
    .single();

  if (error) throw new Error(getServiceMessageError(error));
  return data;
}

function getArchiveExtension(fileName) {
  return fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "";
}

function getStorageErrorMessage(error) {
  const message = `${error.message || ""} ${error.error || ""}`.toLowerCase();
  if (message.includes("bucket") && (message.includes("not found") || message.includes("does not exist"))) {
    return "Storage bucket service-files не найден. Создай bucket в Supabase Storage.";
  }
  if (message.includes("exceeded") || message.includes("maximum allowed size") || message.includes("too large")) {
    return "Архив слишком большой для текущего лимита bucket service-files. Увеличь File size limit в Supabase Storage для bucket service-files.";
  }
  if (message.includes("row-level security") || message.includes("rls") || message.includes("permission") || message.includes("unauthorized")) {
    return "Нет прав на загрузку файла. Проверь Storage policies для service-files.";
  }
  return `Storage не принял файл: ${error.message}`;
}

function getServiceMessageError(error) {
  const message = `${error.message || ""} ${error.details || ""}`.toLowerCase();
  if (message.includes("service_order_messages") && (message.includes("schema cache") || message.includes("does not exist"))) {
    return "Таблица чата service_order_messages не найдена. Выполни SQL для чата в Supabase SQL Editor.";
  }
  if (message.includes("row-level security") || message.includes("rls") || message.includes("permission")) {
    return "Нет прав на отправку сообщения. Проверь RLS policies для service_order_messages.";
  }
  return error.message;
}

function getStoragePathFromPublicUrl(publicUrl, bucket) {
  if (!publicUrl) return "";
  const marker = `/object/public/${bucket}/`;
  const markerIndex = publicUrl.indexOf(marker);
  if (markerIndex === -1) return "";
  return decodeURIComponent(publicUrl.slice(markerIndex + marker.length));
}

function assertSupabase() {
  if (!supabase) {
    throw new Error("Supabase не настроен или .env не подхвачен.");
  }
}
