"use client";

import { Globe, Volume2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { LANGUAGE_META } from "@/lib/constants";
import { formatVoiceDisplayName } from "@/lib/voice/voice-ranker";
import type {
  LanguageVoiceSettings,
  LearningLanguage,
  RankedVoice,
  VoiceGenderPref,
} from "@/types/tutor";

interface VoiceSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  language: LearningLanguage;
  settings: LanguageVoiceSettings;
  rankedVoices: RankedVoice[];
  sttSupported: boolean;
  ttsSupported: boolean;
  onUpdateSettings: (partial: Partial<LanguageVoiceSettings>) => void;
  onTestVoice: () => void;
}

export function VoiceSettingsDialog({
  open,
  onClose,
  language,
  settings,
  rankedVoices,
  sttSupported,
  ttsSupported,
  onUpdateSettings,
  onTestVoice,
}: VoiceSettingsDialogProps) {
  const langMeta = LANGUAGE_META[language];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`Ovoz sozlamalari — ${langMeta.nameUz}`}
      description="Ingliz va rus tillari uchun ovoz, tezlik va jimlik chegarasi alohida saqlanadi."
    >
      <div className="space-y-5">
        {/* Browser capability status */}
        <div className="flex flex-wrap gap-2">
          <Badge variant={sttSupported ? "success" : "warning"}>
            STT: {sttSupported ? "Qo'llab-quvvatlanadi" : "Mavjud emas"}
          </Badge>
          <Badge variant={ttsSupported ? "success" : "warning"}>
            TTS: {ttsSupported ? `${rankedVoices.length} ta ovoz topildi` : "Mavjud emas"}
          </Badge>
        </div>

        {/* Gender preference */}
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-200">
            Ovoz turi (mavjud ovozlarga qarab saralanadi)
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "any", label: "Avto (eng tabiiy)" },
                { id: "female", label: "Ayol ovozi" },
                { id: "male", label: "Erkak ovozi" },
              ] as { id: VoiceGenderPref; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.genderPref === opt.id}
                onClick={() => onUpdateSettings({ genderPref: opt.id, voiceURI: "" })}
                className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                  settings.genderPref === opt.id
                    ? "border-sky-300/60 bg-sky-500/20 text-white"
                    : "border-sky-400/20 bg-[#081229] text-slate-300 hover:border-sky-400/40"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Voice selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="voice-uri-select" className="text-xs font-medium text-slate-200">
              Brauzer ovozi ({langMeta.locale})
            </label>
            <Button
              variant="subtle"
              size="sm"
              disabled={!ttsSupported}
              onClick={onTestVoice}
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sinab ko&apos;rish</span>
            </Button>
          </div>
          {rankedVoices.length > 0 ? (
            <select
              id="voice-uri-select"
              value={settings.voiceURI}
              onChange={(e) => onUpdateSettings({ voiceURI: e.target.value })}
              className="h-10 w-full rounded-xl border border-sky-400/25 bg-[#081229] px-3 text-xs text-slate-100 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
            >
              <option value="">Avtomatik — eng tabiiy ovoz</option>
              {rankedVoices.map((rv) => (
                <option key={rv.voice.voiceURI} value={rv.voice.voiceURI}>
                  {formatVoiceDisplayName(rv.voice)} · {rv.voice.lang}
                  {rv.qualityTag === "natural" ? " ★ Natural" : rv.qualityTag === "cloud" ? " · Online" : ""}
                </option>
              ))}
            </select>
          ) : (
            <p className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-100">
              Ushbu brauzerda {langMeta.nameUz} uchun TTS ovozlari topilmadi. Microsoft Edge yoki Google Chrome eng ko&apos;p tabiiy ovozlarga ega.
            </p>
          )}
        </div>

        {/* Speed slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <label htmlFor="voice-rate-range" className="font-medium text-slate-200">
              Gapirish tezligi
            </label>
            <span className="font-mono text-sky-200">{settings.rate.toFixed(2)}×</span>
          </div>
          <input
            id="voice-rate-range"
            type="range"
            min="0.65"
            max="1.4"
            step="0.05"
            value={settings.rate}
            onChange={(e) => onUpdateSettings({ rate: Number(e.target.value) })}
            className="w-full cursor-pointer"
          />
          <div className="flex justify-between text-[10px] text-slate-400">
            <span>Sekin (0.65×)</span>
            <span>Tabiiy (1.0×)</span>
            <span>Tez (1.4×)</span>
          </div>
        </div>

        {/* Volume slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <label htmlFor="voice-volume-range" className="font-medium text-slate-200">
              Ovoz balandligi
            </label>
            <span className="font-mono text-sky-200">{Math.round(settings.volume * 100)}%</span>
          </div>
          <input
            id="voice-volume-range"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={settings.volume}
            onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
            className="w-full cursor-pointer"
          />
        </div>

        {/* Silence threshold */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <label htmlFor="silence-threshold-range" className="font-medium text-slate-200">
              Jimlik chegarasi (gap tugaganini kutish)
            </label>
            <span className="font-mono text-sky-200">
              {(settings.silenceThresholdMs / 1000).toFixed(1)} s
            </span>
          </div>
          <input
            id="silence-threshold-range"
            type="range"
            min="800"
            max="3500"
            step="100"
            value={settings.silenceThresholdMs}
            onChange={(e) =>
              onUpdateSettings({ silenceThresholdMs: Number(e.target.value) })
            }
            className="w-full cursor-pointer"
          />
          <p className="text-[11px] text-slate-400">
            Agar gapirayotganda fikr o&apos;ylab to&apos;xtasangiz va xabar erta yuborilib ketsa, bu vaqtni 2.0–2.5 soniyaga oshiring.
          </p>
        </div>

        {/* Behavior toggles */}
        <div className="space-y-2.5 rounded-2xl border border-sky-400/18 bg-[#081229] p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-100">
                AI javobini ovozda o&apos;qish
              </div>
              <div className="text-[11px] text-slate-400">
                Har bir yangi javob avtomatik talaffuz qilinadi
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSpeakReplies}
              onChange={(e) =>
                onUpdateSettings({ autoSpeakReplies: e.target.checked })
              }
              className="h-4 w-4 rounded cursor-pointer"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-sky-400/10 pt-2.5">
            <div>
              <div className="text-xs font-medium text-slate-100">
                Avto-dialog (Hands-free)
              </div>
              <div className="text-[11px] text-slate-400">
                AI gapirib bo&apos;lgach mikrofon avtomatik qaytadan yoqiladi
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.conversationMode}
              onChange={(e) =>
                onUpdateSettings({ conversationMode: e.target.checked })
              }
              className="h-4 w-4 rounded cursor-pointer"
            />
          </label>
        </div>

        {/* Privacy / Internet disclosure */}
        <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/20 bg-sky-500/8 p-3 text-xs leading-relaxed text-slate-300">
          <Globe className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
          <p>
            Eslatma: Chrome va Edge brauzerlaridagi Web Speech API (ovozni matnga o&apos;girish) brauzer ishlab chiqaruvchisining masofaviy xizmatiga va internetga tayanadi. SpeakFlow AI hech qanday audio faylni serverga yubormaydi yoki saqlamaydi.
          </p>
        </div>
      </div>
    </Dialog>
  );
}
