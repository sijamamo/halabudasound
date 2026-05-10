import { Album, Crown, Disc3, Layers3 } from "lucide-react";

export const releasePlans = [
  {
    name: "SINGLE",
    planType: "single",
    price: "10$",
    priceValue: 10,
    icon: Disc3,
    cta: "Выбрать Single",
    features: [
      "90% роялти артисту",
      "Дистрибуция 1 трека",
      "Все музыкальные площадки",
      "Spotify / Apple Music / TikTok / YouTube Music",
      "Настраиваемая дата релиза"
    ]
  },
  {
    name: "EP",
    planType: "ep",
    price: "15$",
    priceValue: 15,
    icon: Layers3,
    featured: true,
    badge: "Популярно",
    cta: "Выбрать EP",
    features: [
      "90% роялти артисту",
      "До 5 треков",
      "Все музыкальные площадки",
      "Spotify / Apple Music / TikTok / YouTube Music",
      "Настраиваемая дата релиза"
    ]
  },
  {
    name: "ALBUM",
    planType: "album",
    price: "25$",
    priceValue: 25,
    icon: Album,
    cta: "Выбрать Album",
    features: [
      "90% роялти артисту",
      "До 30 треков",
      "Все музыкальные площадки",
      "Spotify / Apple Music / TikTok / YouTube Music",
      "Настраиваемая дата релиза"
    ]
  }
];

export const subscriptionPlan = {
  name: "ХАЛАБУДИК",
  price: "80$/год",
  icon: Crown,
  cta: "СТАТЬ ХАЛАБУДИКОМ",
  subtitle: "Полный доступ для артистов, которые выпускают музыку регулярно.",
  features: [
    "Неограниченная загрузка релизов",
    "Неограниченная загрузка текстов песен",
    "Профиль артиста в Spotify",
    "Синхронизация текстов песен в Apple Music",
    "Распределение роялти между участниками",
    "Гибкая настройка даты релиза",
    "Ежедневная статистика прослушиваний",
    "Аналитика Spotify и Apple Music"
  ]
};
