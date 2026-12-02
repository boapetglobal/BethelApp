import type { Metadata } from "next";
import Link from "next/link";
import { BrushCleaning, Gift, HandHeart, Megaphone, Mic2, MonitorCog, Music4, ShieldCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "Departments" };
export const revalidate = 3600;

const DEPARTMENTS = [
  { name: "Choir", note: "Worship and song leading", icon: Music4 },
  { name: "Ushers", note: "Welcome, order and seating", icon: HandHeart },
  { name: "Media", note: "Sound, visuals and streaming", icon: MonitorCog },
  { name: "Protocol", note: "Guest care and coordination", icon: ShieldCheck },
  { name: "Children", note: "Sunday school for children", icon: Sparkles },
  { name: "Youth", note: "Teens and young adults", icon: Mic2 },
  { name: "Technical", note: "Power, lighting and equipment", icon: MonitorCog },
  { name: "Cleaning", note: "Sanctuary and facility care", icon: BrushCleaning },
  { name: "Welfare", note: "Care for members in need", icon: Gift },
  { name: "Evangelism", note: "Outreach and follow-up", icon: Megaphone },
] as const;

export default function DepartmentsPage() {
  return (
    <div className="space-y-4">
      <header>
        <h1 className="font-display text-2xl tracking-tight text-text">Departments</h1>
        <p className="mt-1 text-sm text-text-2">
          The teams that serve the house. To join one, speak with the department lead after service.
        </p>
      </header>

      <ul className="grid grid-cols-2 gap-3">
        {DEPARTMENTS.map((department) => {
          const Icon = department.icon;
          return (
            <li
              key={department.name}
              className="rounded-[var(--radius-lg)] border border-border bg-surface p-3.5"
            >
              <Icon aria-hidden="true" className="size-5 text-royal" />
              <p className="mt-2 text-sm font-medium text-text">{department.name}</p>
              <p className="text-[0.7rem] leading-snug text-text-2">{department.note}</p>
            </li>
          );
        })}
      </ul>

      <p className="text-xs leading-relaxed text-text-2">
        Serving is voluntary and open to members in good standing. Department leads and rotas will be
        managed from the administration area.
      </p>
    </div>
  );
}
