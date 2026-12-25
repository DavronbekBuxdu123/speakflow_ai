"use client";

import {
  Briefcase,
  Coffee,
  GraduationCap,
  Laptop,
  MessageCircle,
  Plane,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { getModesForLanguage } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { LearningLanguage, RoleplayModeId } from "@/types/tutor";

interface ModeSelectorProps {
  language: LearningLanguage;
  selectedMode: RoleplayModeId;
  onSelectMode: (mode: RoleplayModeId) => void;
  disabled?: boolean;
}

function ModeIcon({ name }: { name: string }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (name) {
    case "Laptop":
      return <Laptop className={cls} aria-hidden="true" />;
    case "Briefcase":
      return <Briefcase className={cls} aria-hidden="true" />;
    case "Coffee":
      return <Coffee className={cls} aria-hidden="true" />;
    case "Plane":
      return <Plane className={cls} aria-hidden="true" />;
    case "UtensilsCrossed":
      return <UtensilsCrossed className={cls} aria-hidden="true" />;
    case "Users":
      return <Users className={cls} aria-hidden="true" />;
    case "GraduationCap":
      return <GraduationCap className={cls} aria-hidden="true" />;
    default:
      return <MessageCircle className={cls} aria-hidden="true" />;
  }
}

export function ModeSelector({
  language,
  selectedMode,
  onSelectMode,
  disabled,
}: ModeSelectorProps) {
  const modes = getModesForLanguage(language);

  return (
    <div
      role="group"
      aria-label="Suhbat rejimlari"
      className="sf-scroll flex items-center gap-2 overflow-x-auto pb-1"
    >
      {modes.map((mode) => {
        const active = selectedMode === mode.id;
        return (
          <button
            key={mode.id}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => onSelectMode(mode.id)}
            title={mode.descriptionUz}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:opacity-50 cursor-pointer",
              active
                ? "border-sky-300/60 bg-gradient-to-b from-sky-500/25 to-blue-600/30 text-white shadow-[0_6px_18px_-8px_rgba(56,189,248,0.6)]"
                : "border-sky-400/18 bg-[#0b1630]/80 text-slate-300 hover:border-sky-400/40 hover:bg-[#102045] hover:text-white"
            )}
          >
            <ModeIcon name={mode.icon} />
            <span>{mode.labelUz}</span>
          </button>
        );
      })}
    </div>
  );
}
