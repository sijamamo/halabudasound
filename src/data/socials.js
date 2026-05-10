import { Instagram, Music2, Send } from "lucide-react";

export const telegramUrl = "https://t.me/halabudabeats";

export const socialIconMap = {
  Instagram,
  TikTok: Music2,
  TGK: Send
};

export const members = [
  {
    name: "Siyama Mo",
    role: "Основатель / артист",
    founder: true,
    image: "/images/team/siyama.jpg",
    socials: [
      {
        label: "Instagram",
        href: "https://www.instagram.com/siyama_mo?igsh=MmNub2s0dnBqeDRl&utm_source=qr"
      },
      {
        label: "TikTok",
        href: "https://www.tiktok.com/@siyamamo0?_r=1&_t=ZN-96BNUBpHERC"
      },
      {
        label: "TGK",
        href: telegramUrl
      }
    ]
  },
  {
    name: "Playzee",
    role: "Основатель / артист",
    founder: true,
    image: "/images/team/playzee.jpg",
    socials: [
      {
        label: "Instagram",
        href: "https://www.instagram.com/pl4yzee?igsh=dndvaTdqOHo1cHJy"
      },
      {
        label: "TikTok",
        href: "https://www.tiktok.com/@wzmqurr?_r=1&_t=ZN-96BNgFhl32s"
      },
      {
        label: "TGK",
        href: telegramUrl
      }
    ]
  }
];

export const brandSocials = {
  name: "HALABUDA SOUND",
  role: "Лейбл / дистрибуция / комьюнити",
  image: "/images/team/halabuda.jpg",
  socials: [
    {
      label: "Instagram",
      href: "https://www.instagram.com/halabuda_sound?igsh=amFlYXBwNGNwdDlj"
    },
    {
      label: "TikTok",
      href: "https://www.tiktok.com/@halabuda_sound?_r=1&_t=ZN-96BNlJTIqTW"
    },
    {
      label: "TGK",
      href: telegramUrl
    }
  ]
};
