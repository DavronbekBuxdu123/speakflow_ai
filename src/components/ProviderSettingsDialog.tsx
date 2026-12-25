"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { PROVIDER_PRESETS } from "@/lib/constants";
import type { ProviderId, ServerConfigResponse } from "@/types/tutor";

interface ProviderSettingsDialogProps {
  open: boolean;
  onClose: () => void;
  serverConfig: ServerConfigResponse | null;
  selectedProvider: ProviderId | null;
  selectedModel: string | null;
  onSelectProvider: (provider: ProviderId | null, model: string | null) => void;
  onRefreshConfig: () => Promise<void>;
}

const ENV_SNIPPET = `# .env.local fayliga kamida bitta bepul API kalitini qo'ying:
GROQ_API_KEY=gsk_...
# yoki:
# GEMINI_API_KEY=AIza...
# yoki:
# OPENROUTER_API_KEY=sk-or-...
# So'ng serverni qayta ishga tushiring: npm run dev`;

export function ProviderSettingsDialog({
  open,
  onClose,
  serverConfig,
  selectedProvider,
  selectedModel,
  onSelectProvider,
  onRefreshConfig,
}: ProviderSettingsDialogProps) {
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [customModelInput, setCustomModelInput] = useState(selectedModel ?? "");

  const effectiveProvider = selectedProvider ?? serverConfig?.activeProvider ?? null;
  const activeStatus = serverConfig?.providers.find((p) => p.id === effectiveProvider);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(ENV_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const response = await fetch("/api/provider-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: effectiveProvider,
          model: selectedModel ?? customModelInput.trim() ?? undefined,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        providerLabel?: string;
        model?: string;
        latencyMs?: number;
        error?: string;
      };
      if (response.ok && data.ok) {
        setTestResult({
          ok: true,
          message: `Ulanish muvaffaqiyatli! ${data.providerLabel} (${data.model}) · ${data.latencyMs} ms`,
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error ?? "Ulanishda xato yuz berdi.",
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: "Server bilan bog'lanishda xato.",
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="AI Provayder va Xavfsiz Sozlash"
      description="API kalitlar faqat serverdagi `.env.local` faylida saqlanadi — brauzerga hech qachon uzatilmaydi."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Live status banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/20 bg-[#081229] p-4">
          <div className="flex items-center gap-2.5">
            {serverConfig?.hasAnyProvider ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
            )}
            <div>
              <div className="text-xs font-semibold text-white">
                {serverConfig?.hasAnyProvider
                  ? `Faol provayder: ${activeStatus?.label ?? serverConfig.activeProvider}`
                  : "Hali hech qanday AI provayder ulanmagan"}
              </div>
              <div className="text-[11px] text-slate-300">
                {serverConfig?.hasAnyProvider
                  ? `Model: ${selectedModel ?? serverConfig.activeModel ?? "avto"} · Limit: ${serverConfig.rateLimitPerMinute} so'rov/daq`
                  : "Quyidagi bepul provayderlardan birining kalitini `.env.local` ga qo'shing."}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => void onRefreshConfig()}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Yangilash</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!serverConfig?.hasAnyProvider || testing}
              onClick={() => void handleTestConnection()}
            >
              {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>Sinash</span>
            </Button>
          </div>
        </div>

        {testResult && (
          <div
            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
              testResult.ok
                ? "border-emerald-400/40 bg-emerald-500/12 text-emerald-100"
                : "border-rose-400/40 bg-rose-500/12 text-rose-100"
            }`}
          >
            {testResult.message}
          </div>
        )}

        {/* Provider cards */}
        <div className="grid gap-3 sm:grid-cols-2">
          {PROVIDER_PRESETS.map((preset) => {
            const status = serverConfig?.providers.find((p) => p.id === preset.id);
            const configured = Boolean(status?.configured);
            const active = effectiveProvider === preset.id && configured;

            return (
              <div
                key={preset.id}
                className={`flex flex-col justify-between gap-2.5 rounded-2xl border p-4 transition-colors ${
                  active
                    ? "border-sky-300/60 bg-sky-500/12"
                    : "border-sky-400/18 bg-[#081229]/90"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{preset.label}</span>
                    <Badge variant={configured ? "success" : "muted"}>
                      {configured ? "Ulangan" : "Kalit yo'q"}
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {preset.descriptionUz}
                  </p>
                  <p className="text-[11px] text-slate-400">{preset.rateLimitNoteUz}</p>
                  <p className="text-[11px] text-sky-200/80">{preset.privacyNoteUz}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={preset.signupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 hover:text-sky-200 hover:underline"
                  >
                    <span>Kalit olish</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>

                  {configured ? (
                    <Button
                      variant={active ? "default" : "secondary"}
                      size="sm"
                      onClick={() => {
                        onSelectProvider(preset.id, preset.defaultModel);
                        setCustomModelInput(preset.defaultModel);
                      }}
                    >
                      {active ? "Tanlangan" : "Ishlatish"}
                    </Button>
                  ) : (
                    <code className="rounded-md bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {preset.envKeyName}
                    </code>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Model selector for active provider */}
        {activeStatus?.configured && (
          <div className="space-y-2 rounded-2xl border border-sky-400/18 bg-[#081229] p-4">
            <label htmlFor="active-model-input" className="text-xs font-medium text-slate-200">
              Model tanlash ({activeStatus.label})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {activeStatus.models.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onSelectProvider(activeStatus.id, m.id);
                    setCustomModelInput(m.id);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                    (selectedModel ?? serverConfig?.activeModel) === m.id
                      ? "border-sky-300/60 bg-sky-500/20 text-white"
                      : "border-sky-400/20 bg-[#0b1630] text-slate-300 hover:border-sky-400/40"
                  }`}
                >
                  {m.label}
                  {m.noteUz ? ` · ${m.noteUz}` : ""}
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                id="active-model-input"
                type="text"
                value={customModelInput}
                onChange={(e) => setCustomModelInput(e.target.value)}
                placeholder="Yoki model ID ni yozing (masalan: openai/gpt-oss-20b)"
                className="h-9 min-w-0 flex-1 rounded-xl border border-sky-400/25 bg-[#060d1f] px-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  onSelectProvider(
                    activeStatus.id,
                    customModelInput.trim() || activeStatus.defaultModel
                  )
                }
              >
                Saqlash
              </Button>
            </div>
          </div>
        )}

        {/* .env.local quick setup block */}
        <div className="space-y-2 rounded-2xl border border-sky-400/18 bg-[#050b18] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <ShieldCheck className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>.env.local tez sozlash</span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => void handleCopySnippet()}>
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span>Nusxalandi</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Nusxalash</span>
                </>
              )}
            </Button>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-[#091329] p-3 font-mono text-[11px] leading-relaxed text-sky-100">
            {ENV_SNIPPET}
          </pre>
        </div>
      </div>
    </Dialog>
  );
}
