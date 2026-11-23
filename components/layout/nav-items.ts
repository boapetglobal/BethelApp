import { BookOpen, Headphones, Heart, Home, User } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/bible", label: "Bible", icon: BookOpen },
  { href: "/prayer", label: "Prayer", icon: Heart },
  { href: "/media", label: "Media", icon: Headphones },
  { href: "/profile", label: "Profile", icon: User },
] as const;
