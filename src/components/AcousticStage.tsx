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

      ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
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
          ctx.fillStyle = "#0284C7";
        } else if (micVal > 0.04) {
          ctx.fillStyle = "#059669";
        } else {
          ctx.fillStyle = isConnected ? "#64748B" : "#CBD5E1";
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

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      {/* Partner & Scenario Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
            <span className="font-medium text-slate-700">{scenario.language}</span>
            <span aria-hidden="true">·</span>
            <span>{scenario.cityAndLocation}</span>
            <span aria-hidden="true">·</span>
            <span>
              Lawan Bicara: {scenario.partnerName} ({scenario.partnerRole})
            </span>
          </div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {scenario.title}
          </h2>
        </div>

        {/* Live Telemetry & Explicit State Indicator */}
        <div className="flex items-center gap-4 shrink-0">
          <div className="text-xs font-mono tabular-nums text-slate-700">
            {isConnected ? (
              isPartnerSpeaking ? (
                <span className="text-[#0284C7] font-semibold">
                  ▲ TUTOR BERBICARA · {formatDuration(sessionSeconds)}
                </span>
              ) : isMicMuted ? (
                <span className="text-amber-700 font-semibold">
                  ■ MIKROFON BISU · {formatDuration(sessionSeconds)}
                </span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  ● MIKROFON AKTIF · {formatDuration(sessionSeconds)}
                </span>
              )
            ) : isConnecting ? (
              <span className="text-amber-700 font-semibold">
                ◆ MENGHUBUNGKAN SUARA LIVE...
              </span>
            ) : (
              <span className="text-slate-500">
                ■ SIAP MULAI · SUARA LIVE 24kHz
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Parameter Controls Row: Voice Persona & Pedagogical Scaffolding */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="voice-persona-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            Suara Lawan Bicara AI (Gemini Live Voice)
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
            className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7] disabled:opacity-60"
          >
            {VOICE_PERSONAS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} — {v.timbre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-600 mb-1.5">
            Metode Panduan Percakapan
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: "repeat_first", label: "Ulangi Kata (Dari Dasar)" },
                { id: "guided", label: "Terpandu + Koreksi" },
                { id: "immersive", label: "100% Bahasa Target" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                disabled={isConnected || isConnecting}
                onClick={() => onChangeScaffolding(mode.id)}
                className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 ${
                  scaffoldingMode === mode.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Acoustic Spectrum Stage & Opening Scene Context */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600 leading-relaxed">
            <span className="font-semibold text-slate-900">Situasi & Panduan: </span>
            {scenario.settingDescription}
          </div>
          <button
            type="button"
            onClick={() => onPronounceText(scenario.openingLineTarget)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#0284C7]" />
            Dengarkan Kalimat Pembuka
          </button>
        </div>

        {/* Real-Time WebAudio Spectrum Visualizer */}
        <div className="bg-white border border-slate-200 rounded-lg p-3 flex flex-col sm:flex-row items-center justify-between gap-4">
          <canvas
            ref={canvasRef}
            width={420}
            height={56}
            className="w-full sm:w-[420px] h-[56px]"
          />

          <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end shrink-0">
            {!isConnected ? (
              <button
                type="button"
                onClick={onStartLive}
                disabled={isConnecting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 w-full sm:w-auto"
              >
                <Radio className="w-4 h-4" />
                {isConnecting
                  ? "Menghubungkan Suara Live..."
                  : "Mulai Bicara Live (Suara Real-Time)"}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    isMicMuted
                      ? "bg-amber-50 border-amber-300 text-amber-800"
                      : "bg-white border-slate-200 text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {isMicMuted ? (
                    <>
                      <MicOff className="w-4 h-4 text-amber-600" />
                      Nyalakan Mic
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-emerald-600" />
                      Matikan Mic
                    </>
                  )}
                </button>

                {isPartnerSpeaking && (
                  <button
                    type="button"
                    onClick={onInterruptPartner}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    title="Hentikan suara lawan bicara untuk langsung berbicara"
                  >
                    <Hand className="w-3.5 h-3.5" />
                    Potong Bicara
                  </button>
                )}

                <button
                  type="button"
                  onClick={onStopLive}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <PhoneOff className="w-3.5 h-3.5" />
                  Akhiri Sesi Suara
                </button>
              </>
            )}
          </div>
        </div>

        {/* Real-time streaming transcription preview when active */}
        {(liveInputCaption || liveOutputCaption) && (
          <div className="pt-2 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="text-slate-600">
              <span className="font-mono text-emerald-700 font-medium">
                SUARA ANDA (LIVE):{" "}
              </span>
              <span>{liveInputCaption || "..."}</span>
            </div>
            <div className="text-slate-600">
              <span className="font-mono text-[#0284C7] font-medium">
                {scenario.partnerName.toUpperCase()} (LIVE):{" "}
              </span>
              <span>{liveOutputCaption || "..."}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
});
