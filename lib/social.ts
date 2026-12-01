/**
 * Social destinations. Set these in .env.local / Vercel; anything unset is
 * simply not rendered, so the app never links to a guessed or dead account.
 */
export const SOCIAL = {
  youtube: process.env.NEXT_PUBLIC_YOUTUBE_URL ?? "",
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL ?? "",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL ?? "",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_URL ?? "",
} as const;

export type SocialKey = keyof typeof SOCIAL;

export const SOCIAL_LINKS = (
  [
    { key: "youtube", label: "YouTube" },
    { key: "facebook", label: "Facebook" },
    { key: "instagram", label: "Instagram" },
    { key: "tiktok", label: "TikTok" },
    { key: "whatsapp", label: "WhatsApp" },
  ] as const
).filter((item) => SOCIAL[item.key].length > 0);
