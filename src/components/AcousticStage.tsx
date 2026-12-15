import React, { useEffect, useRef, memo } from "react";
import {
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Volume2,
  Hand,
} from "lucide-react";
import { RoleplayScenario, VOICE_PERSONAS } from "../data/scenarios";

export type ScaffoldingMode = "repeat_first" | "supportive" | "guided" | "immersive";

interface AcousticStageProps {
  scenario: RoleplayScenario;
  isConnected: boolean;
  isConnecting: boolean;
  isMicMuted: boolean;
  isPartnerSpeaking: boolean;
  sessionSeconds: number;
  selectedVoice: "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon";
  scaffoldingMode: ScaffoldingMode;
  liveInputCaption: string;
  liveOutputCaption: string;
  getMicFrequencyBins: () => number[];
  getOutputFrequencyBins: () => number[];
  onStartLive: () => void;
  onStopLive: () => void;
  onToggleMute: () => void;
  onInterruptPartner: () => void;
  onChangeVoice: (v: "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon") => void;
  onChangeScaffolding: (m: ScaffoldingMode) => void;
  onPronounceText: (text: string) => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const AcousticStage: React.FC<AcousticStageProps> = memo(({
  scenario,
  isConnected,
  isConnecting,
  isMicMuted,
  isPartnerSpeaking,
  sessionSeconds,
  selectedVoice,
  scaffoldingMode,
  liveInputCaption,
  liveOutputCaption,
  getMicFrequencyBins,
  getOutputFrequencyBins,
  onStartLive,
  onStopLive,
  onToggleMute,
  onInterruptPartner,
  onChangeVoice,
  onChangeScaffolding,
  onPronounceText,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      const micBins = getMicFrequencyBins();
      const outBins = getOutputFrequencyBins();
      const barCount = 24;
      const totalGap = (barCount - 1) * 6;
      const barWidth = Math.max(4, (width - totalGap - 32) / barCount);

      for (let i = 0; i < barCount; i++) {
        const micVal = isConnected && !isMicMuted ? micBins[i] || 0 : 0;
        const outVal = isConnected && isPartnerSpeaking ? outBins[i] || 0 : 0;
        const activeVal = Math.max(micVal, outVal);

        const baseHeight = isConnected ? 6 : 3;
        const barHeight = Math.max(
          baseHeight,
          Math.min(height - 12, activeVal * (height - 14))
        );

        const x = 16 + i * (barWidth + 6);
        const y = (height - barHeight) / 2;

        if (outVal > micVal && outVal > 0.04) {
          ctx.fillStyle = "#7DD3FC";
        } else if (micVal > 0.04) {
          ctx.fillStyle = "#6EE7B7";
        } else {
          ctx.fillStyle = isConnected ? "rgba(199,210,254,0.55)" : "rgba(199,210,254,0.22)";
        }

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [
    isConnected,
    isMicMuted,
    isPartnerSpeaking,
    getMicFrequencyBins,
    getOutputFrequencyBins,
  ]);

  const initials = scenario.partnerName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const status = isConnected
    ? isPartnerSpeaking
      ? { label: "Tutor berbicara", dot: "bg-sky-400", text: "text-sky-200" }
      : isMicMuted
        ? { label: "Mikrofon dibisukan", dot: "bg-amber-400", text: "text-amber-200" }
        : { label: "Mendengarkan Anda", dot: "bg-emerald-400", text: "text-emerald-200" }
    : isConnecting
      ? { label: "Menghubungkan…", dot: "bg-amber-400", text: "text-amber-200" }
      : { label: "Siap mulai", dot: "bg-slate-400", text: "text-slate-300" };

  return (
    <section className="card overflow-hidden">
      {/* Dark stage */}
      <div className="relative bg-[radial-gradient(120%_120%_at_0%_0%,#312E81_0%,#1E1B4B_45%,#0F172A_100%)] text-white px-4 py-5 sm:px-7 sm:py-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-10 h-56 w-56 rounded-full bg-sky-500/15 blur-3xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl bg-gradient-to-br from-indigo-400 to-violet-500 grid place-items-center text-base sm:text-lg font-bold shadow-lg shadow-indigo-900/40">
                {initials}
              </div>
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-[#1E1B4B] ${status.dot} ${
                  isConnected ? "animate-pulse" : ""
                }`}
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{scenario.partnerName}</div>
              <div className="text-xs text-indigo-200/80 truncate">{scenario.partnerRole}</div>
            </div>
          </div>

          <div
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium ring-1 ring-white/15 ${status.text}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            {status.label}
            {isConnected && (
              <span className="font-mono tabular-nums text-white/70">
                · {formatDuration(sessionSeconds)}
              </span>
            )}
          </div>
        </div>

        <div className="relative mt-5">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-indigo-200/80">
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-medium text-white">
              {scenario.language}
            </span>
            <span className="truncate">{scenario.cityAndLocation}</span>
          </div>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold leading-tight tracking-tight">
            {scenario.title}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-indigo-100/75 max-w-2xl">
            {scenario.settingDescription}
          </p>
        </div>

        {/* Visualizer + mic control */}
        <div className="relative mt-6 flex flex-col items-center gap-4">
          <canvas
            ref={canvasRef}
            width={420}
            height={56}
            className="w-full max-w-[420px] h-[56px]"
          />

          {!isConnected ? (
            <button
              type="button"
              onClick={onStartLive}
              disabled={isConnecting}
              className="group relative inline-flex items-center justify-center gap-2.5 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-indigo-950 shadow-xl shadow-indigo-950/40 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70"
            >
              {!isConnecting && (
                <span className="absolute inset-0 rounded-full ring-4 ring-white/20 animate-ping [animation-duration:2.2s]" />
              )}
              <span className="relative grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                <Radio className="h-4 w-4" />
              </span>
              <span className="relative">
                {isConnecting ? "Menghubungkan…" : "Mulai Bicara Live"}
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMicMuted ? "Nyalakan mikrofon" : "Matikan mikrofon"}
                className={`grid h-14 w-14 place-items-center rounded-full ring-1 transition ${
                  isMicMuted
                    ? "bg-amber-400 text-amber-950 ring-amber-300"
                    : "bg-white/10 text-white ring-white/20 hover:bg-white/20"
                }`}
              >
                {isMicMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </button>

              {isPartnerSpeaking && (
                <button
                  type="button"
                  onClick={onInterruptPartner}
                  title="Hentikan suara lawan bicara untuk langsung berbicara"
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white/10 px-4 text-xs font-medium text-white ring-1 ring-white/20 hover:bg-white/20"
                >
                  <Hand className="h-4 w-4" />
                  Potong
                </button>
              )}

              <button
                type="button"
                onClick={onStopLive}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-rose-500 px-5 text-xs font-semibold text-white shadow-lg shadow-rose-900/30 hover:bg-rose-600"
              >
                <PhoneOff className="h-4 w-4" />
                Akhiri Sesi
              </button>
            </div>
          )}
        </div>

        {/* Live captions */}
        {(liveInputCaption || liveOutputCaption) && (
          <div className="relative mt-5 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                Suara Anda
              </div>
              <div className="text-white/90">{liveInputCaption || "…"}</div>
            </div>
            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10">
              <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-sky-300">
                {scenario.partnerName}
              </div>
              <div className="text-white/90">{liveOutputCaption || "…"}</div>
            </div>
          </div>
        )}
      </div>

      {/* Settings */}
      <div className="p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="voice-persona-select"
              className="block text-xs font-semibold text-slate-500 mb-1.5"
            >
              Suara lawan bicara
            </label>
            <select
              id="voice-persona-select"
              value={selectedVoice}
              onChange={(e) =>
                onChangeVoice(
                  e.target.value as "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon"
                )
              }
              disabled={isConnected || isConnecting}
              className="field"
            >
              {VOICE_PERSONAS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — {v.timbre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-500 mb-1.5">
              Metode panduan
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: "repeat_first", label: "Ulangi Kata", hint: "Dari dasar" },
                  { id: "guided", label: "Terpandu", hint: "+ Koreksi" },
                  { id: "immersive", label: "Imersif", hint: "100% target" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  disabled={isConnected || isConnecting}
                  onClick={() => onChangeScaffolding(mode.id)}
                  className={`min-w-0 rounded-lg px-1.5 py-1.5 text-center transition disabled:opacity-60 ${
                    scaffoldingMode === mode.id
                      ? "bg-white text-indigo-700 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight truncate">{mode.label}</div>
                  <div className="text-[10px] leading-tight opacity-70 truncate">{mode.hint}</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPronounceText(scenario.openingLineTarget)}
          className="btn-ghost w-full sm:w-auto"
        >
          <Volume2 className="w-4 h-4 text-indigo-600" />
          Dengarkan kalimat pembuka
        </button>
      </div>
    </section>
  );
});
