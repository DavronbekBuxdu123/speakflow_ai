"use client";

import {
  AlertTriangle,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { VoiceEngineState } from "@/types/tutor";

interface VoiceOrbProps {
  state: VoiceEngineState;
  micLevel: number;
  reduceMotion: boolean;
  onToggleMotion: () => void;
  onPrimaryAction: () => void;
  disabled?: boolean;
  statusSubtext?: string;
}

const STATE_META: Record<
  VoiceEngineState,
  {
    labelUz: string;
    hintUz: string;
    badgeClasses: string;
    glowClasses: string;
    coreGradient: string;
    ringColor: string;
    icon: React.ReactNode;
  }
> = {
  idle: {
    labelUz: "Tayyor",
    hintUz: "Gapirishni boshlash uchun mikrofon tugmasini bosing",
    badgeClasses: "border-sky-400/35 bg-sky-500/12 text-sky-200",
    glowClasses: "bg-blue-600/25",
    coreGradient:
      "radial-gradient(circle at 32% 28%, #60a5fa 0%, #2563eb 42%, #0f2454 88%)",
    ringColor: "border-sky-400/35",
    icon: <Headphones className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  listening: {
    labelUz: "Tinglayapman",
    hintUz: "Bemalol gapiring — jimlikdan keyin xabar yuboriladi",
    badgeClasses: "border-cyan-300/50 bg-cyan-400/15 text-cyan-100",
    glowClasses: "bg-cyan-500/35",
    coreGradient:
      "radial-gradient(circle at 32% 28%, #7dd3fc 0%, #0284c7 45%, #0c2c5e 90%)",
    ringColor: "border-cyan-300/60",
    icon: <Mic className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  thinking: {
    labelUz: "O'ylayapman",
    hintUz: "AI ustoz javob tayyorlamoqda...",
    badgeClasses: "border-indigo-300/45 bg-indigo-500/18 text-indigo-100",
    glowClasses: "bg-indigo-500/32",
    coreGradient:
      "radial-gradient(circle at 30% 30%, #93c5fd 0%, #4f46e5 48%, #101f4d 90%)",
    ringColor: "border-indigo-300/55",
    icon: <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />,
  },
  speaking: {
    labelUz: "Gapiryapman",
    hintUz: "To'xtatish yoki bo'lib gapirish uchun bosing",
    badgeClasses: "border-blue-300/50 bg-blue-500/20 text-blue-100",
    glowClasses: "bg-sky-500/38",
    coreGradient:
      "radial-gradient(circle at 30% 28%, #bae6fd 0%, #2563eb 42%, #0a2254 90%)",
    ringColor: "border-sky-300/65",
    icon: <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  paused: {
    labelUz: "To'xtatilgan",
    hintUz: "Davom etish uchun mikrofon tugmasini bosing",
    badgeClasses: "border-slate-500/50 bg-slate-700/40 text-slate-200",
    glowClasses: "bg-slate-600/20",
    coreGradient:
      "radial-gradient(circle at 32% 28%, #64748b 0%, #1e3a5f 55%, #0b1630 92%)",
    ringColor: "border-slate-400/35",
    icon: <Pause className="h-3.5 w-3.5" aria-hidden="true" />,
  },
  error: {
    labelUz: "Xatolik",
    hintUz: "Pastdagi xabarni tekshirib qayta urinib ko'ring",
    badgeClasses: "border-amber-400/50 bg-amber-500/15 text-amber-100",
    glowClasses: "bg-amber-500/25",
    coreGradient:
      "radial-gradient(circle at 32% 28%, #fbbf24 0%, #b45309 42%, #1e293b 92%)",
    ringColor: "border-amber-400/50",
    icon: <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />,
  },
};

export function VoiceOrb({
  state,
  micLevel,
  reduceMotion,
  onToggleMotion,
  onPrimaryAction,
  disabled,
  statusSubtext,
}: VoiceOrbProps) {
  const meta = STATE_META[state];
  const dynamicScale =
    state === "listening" && !reduceMotion ? 1 + Math.min(0.22, micLevel * 0.24) : 1;

  return (
    <div
      className="relative flex flex-col items-center justify-center py-4 sm:py-6"
      data-reduce-motion={reduceMotion ? "true" : "false"}
    >
      {/* Subtle accessible motion pause/resume button (WCAG 2.2.2) */}
      <button
        type="button"
        onClick={onToggleMotion}
        title={reduceMotion ? "Animatsiyani yoqish" : "Animatsiyani to'xtatish"}
        aria-label={reduceMotion ? "Orb animatsiyasini yoqish" : "Orb animatsiyasini to'xtatish"}
        className="absolute right-0 top-0 inline-flex items-center gap-1 rounded-full border border-sky-400/20 bg-[#0d1c3d]/80 px-2.5 py-1 text-[11px] text-slate-300 transition-colors hover:border-sky-400/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
      >
        {reduceMotion ? (
          <>
            <Play className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Animatsiya</span>
          </>
        ) : (
          <>
            <Pause className="h-3 w-3" aria-hidden="true" />
            <span className="hidden sm:inline">Animatsiya</span>
          </>
        )}
      </button>

      {/* Orb Stage */}
      <div className="relative flex h-48 w-48 items-center justify-center sm:h-56 sm:w-56">
        {/* Soft ambient halo */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-2 rounded-full blur-3xl transition-opacity duration-500",
            meta.glowClasses
          )}
        />

        {/* Animated wave rings */}
        {(state === "listening" || state === "speaking") && (
          <>
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute h-36 w-36 rounded-full border-2 sm:h-40 sm:w-40 orb-anim-ring",
                meta.ringColor
              )}
            />
            <span
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute h-36 w-36 rounded-full border sm:h-40 sm:w-40 orb-anim-ring-delayed",
                meta.ringColor
              )}
            />
          </>
        )}

        {/* Thinking orbital arc */}
        {state === "thinking" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute h-40 w-40 rounded-full border-2 border-transparent border-t-sky-300 border-r-indigo-400 sm:h-44 sm:w-44 orb-anim-spin"
          />
        )}

        {/* Live amplitude ring */}
        <span
          aria-hidden="true"
          style={{
            transform: `scale(${dynamicScale})`,
            transition: "transform 90ms ease-out",
          }}
          className={cn(
            "pointer-events-none absolute h-36 w-36 rounded-full border sm:h-40 sm:w-40",
            state === "listening"
              ? "border-cyan-300/55"
              : "border-sky-400/25"
          )}
        />

        {/* Clickable glowing orb core */}
        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={disabled}
          aria-label={`${meta.labelUz}. ${meta.hintUz}`}
          className={cn(
            "group relative flex h-32 w-32 items-center justify-center rounded-full border border-sky-200/35 shadow-[0_0_55px_-8px_rgba(56,189,248,0.65),inset_0_2px_20px_rgba(255,255,255,0.28)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/70 disabled:cursor-not-allowed disabled:opacity-60 sm:h-36 sm:w-36 cursor-pointer",
            state === "idle" && "orb-anim-idle",
            state === "speaking" && "orb-anim-speak"
          )}
          style={{ backgroundImage: meta.coreGradient }}
        >
          {/* Specular glass highlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-5 top-4 h-9 w-12 rounded-full bg-white/25 blur-md"
          />

          {/* Center visual equalizer or icon */}
          {state === "speaking" ? (
            <div className="flex h-10 items-center justify-center gap-1.5" aria-hidden="true">
              {[0, 0.14, 0.28, 0.18, 0.06].map((delay, idx) => (
                <span
                  key={idx}
                  style={{ animationDelay: `${delay}s` }}
                  className={cn(
                    "sf-eq-bar w-1.5 rounded-full bg-white/95 shadow-[0_0_10px_rgba(255,255,255,0.6)]",
                    idx === 2 ? "h-9" : idx === 1 || idx === 3 ? "h-7" : "h-5"
                  )}
                />
              ))}
            </div>
          ) : state === "thinking" ? (
            <Loader2 className="h-9 w-9 animate-spin text-white/95" aria-hidden="true" />
          ) : state === "error" ? (
            <AlertTriangle className="h-9 w-9 text-amber-100" aria-hidden="true" />
          ) : (
            <Mic
              className={cn(
                "h-9 w-9 transition-transform duration-150 group-hover:scale-110",
                state === "listening" ? "text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.75)]" : "text-sky-50/95"
              )}
              aria-hidden="true"
            />
          )}
        </button>
      </div>

      {/* Accessible status pill (never relies on color alone) */}
      <div
        role="status"
        aria-live="polite"
        className="mt-2 flex flex-col items-center gap-1.5 text-center"
      >
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide",
            meta.badgeClasses
          )}
        >
          {meta.icon}
          <span>{meta.labelUz}</span>
        </span>
        <p className="max-w-sm text-xs leading-relaxed text-slate-300">
          {statusSubtext ?? meta.hintUz}
        </p>
      </div>
    </div>
  );
}
