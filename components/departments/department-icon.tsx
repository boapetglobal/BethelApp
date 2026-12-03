import {
  BrushCleaning,
  Gift,
  HandHeart,
  Megaphone,
  Mic2,
  MonitorCog,
  Music4,
  ShieldCheck,
  Sparkles,
  UsersRound,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  music: Music4,
  "hand-heart": HandHeart,
  monitor: MonitorCog,
  shield: ShieldCheck,
  sparkles: Sparkles,
  mic: Mic2,
  bolt: Zap,
  brush: BrushCleaning,
  gift: Gift,
  megaphone: Megaphone,
};

export function DepartmentIcon({
  icon,
  className,
}: {
  icon: string | null;
  className?: string;
}) {
  const Icon = (icon && ICONS[icon]) || UsersRound;
  return <Icon aria-hidden="true" className={className} />;
}
