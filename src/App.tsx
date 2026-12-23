/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  connectLiveSession,
  type LiveConnection,
  type LiveEvent,
} from "./utils/liveClient";
import {
  Volume2,
  Send,
  Sparkles,
  CheckCircle2,
  Circle,
  BookOpen,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowRight,
  RotateCcw,
  Search,
  Repeat,
  Check,
  MessagesSquare,
  Globe2,
  Library,
  SpellCheck,
  Radio,
} from "lucide-react";
import {
  ROLEPLAY_SCENARIOS,
  CEFR_LEVELS,
  RoleplayScenario,
  VocabularyCard,
  GrammarCorrection,
  WordToken,
} from "./data/scenarios";
import {
  float32ToPcm16Base64,
  LiveAudioOutputQueue,
  playWavBase64,
} from "./utils/audioLive";
import { AcousticStage, ScaffoldingMode } from "./components/AcousticStage";
import { ScenarioIllustration } from "./components/ScenarioIllustration";
import { PhraseInspectorModal } from "./components/PhraseInspectorModal";

export interface TranscriptTurn {
  id: string;
  speaker: "partner" | "user";
  speakerName: string;
  text: string;
  phonetic?: string;
  translation?: string; // Bahasa Indonesia translation
  wordBreakdown?: WordToken[]; // Terjemahan Bahasa Indonesia per kata
  coachRepeatPromptId?: string;
  repeatTargetPhrase?: string;
  timestamp: string;
}

export interface SessionDebrief {
  overallSummary: string;
  observedCefrAlignment: string;
  strengths: string[];
  focusAreas: string[];
  recommendedPracticeDrill: string;
}

type ActiveTab = "studio" | "scenarios" | "vocabulary" | "grammar";

// Client-side audio & word breakdown cache for instant 0ms replay
const clientAudioCache = new Map<string, string>();
const clientBreakdownCache = new Map<
  string,
  { phonetic: string; translationId: string; wordBreakdown: WordToken[] }
>();

export default function App() {
  // Navigation & Scenario State (Defaults to English Foundational Scenario)
  const [activeTab, setActiveTab] = useState<ActiveTab>("studio");
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    ROLEPLAY_SCENARIOS[0].id
  );
  const currentScenario: RoleplayScenario =
    ROLEPLAY_SCENARIOS.find((s) => s.id === selectedScenarioId) ||
    ROLEPLAY_SCENARIOS[0];

  const [selectedCefr, setSelectedCefr] = useState<string>(
    currentScenario.defaultCefr
  );
  const [selectedVoice, setSelectedVoice] = useState<
    "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon"
  >(currentScenario.defaultVoice);
  const [scaffoldingMode, setScaffoldingMode] =
    useState<ScaffoldingMode>("repeat_first");

  // Guided Repeat-After-Me Stepper State
  const [activeDrillStepIndex, setActiveDrillStepIndex] = useState<number>(0);
  const [completedDrillSteps, setCompletedDrillSteps] = useState<number[]>([]);

  // Conversation & Pedagogical State
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([
    {
      id: "opening-turn",
      speaker: "partner",
      speakerName: currentScenario.partnerName,
      text: currentScenario.openingLineTarget,
      phonetic: currentScenario.openingLinePhonetic,
      translation: currentScenario.openingLineTranslation,
      wordBreakdown: currentScenario.openingWordBreakdown,
      coachRepeatPromptId: currentScenario.openingCoachGuideId,
      repeatTargetPhrase:
        currentScenario.repeatDrillSteps[0]?.targetPhrase || "",
      timestamp: "00:00",
    },
  ]);
  const [showTranslations, setShowTranslations] = useState<boolean>(true);
  const [showWordByWord, setShowWordByWord] = useState<boolean>(true);
  const [completedMilestones, setCompletedMilestones] = useState<number[]>([]);
  const [milestoneNotes, setMilestoneNotes] = useState<Record<number, string>>(
    {}
  );

  // Vocabulary & Grammar Decks (persisted in localStorage v2 with Indonesian translations)
  const [vocabularyDeck, setVocabularyDeck] = useState<VocabularyCard[]>(() => {
    try {
      const saved = localStorage.getItem("lingualive_vocab_id_v2");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return ROLEPLAY_SCENARIOS.flatMap((sc) =>
      sc.starterVocabulary.map((v, idx) => ({
        ...v,
        id: `${sc.id}-init-${idx}`,
        language: sc.language,
        mastered: false,
      }))
    );
  });

  const [grammarLog, setGrammarLog] = useState<GrammarCorrection[]>(() => {
    try {
      const saved = localStorage.getItem("lingualive_grammar_id_v2");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [
      {
        id: "sample-en-corr-1",
        originalPhrase: "I want one hot latte, give me here.",
        wrongWordUsed: "I want ... give me here",
        betterWordChoice: "Could I have ... for here, please?",
        correctedPhrase: "Could I have a hot latte for here, please?",
        explanation:
          "Kata 'I want' dan 'give me' terdengar terlalu langsung/kurang sopan saat memesan di kafe. Gunakan 'Could I have...' dan 'for here' (untuk minum di tempat).",
        category: "Pilihan Kata Kurang Tepat",
        timestamp: "Contoh",
        language: "English",
      },
      {
        id: "sample-ja-corr-1",
        originalPhrase: "水をください、おすすめは何？",
        wrongWordUsed: "何？ (Nani?)",
        betterWordChoice: "何ですか？ (Nan desu ka?)",
        correctedPhrase: "お水を一つお願いします。今日のおすすめは何ですか？",
        explanation:
          "Menggunakan '何？ (Nani?)' tanpa 'ですか (desu ka)' terdengar terlalu kasual kepada staf restoran. Tambahkan 'お願いします' dan 'ですか'.",
        category: "Kesopanan / Pilihan Kata",
        timestamp: "Contoh",
        language: "Japanese",
      },
    ];
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "lingualive_vocab_id_v2",
        JSON.stringify(vocabularyDeck)
      );
    } catch {
      // ignore
    }
  }, [vocabularyDeck]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "lingualive_grammar_id_v2",
        JSON.stringify(grammarLog)
      );
    } catch {
      // ignore
    }
  }, [grammarLog]);

  // Live API WebSocket & Audio State
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false);
  const [isPartnerSpeaking, setIsPartnerSpeaking] = useState<boolean>(false);
  const [sessionSeconds, setSessionSeconds] = useState<number>(0);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveInputCaption, setLiveInputCaption] = useState<string>("");
  const [liveOutputCaption, setLiveOutputCaption] = useState<string>("");

  // Refs for WebSocket & WebAudio
  const wsRef = useRef<LiveConnection | null>(null);
  const isMutedRef = useRef<boolean>(false);
  const isConnectedRef = useRef<boolean>(false);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const outputQueueRef = useRef<LiveAudioOutputQueue | null>(null);
  const pendingInputTranscriptRef = useRef<string>("");
  const pendingOutputTranscriptRef = useRef<string>("");
  const sessionSecondsRef = useRef<number>(0);

  // Text Input & Inspector & Debrief State
  const [textDraft, setTextDraft] = useState<string>("");
  const [isSendingTurn, setIsSendingTurn] = useState<boolean>(false);
  const [isPronouncing, setIsPronouncing] = useState<boolean>(false);
  const [inspectedPhrase, setInspectedPhrase] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<SessionDebrief | null>(null);
  const [isGeneratingDebrief, setIsGeneratingDebrief] =
    useState<boolean>(false);

  // Filter states for Scenario Library & Vocabulary Deck
  const [scenarioFilterLang, setScenarioFilterLang] = useState<string>("all");
  const [vocabSearch, setVocabSearch] = useState<string>("");
  const [vocabFilterLang, setVocabFilterLang] = useState<string>("all");
  const [newVocabTerm, setNewVocabTerm] = useState<string>("");
  const [newVocabReading, setNewVocabReading] = useState<string>("");
  const [newVocabTranslation, setNewVocabTranslation] = useState<string>("");
  const [newVocabExample, setNewVocabExample] = useState<string>("");

  // Initialize Output Audio Queue
  useEffect(() => {
    outputQueueRef.current = new LiveAudioOutputQueue((speaking) => {
      setIsPartnerSpeaking(speaking);
    });
    return () => {
      outputQueueRef.current?.close();
    };
  }, []);

  // Timer when Live Session is connected
  useEffect(() => {
    if (!isConnected) return;
    const interval = window.setInterval(() => {
      setSessionSeconds((prev) => {
        const next = prev + 1;
        sessionSecondsRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isConnected]);

  const formatTimestamp = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  };

  // Automatically enrich live transcript turns with per-word Bahasa Indonesia breakdown
  const enrichTurnWithWordBreakdown = useCallback(
    async (turnId: string, text: string, language: string) => {
      const clean = text.trim();
      if (!clean) return;
      const cacheKey = `${language}:${clean}`;
      if (clientBreakdownCache.has(cacheKey)) {
        const cached = clientBreakdownCache.get(cacheKey)!;
        setTranscript((prev) =>
          prev.map((t) =>
            t.id === turnId
              ? {
                  ...t,
                  phonetic: cached.phonetic,
                  translation: cached.translationId,
                  wordBreakdown: cached.wordBreakdown,
                }
              : t
          )
        );
        return;
      }

      try {
        const res = await fetch("/api/word-breakdown", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: clean, language }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.wordBreakdown) {
          clientBreakdownCache.set(cacheKey, data);
          setTranscript((prev) =>
            prev.map((t) =>
              t.id === turnId
                ? {
                    ...t,
                    phonetic: data.phonetic || t.phonetic,
                    translation: data.translationId || t.translation,
                    wordBreakdown: data.wordBreakdown,
                  }
                : t
            )
          );
        }
      } catch {
        // non-blocking background enrichment
      }
    },
    []
  );

  const stopLiveSession = useCallback(() => {
    isConnectedRef.current = false;
    setIsConnected(false);
    setIsConnecting(false);
    setIsPartnerSpeaking(false);

    if (scriptProcessorRef.current) {
      try {
        scriptProcessorRef.current.disconnect();
      } catch {
        // ignore
      }
      scriptProcessorRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (
      inputAudioCtxRef.current &&
      inputAudioCtxRef.current.state !== "closed"
    ) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }
    inputAnalyserRef.current = null;

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    outputQueueRef.current?.interrupt();
    setLiveInputCaption("");
    setLiveOutputCaption("");
  }, []);

  useEffect(() => {
    return () => {
      stopLiveSession();
    };
  }, [stopLiveSession]);

  // Switch scenario handler
  const handleSelectScenario = (scenario: RoleplayScenario) => {
    if (isConnected) {
      stopLiveSession();
    }
    setSelectedScenarioId(scenario.id);
    setSelectedCefr(scenario.defaultCefr);
    setSelectedVoice(scenario.defaultVoice);
    setActiveDrillStepIndex(0);
    setCompletedDrillSteps([]);
    setCompletedMilestones([]);
    setMilestoneNotes({});
    setDebrief(null);
    setLiveError(null);
    setTranscript([
      {
        id: `opening-${scenario.id}-${Date.now()}`,
        speaker: "partner",
        speakerName: scenario.partnerName,
        text: scenario.openingLineTarget,
        phonetic: scenario.openingLinePhonetic,
        translation: scenario.openingLineTranslation,
        wordBreakdown: scenario.openingWordBreakdown,
        coachRepeatPromptId: scenario.openingCoachGuideId,
        repeatTargetPhrase: scenario.repeatDrillSteps[0]?.targetPhrase || "",
        timestamp: "00:00",
      },
    ]);
    setActiveTab("studio");
  };

  const startLiveSession = async () => {
    setLiveError(null);
    setIsConnecting(true);
    setSessionSeconds(0);
    sessionSecondsRef.current = 0;
    pendingInputTranscriptRef.current = "";
    pendingOutputTranscriptRef.current = "";

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;

      const source = inputCtx.createMediaStreamSource(stream);
      const analyser = inputCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.75;
      inputAnalyserRef.current = analyser;

      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      scriptProcessorRef.current = processor;

      source.connect(analyser);
      analyser.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (
          !isConnectedRef.current ||
          isMutedRef.current ||
          !wsRef.current ||
          !wsRef.current.isOpen()
        ) {
          return;
        }
        const channelData = e.inputBuffer.getChannelData(0);
        const base64Audio = float32ToPcm16Base64(channelData);
        wsRef.current.sendAudio(base64Audio);
      };

      const handleLiveEvent = (msg: LiveEvent) => {
        try {

          if (msg.type === "connected") {
            isConnectedRef.current = true;
            setIsConnected(true);
            setIsConnecting(false);
          } else if (msg.type === "audio" && msg.audio) {
            outputQueueRef.current?.enqueuePcm24kBase64(msg.audio);
          } else if (msg.type === "interrupted") {
            outputQueueRef.current?.interrupt();
          } else if (msg.type === "inputTranscription" && msg.text) {
            pendingInputTranscriptRef.current += msg.text;
            setLiveInputCaption(pendingInputTranscriptRef.current);
          } else if (msg.type === "outputTranscription" && msg.text) {
            if (pendingInputTranscriptRef.current.trim()) {
              const userText = pendingInputTranscriptRef.current.trim();
              const turnId = `user-live-${Date.now()}`;
              pendingInputTranscriptRef.current = "";
              setLiveInputCaption("");
              setTranscript((prev) => [
                ...prev,
                {
                  id: turnId,
                  speaker: "user",
                  speakerName: "Anda",
                  text: userText,
                  timestamp: formatTimestamp(sessionSecondsRef.current),
                },
              ]);
              enrichTurnWithWordBreakdown(
                turnId,
                userText,
                currentScenario.language
              );
            }
            pendingOutputTranscriptRef.current += msg.text;
            setLiveOutputCaption(pendingOutputTranscriptRef.current);
          } else if (msg.type === "turnComplete") {
            if (pendingInputTranscriptRef.current.trim()) {
              const userText = pendingInputTranscriptRef.current.trim();
              const turnId = `user-live-${Date.now()}`;
              pendingInputTranscriptRef.current = "";
              setLiveInputCaption("");
              setTranscript((prev) => [
                ...prev,
                {
                  id: turnId,
                  speaker: "user",
                  speakerName: "Anda",
                  text: userText,
                  timestamp: formatTimestamp(sessionSecondsRef.current),
                },
              ]);
              enrichTurnWithWordBreakdown(
                turnId,
                userText,
                currentScenario.language
              );
            }
            if (pendingOutputTranscriptRef.current.trim()) {
              const partnerText = pendingOutputTranscriptRef.current.trim();
              const turnId = `partner-live-${Date.now()}`;
              pendingOutputTranscriptRef.current = "";
              setLiveOutputCaption("");
              setTranscript((prev) => [
                ...prev,
                {
                  id: turnId,
                  speaker: "partner",
                  speakerName: currentScenario.partnerName,
                  text: partnerText,
                  timestamp: formatTimestamp(sessionSecondsRef.current),
                },
              ]);
              enrichTurnWithWordBreakdown(
                turnId,
                partnerText,
                currentScenario.language
              );
            }
          } else if (msg.type === "toolCall") {
            const { name } = msg;
            const args = msg.args as any;
            if (name === "logGrammarCorrection" && args) {
              setGrammarLog((prev) => [
                {
                  id: `live-corr-${Date.now()}`,
                  originalPhrase: args.originalPhrase || "",
                  wrongWordUsed: args.wrongWordUsed || "",
                  betterWordChoice: args.betterWordChoice || "",
                  correctedPhrase: args.correctedPhrase || "",
                  explanation: args.explanation || "",
                  category: args.category || "Pilihan Kata Kurang Tepat",
                  timestamp: formatTimestamp(sessionSecondsRef.current),
                  language: currentScenario.language,
                },
                ...prev,
              ]);
            } else if (name === "saveVocabularyCard" && args) {
              setVocabularyDeck((prev) => {
                if (prev.some((v) => v.term === args.term)) return prev;
                return [
                  {
                    id: `live-vocab-${Date.now()}`,
                    term: args.term || "",
                    readingOrPhonetic: args.readingOrPhonetic || "",
                    translation: args.translation || "",
                    exampleSentence: args.exampleSentence || "",
                    partOfSpeech: args.partOfSpeech || "Kosakata",
                    language: currentScenario.language,
                    mastered: false,
                  },
                  ...prev,
                ];
              });
            } else if (name === "advanceScenarioMilestone" && args) {
              const idx = Number(args.milestoneIndex);
              if (!Number.isNaN(idx) && idx >= 0 && idx < 3) {
                setCompletedMilestones((prev) =>
                  prev.includes(idx) ? prev : [...prev, idx]
                );
                if (args.feedbackNote) {
                  setMilestoneNotes((prev) => ({
                    ...prev,
                    [idx]: args.feedbackNote,
                  }));
                }
              }
            }
          } else if (msg.type === "error") {
            setLiveError(
              msg.message || "Terjadi kendala pada sesi suara Live."
            );
            stopLiveSession();
          } else if (msg.type === "closed") {
            stopLiveSession();
          }
        } catch (err) {
          console.error("Error handling Live message:", err);
        }
      };

      const connection = await connectLiveSession(
        {
          language: currentScenario.language,
          level: selectedCefr,
          voice: selectedVoice,
          partnerName: currentScenario.partnerName,
          partnerRole: currentScenario.partnerRole,
          scenarioTitle: currentScenario.title,
          settingDescription: currentScenario.settingDescription,
          scaffoldingMode,
          milestones: currentScenario.milestones,
        },
        handleLiveEvent
      );
      if (!mediaStreamRef.current) {
        // Session was stopped while connecting.
        connection.close();
        return;
      }
      wsRef.current = connection;
      // onopen can fire before connect() resolves; mark connected here as well.
      if (connection.isOpen()) {
        isConnectedRef.current = true;
        setIsConnected(true);
        setIsConnecting(false);
      }
    } catch (err: any) {
      console.error("Failed to start microphone or Live session:", err);
      setLiveError(
        err?.message ||
          "Akses mikrofon belum diizinkan atau tidak tersedia. Anda tetap dapat berlatih dengan fitur Ulangi Kata, suara pengucapan, dan kolom ketik di bawah."
      );
      stopLiveSession();
    }
  };

  const handleToggleMute = useCallback(() => {
    setIsMicMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  const getMicFrequencyBins = useCallback((): number[] => {
    if (!inputAnalyserRef.current || isMutedRef.current) {
      return new Array(24).fill(0);
    }
    const analyser = inputAnalyserRef.current;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    const result: number[] = [];
    const step = Math.max(1, Math.floor(data.length / 24));
    for (let i = 0; i < 24; i++) {
      result.push((data[i * step] || 0) / 255);
    }
    return result;
  }, []);

  const getOutputFrequencyBins = useCallback((): number[] => {
    return outputQueueRef.current?.getFrequencyBins(24) || new Array(24).fill(0);
  }, []);

  // Fast Native TTS Pronunciation with Client-Side Cache
  const handlePronounceText = useCallback(
    async (text: string) => {
      if (!text || isPronouncing) return;
      const cacheKey = `${currentScenario.language}:${selectedVoice}:${text.trim()}`;
      const cachedWav = clientAudioCache.get(cacheKey);
      if (cachedWav) {
        playWavBase64(cachedWav).catch(() => {});
        return;
      }

      setIsPronouncing(true);
      try {
        const res = await fetch("/api/pronounce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            voiceName: selectedVoice,
            language: currentScenario.language,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.audioWavBase64) {
          throw new Error(data.error || "Gagal memutar pengucapan.");
        }
        clientAudioCache.set(cacheKey, data.audioWavBase64);
        await playWavBase64(data.audioWavBase64);
      } catch (err: any) {
        setLiveError(err?.message || "Gagal memutar suara pengucapan.");
      } finally {
        setIsPronouncing(false);
      }
    },
    [currentScenario.language, selectedVoice, isPronouncing]
  );

  // Send a conversational turn (either into active Live session or via /api/practice-turn)
  const handleSendPracticeMessage = async (
    messageText?: string,
    fromDrillIndex?: number
  ) => {
    const content = (messageText ?? textDraft).trim();
    if (!content || isSendingTurn) return;
    if (!messageText) setTextDraft("");

    if (typeof fromDrillIndex === "number") {
      setCompletedDrillSteps((prev) =>
        prev.includes(fromDrillIndex) ? prev : [...prev, fromDrillIndex]
      );
      if (fromDrillIndex + 1 < currentScenario.repeatDrillSteps.length) {
        setActiveDrillStepIndex(fromDrillIndex + 1);
      }
    }

    const userTurnId = `user-${Date.now()}`;
    const userTurn: TranscriptTurn = {
      id: userTurnId,
      speaker: "user",
      speakerName: "Anda",
      text: content,
      timestamp: formatTimestamp(sessionSeconds),
    };
    setTranscript((prev) => [...prev, userTurn]);

    // If Live WebSocket is active, send directly to the live session and enrich per-word breakdown
    if (
      isConnected &&
      wsRef.current &&
      wsRef.current.isOpen()
    ) {
      wsRef.current.sendText(content);
      enrichTurnWithWordBreakdown(
        userTurnId,
        content,
        currentScenario.language
      );
      return;
    }

    // Otherwise execute structured practice turn via /api/practice-turn
    setIsSendingTurn(true);
    setLiveError(null);
    try {
      const res = await fetch("/api/practice-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: content,
          language: currentScenario.language,
          level: selectedCefr,
          partnerName: currentScenario.partnerName,
          partnerRole: currentScenario.partnerRole,
          scenarioTitle: currentScenario.title,
          settingDescription: currentScenario.settingDescription,
          scaffoldingMode,
          milestones: currentScenario.milestones,
          history: transcript,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses balasan lawan bicara.");
      }

      // Update user's turn with per-word Indonesian breakdown
      if (data.userWordBreakdown || data.userTranslationId) {
        setTranscript((prev) =>
          prev.map((t) =>
            t.id === userTurnId
              ? {
                  ...t,
                  translation: data.userTranslationId,
                  wordBreakdown: data.userWordBreakdown,
                }
              : t
          )
        );
      }

      const partnerTurn: TranscriptTurn = {
        id: `partner-${Date.now()}`,
        speaker: "partner",
        speakerName: currentScenario.partnerName,
        text: data.replyTarget,
        phonetic: data.replyPhonetic,
        translation: data.replyTranslation,
        wordBreakdown: data.replyWordBreakdown,
        coachRepeatPromptId: data.coachRepeatPromptId,
        repeatTargetPhrase: data.repeatTargetPhrase,
        timestamp: formatTimestamp(sessionSeconds),
      };
      setTranscript((prev) => [...prev, partnerTurn]);

      if (data.hasGrammarCorrection && data.grammarCorrection?.correctedPhrase) {
        setGrammarLog((prev) => [
          {
            id: `corr-${Date.now()}`,
            originalPhrase:
              data.grammarCorrection.originalPhrase || content,
            wrongWordUsed: data.grammarCorrection.wrongWordUsed || "",
            betterWordChoice: data.grammarCorrection.betterWordChoice || "",
            correctedPhrase: data.grammarCorrection.correctedPhrase,
            explanation: data.grammarCorrection.explanation,
            category:
              data.grammarCorrection.category || "Pilihan Kata Kurang Tepat",
            timestamp: formatTimestamp(sessionSeconds),
            language: currentScenario.language,
          },
          ...prev,
        ]);
      }

      if (data.vocabularyItem?.term) {
        setVocabularyDeck((prev) => {
          if (prev.some((v) => v.term === data.vocabularyItem.term)) return prev;
          return [
            {
              id: `vocab-${Date.now()}`,
              ...data.vocabularyItem,
              language: currentScenario.language,
              mastered: false,
            },
            ...prev,
          ];
        });
      }

      if (
        typeof data.completedMilestoneIndex === "number" &&
        data.completedMilestoneIndex >= 0 &&
        data.completedMilestoneIndex < 3
      ) {
        const idx = data.completedMilestoneIndex;
        setCompletedMilestones((prev) =>
          prev.includes(idx) ? prev : [...prev, idx]
        );
      }

      handlePronounceText(data.replyTarget);
    } catch (err: any) {
      setLiveError(err?.message || "Gagal memproses giliran percakapan.");
    } finally {
      setIsSendingTurn(false);
    }
  };

  // Generate Session Proficiency Debrief
  const handleGenerateDebrief = async () => {
    setIsGeneratingDebrief(true);
    setLiveError(null);
    try {
      const res = await fetch("/api/session-debrief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: currentScenario.language,
          level: selectedCefr,
          scenarioTitle: currentScenario.title,
          transcript,
          corrections: grammarLog.filter(
            (g) => g.language === currentScenario.language
          ),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal membuat evaluasi sesi.");
      }
      setDebrief(data);
    } catch (err: any) {
      setLiveError(err?.message || "Gagal membuat evaluasi sesi.");
    } finally {
      setIsGeneratingDebrief(false);
    }
  };

  const handleSaveCustomVocab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVocabTerm.trim() || !newVocabTranslation.trim()) return;
    setVocabularyDeck((prev) => [
      {
        id: `custom-${Date.now()}`,
        term: newVocabTerm.trim(),
        readingOrPhonetic: newVocabReading.trim() || "—",
        translation: newVocabTranslation.trim(),
        exampleSentence: newVocabExample.trim() || newVocabTerm.trim(),
        partOfSpeech: "Kosakata",
        language: currentScenario.language,
        mastered: false,
      },
      ...prev,
    ]);
    setNewVocabTerm("");
    setNewVocabReading("");
    setNewVocabTranslation("");
    setNewVocabExample("");
  };

  const uniqueLanguages = Array.from(
    new Set(ROLEPLAY_SCENARIOS.map((s) => s.language))
  );

  const filteredScenarios = ROLEPLAY_SCENARIOS.filter(
    (s) => scenarioFilterLang === "all" || s.language === scenarioFilterLang
  );

  const filteredVocabulary = vocabularyDeck.filter((v) => {
    const matchesLang =
      vocabFilterLang === "all" || v.language === vocabFilterLang;
    const q = vocabSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.term.toLowerCase().includes(q) ||
      v.translation.toLowerCase().includes(q) ||
      v.readingOrPhonetic.toLowerCase().includes(q);
    return matchesLang && matchesQuery;
  });

  const activeDrillStep =
    currentScenario.repeatDrillSteps[activeDrillStepIndex] ||
    currentScenario.repeatDrillSteps[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Top Bar Contract: Strictly 1 row, 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/75 backdrop-blur-xl border-b border-slate-200/70 px-4 sm:px-6 py-3">
        <div className="max-w-[1380px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#studio"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab("studio");
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30">
              <MessagesSquare className="h-[18px] w-[18px]" />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight text-slate-900">
              Lingua<span className="text-indigo-600">Live</span>
            </span>
          </a>

          {/* Zone 2: 4 concise single-line navigation links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100/80 text-sm font-medium text-slate-600"
          >
            {(
              [
                { id: "studio", label: "Studio Percakapan" },
                { id: "scenarios", label: "Pilihan Bahasa" },
                { id: "vocabulary", label: "Kamus Per Kata" },
                { id: "grammar", label: "Koreksi Kata" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3.5 py-1.5 rounded-lg transition whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? "bg-white text-indigo-700 font-semibold shadow-sm"
                    : "hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab("studio");
                if (isConnected) {
                  stopLiveSession();
                } else {
                  startLiveSession();
                }
              }}
              className={`whitespace-nowrap shrink-0 ${
                isConnected
                  ? "inline-flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold rounded-xl bg-rose-500 text-white hover:bg-rose-600"
                  : "btn-primary"
              }`}
            >
              <Radio className="h-4 w-4" />
              <span className="hidden min-[380px]:inline">
                {isConnected ? "Akhiri Sesi" : "Mulai Live"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Navigasi utama"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/70 bg-white/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4">
          {(
            [
              { id: "studio", label: "Studio", Icon: MessagesSquare },
              { id: "scenarios", label: "Bahasa", Icon: Globe2 },
              { id: "vocabulary", label: "Kamus", Icon: Library },
              { id: "grammar", label: "Koreksi", Icon: SpellCheck },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  active ? "text-indigo-700" : "text-slate-500"
                }`}
              >
                <span
                  className={`grid h-8 w-12 place-items-center rounded-full transition ${
                    active ? "bg-indigo-100" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-3.5 sm:px-6 pt-4 sm:pt-8 pb-6 md:pb-10">
        {liveError && (
          <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 text-sm text-amber-900">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Info Sesi Latihan</p>
                <p className="text-xs text-amber-800 mt-0.5">{liveError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveError(null)}
              className="text-xs font-medium text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0"
            >
              Tutup
            </button>
          </div>
        )}

        {/* VIEW 1: CONVERSATION STUDIO (Two-Zone Sandbox Layout) */}
        {activeTab === "studio" && (
          <div className="space-y-6">
            {/* Quick Language & Level Selector Bar */}
            <div className="card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-5">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 flex-1 min-w-0">
                <div className="sm:min-w-[270px] flex-1 min-w-0">
                  <label
                    htmlFor="scenario-switcher"
                    className="block text-xs font-semibold text-slate-500 mb-1.5"
                  >
                    Bahasa &amp; situasi percakapan
                  </label>
                  <select
                    id="scenario-switcher"
                    value={currentScenario.id}
                    onChange={(e) => {
                      const found = ROLEPLAY_SCENARIOS.find(
                        (s) => s.id === e.target.value
                      );
                      if (found) handleSelectScenario(found);
                    }}
                    className="field"
                  >
                    {ROLEPLAY_SCENARIOS.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.language} — {sc.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:min-w-[230px] min-w-0">
                  <label
                    htmlFor="cefr-selector"
                    className="block text-xs font-semibold text-slate-500 mb-1.5"
                  >
                    Level belajar
                  </label>
                  <select
                    id="cefr-selector"
                    value={selectedCefr}
                    onChange={(e) => setSelectedCefr(e.target.value)}
                    disabled={isConnected}
                    className="field"
                  >
                    {CEFR_LEVELS.map((lvl) => (
                      <option key={lvl.id} value={lvl.id}>
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Tabular Session Metrics Strip */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
                <div className="rounded-xl bg-indigo-50/70 ring-1 ring-indigo-100 px-3 py-2 lg:min-w-[110px]">
                  <div className="text-[11px] font-medium text-indigo-700/80 truncate">Tahap Ulangi</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-indigo-950">
                    {completedDrillSteps.length} /{" "}
                    {currentScenario.repeatDrillSteps.length}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50/70 ring-1 ring-emerald-100 px-3 py-2 lg:min-w-[110px]">
                  <div className="text-[11px] font-medium text-emerald-700/80 truncate">Target Selesai</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-emerald-950">
                    {completedMilestones.length} /{" "}
                    {currentScenario.milestones.length}
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50/70 ring-1 ring-amber-100 px-3 py-2 lg:min-w-[110px]">
                  <div className="text-[11px] font-medium text-amber-700/80 truncate">Koreksi Kata</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-amber-950">
                    {
                      grammarLog.filter(
                        (g) => g.language === currentScenario.language
                      ).length
                    }
                  </div>
                </div>
              </div>
            </div>

            {/* Two-Zone Sandbox Split: Left Interactive Stage (8 cols) + Right Coaching Deck (4 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT ZONE (8 cols): Acoustic Stage + Guided Repeat-After-Me Stepper + Per-Word Bilingual Transcript */}
              <div className="lg:col-span-8 space-y-6">
                <AcousticStage
                  scenario={currentScenario}
                  isConnected={isConnected}
                  isConnecting={isConnecting}
                  isMicMuted={isMicMuted}
                  isPartnerSpeaking={isPartnerSpeaking}
                  sessionSeconds={sessionSeconds}
                  selectedVoice={selectedVoice}
                  scaffoldingMode={scaffoldingMode}
                  liveInputCaption={liveInputCaption}
                  liveOutputCaption={liveOutputCaption}
                  getMicFrequencyBins={getMicFrequencyBins}
                  getOutputFrequencyBins={getOutputFrequencyBins}
                  onStartLive={startLiveSession}
                  onStopLive={stopLiveSession}
                  onToggleMute={handleToggleMute}
                  onInterruptPartner={() => outputQueueRef.current?.interrupt()}
                  onChangeVoice={setSelectedVoice}
                  onChangeScaffolding={setScaffoldingMode}
                  onPronounceText={handlePronounceText}
                />

                {/* PANDUAN DARI DASAR: LATIHAN ULANGI KATA (REPEAT-AFTER-ME STEPPER) */}
                {activeDrillStep && (
                  <div className="card p-4 sm:p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Repeat className="w-4 h-4" />
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-slate-900 leading-tight">
                            Ulangi Kata Tutor
                          </h3>
                          <p className="text-xs text-slate-500">Latihan dari dasar, tahap demi tahap</p>
                        </div>
                      </div>

                      {/* Step selector tabs */}
                      <div className="grid grid-flow-col auto-cols-fr gap-1 p-1 bg-slate-100 rounded-xl">
                        {currentScenario.repeatDrillSteps.map((step, idx) => {
                          const isDone = completedDrillSteps.includes(idx);
                          return (
                            <button
                              key={step.stepNumber}
                              type="button"
                              onClick={() => setActiveDrillStepIndex(idx)}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition whitespace-nowrap flex items-center justify-center gap-1 ${
                                activeDrillStepIndex === idx
                                  ? "bg-white text-indigo-700 shadow-sm"
                                  : "text-slate-600 hover:text-slate-900"
                              }`}
                            >
                              {isDone && (
                                <Check className="w-3 h-3 text-emerald-600" />
                              )}
                              <span>Tahap {step.stepNumber}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 border border-indigo-100 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-[#4F46E5]">
                          {activeDrillStep.stageLabel}
                        </div>
                        <div className="text-xs text-slate-600">
                          {activeDrillStep.coachInstructionId}
                        </div>
                      </div>

                      <div>
                        <div className="font-display text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                          “{activeDrillStep.targetPhrase}”
                        </div>
                        <div className="font-mono text-xs text-slate-500 mt-1">
                          Cara baca: {activeDrillStep.phonetic}
                        </div>
                        <div className="text-sm font-medium text-slate-700 mt-1">
                          Arti: {activeDrillStep.translationId}
                        </div>
                      </div>

                      {/* Per-word Bahasa Indonesia breakdown inside the Repeat Drill */}
                      <div>
                        <div className="text-xs font-medium text-slate-500 mb-2">
                          Arti per kata — ketuk untuk dengar:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeDrillStep.wordBreakdown.map((token, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handlePronounceText(token.word)}
                              className="text-left px-3 py-2 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition"
                            >
                              <div className="text-sm font-semibold text-slate-900">
                                {token.word}
                              </div>
                              <div className="font-mono text-[11px] text-slate-500">
                                {token.reading}
                              </div>
                              <div className="text-xs font-medium text-[#4F46E5] mt-0.5">
                                {token.meaningId}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handlePronounceText(activeDrillStep.targetPhrase)
                          }
                          disabled={isPronouncing}
                          className="btn-ghost"
                        >
                          <Volume2 className="w-4 h-4 text-[#4F46E5]" />
                          1. Dengarkan contoh
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleSendPracticeMessage(
                              activeDrillStep.targetPhrase,
                              activeDrillStepIndex
                            )
                          }
                          disabled={isSendingTurn}
                          className="btn-primary"
                        >
                          <Send className="w-4 h-4" />
                          2. Ulangi &amp; kirim ke {currentScenario.partnerName.split(" ")[0]}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Interactive Bilingual & Per-Word Transcript Stream */}
                <div className="card p-4 sm:p-6 space-y-5">
                  <div className="flex flex-col gap-3 pb-4 border-b border-slate-100">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        Transkrip Percakapan
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Lengkap dengan arti per kata. Ketuk kata untuk dengar cara bacanya.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowWordByWord((p) => !p)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          showWordByWord
                            ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                            : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {showWordByWord ? "Arti per kata: on" : "Arti per kata: off"}
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowTranslations((p) => !p)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        {showTranslations ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            Sembunyikan arti
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Tampilkan arti
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectScenario(currentScenario)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        title="Ulangi percakapan dari awal"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Mulai Ulang
                      </button>
                    </div>
                  </div>

                  {/* Transcript List */}
                  <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1 -mr-1">
                    {transcript.map((turn) => {
                      const isPartner = turn.speaker === "partner";
                      return (
                        <div
                          key={turn.id}
                          className={`p-4 border transition-colors ${
                            isPartner
                              ? "bg-slate-50 border-slate-200/80 rounded-2xl rounded-tl-md mr-3 sm:mr-12"
                              : "bg-gradient-to-br from-indigo-50 to-violet-50 border-indigo-100 rounded-2xl rounded-tr-md ml-3 sm:ml-12"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`font-semibold truncate ${isPartner ? "text-slate-800" : "text-indigo-700"}`}>
                                {turn.speakerName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {turn.timestamp}
                              </span>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                title="Dengarkan"
                                aria-label="Dengarkan"
                                onClick={() => handlePronounceText(turn.text)}
                                disabled={isPronouncing}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-[#4F46E5] hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0"
                              >
                                <Volume2 className="w-4 h-4" />
                                <span className="hidden sm:inline">Dengarkan</span>
                              </button>
                              <button
                                type="button"
                                title="Bedah kalimat"
                                aria-label="Bedah kalimat"
                                onClick={() => setInspectedPhrase(turn.text)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0"
                              >
                                <BookOpen className="w-4 h-4" />
                                <span className="hidden sm:inline">Bedah Kalimat</span>
                              </button>
                            </div>
                          </div>

                          <p className="text-base font-semibold text-slate-900 leading-relaxed">
                            {turn.text}
                          </p>

                          {turn.phonetic && (
                            <p className="font-mono text-xs text-slate-500 mt-1">
                              Cara baca: {turn.phonetic}
                            </p>
                          )}

                          {showTranslations && turn.translation && (
                            <p className="text-sm text-slate-700 mt-2 pt-2 border-t border-slate-200/70">
                              <span className="text-xs font-medium text-slate-500">
                                Arti Indonesia:{" "}
                              </span>
                              {turn.translation}
                            </p>
                          )}

                          {/* TERJEMAHAN BAHASA INDONESIA PER KATA */}
                          {showWordByWord &&
                            turn.wordBreakdown &&
                            turn.wordBreakdown.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-slate-200/70">
                                <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                                  Arti per kata:
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {turn.wordBreakdown.map((w, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() => handlePronounceText(w.word)}
                                      className="text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#4F46E5]/5 border border-slate-200 hover:border-[#4F46E5]/40 transition-colors"
                                    >
                                      <div className="text-xs font-semibold text-slate-900">
                                        {w.word}
                                      </div>
                                      <div className="font-mono text-[10px] text-slate-400">
                                        {w.reading}
                                      </div>
                                      <div className="text-[11px] font-medium text-[#4F46E5]">
                                        {w.meaningId}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                          {/* Dynamic Repeat-After-Me Coach Prompt on Partner Turn */}
                          {isPartner &&
                            turn.coachRepeatPromptId &&
                            turn.repeatTargetPhrase && (
                              <div className="mt-3 p-3 rounded-lg bg-[#4F46E5]/[0.06] border border-[#4F46E5]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="text-xs text-slate-700 space-y-0.5">
                                  <div className="font-semibold text-slate-900">
                                    Panduan Ulangi Kata: {turn.coachRepeatPromptId}
                                  </div>
                                  <div className="font-medium text-[#4F46E5]">
                                    “{turn.repeatTargetPhrase}”
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handlePronounceText(
                                        turn.repeatTargetPhrase!
                                      )
                                    }
                                    className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                                  >
                                    Dengar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSendPracticeMessage(
                                        turn.repeatTargetPhrase!
                                      )
                                    }
                                    disabled={isSendingTurn}
                                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-md whitespace-nowrap shrink-0"
                                  >
                                    Ulangi Kalimat Ini
                                  </button>
                                </div>
                              </div>
                            )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Interactive Practice Input Bar */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendPracticeMessage();
                    }}
                    className="pt-3 border-t border-slate-100 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      placeholder={`Ketik kalimat dalam ${currentScenario.language}…`}
                      className="field flex-1 min-w-0 !rounded-full !px-4"
                    />
                    <button
                      type="submit"
                      disabled={!textDraft.trim() || isSendingTurn}
                      aria-label="Kirim dan cek kata"
                      className="btn-primary !rounded-full shrink-0 !px-4"
                    >
                      {isSendingTurn ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {isSendingTurn ? "Mengecek…" : "Kirim & Cek"}
                      </span>
                    </button>
                  </form>
                </div>
              </div>

              {/* RIGHT ZONE (4 cols): Koreksi Pilihan Kata + Kalimat Bantuan + Target Latihan */}
              <div className="lg:col-span-4 space-y-6">
                {/* 1. Live Word Choice & Grammar Correction Feed (Prioritized as requested) */}
                <div className="card p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">
                        01. Koreksi Kata yang Kurang Tepat
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Lawan bicara AI otomatis mengoreksi kata yang kurang pas dan menyarankan kata yang natural.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleGenerateDebrief}
                      disabled={isGeneratingDebrief}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isGeneratingDebrief ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
                      )}
                      Evaluasi
                    </button>
                  </div>

                  {debrief && (
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3 text-xs">
                      <div className="font-semibold text-slate-900">
                        Evaluasi Percakapan ·{" "}
                        <span className="font-mono text-[#4F46E5]">
                          {debrief.observedCefrAlignment}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        {debrief.overallSummary}
                      </p>
                      {debrief.recommendedPracticeDrill && (
                        <div className="pt-2 border-t border-slate-200 text-slate-800">
                          <span className="font-semibold">Latihan Berikutnya: </span>
                          {debrief.recommendedPracticeDrill}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="space-y-3 max-h-80 overflow-y-auto">
                    {grammarLog
                      .filter((g) => g.language === currentScenario.language)
                      .slice(0, 5)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between text-slate-500">
                            <span className="font-semibold text-slate-700">
                              {item.category}
                            </span>
                            <span className="font-mono tabular-nums">
                              {item.timestamp}
                            </span>
                          </div>

                          {(item.wrongWordUsed || item.betterWordChoice) && (
                            <div className="p-2 rounded bg-white border border-slate-200 space-y-1">
                              {item.wrongWordUsed && (
                                <div className="text-red-700">
                                  <span className="font-medium">
                                    Kata kurang tepat:{" "}
                                  </span>
                                  <span className="line-through">
                                    {item.wrongWordUsed}
                                  </span>
                                </div>
                              )}
                              {item.betterWordChoice && (
                                <div className="text-emerald-800">
                                  <span className="font-medium">
                                    Gunakan kata:{" "}
                                  </span>
                                  <span className="font-semibold">
                                    {item.betterWordChoice}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="text-slate-500 line-through">
                            “{item.originalPhrase}”
                          </div>
                          <div className="font-semibold text-emerald-800">
                            → “{item.correctedPhrase}”
                          </div>
                          <p className="text-slate-600 leading-relaxed">
                            {item.explanation}
                          </p>
                          <div className="pt-1 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handlePronounceText(item.correctedPhrase)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100"
                            >
                              <Volume2 className="w-3 h-3 text-[#4F46E5]" />
                              Dengar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendPracticeMessage(item.correctedPhrase)
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#4F46E5] bg-white border border-[#4F46E5]/30 rounded hover:bg-[#4F46E5]/5"
                            >
                              <Repeat className="w-3 h-3" />
                              Ulangi Kalimat Benar
                            </button>
                          </div>
                        </div>
                      ))}

                    {grammarLog.filter(
                      (g) => g.language === currentScenario.language
                    ).length === 0 && (
                      <div className="py-6 text-center text-xs text-slate-500">
                        Belum ada koreksi kata untuk {currentScenario.language}. Cobalah kirim kalimat atau bicara di mikrofon!
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Contextual Scaffolding Prompts with Per-Word Meaning */}
                <div className="card p-4 sm:p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      02. Contoh Kalimat Percakapan &amp; Arti Per Kata
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Gunakan kalimat di bawah ini untuk melatih percakapan secara bertahap.
                    </p>
                  </div>

                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/60">
                    {currentScenario.suggestedPrompts.map((prompt, idx) => (
                      <div key={idx} className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">
                            {prompt.intent}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePronounceText(prompt.target)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-[#4F46E5] bg-white border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                            >
                              Dengar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendPracticeMessage(prompt.target)
                              }
                              disabled={isSendingTurn}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-md transition-colors whitespace-nowrap shrink-0"
                            >
                              Ucapkan
                            </button>
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-slate-900 leading-snug">
                          {prompt.target}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {prompt.phonetic}
                        </p>
                        <p className="text-xs text-slate-700">
                          {prompt.translation}
                        </p>
                        {prompt.wordBreakdown?.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {prompt.wordBreakdown.map((wb, wIdx) => (
                              <span
                                key={wIdx}
                                className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded px-1.5 py-0.5"
                              >
                                <strong className="text-slate-900">
                                  {wb.word}
                                </strong>{" "}
                                = {wb.meaningId}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Scenario Objectives / Milestones */}
                <div className="card p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      03. Target Latihan Skenario
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {completedMilestones.length}/
                      {currentScenario.milestones.length} Selesai
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentScenario.culturalNote}
                  </p>

                  <div className="space-y-2.5 pt-1">
                    {currentScenario.milestones.map((m, idx) => {
                      const done = completedMilestones.includes(idx);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setCompletedMilestones((prev) =>
                              prev.includes(idx)
                                ? prev.filter((item) => item !== idx)
                                : [...prev, idx]
                            )
                          }
                          className={`w-full text-left p-3 rounded-lg border transition-colors flex items-start gap-3 ${
                            done
                              ? "bg-emerald-50/60 border-emerald-200 text-slate-900"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div className="text-xs leading-relaxed">
                            <span
                              className={
                                done
                                  ? "font-medium line-through opacity-80"
                                  : "font-medium"
                              }
                            >
                              {m}
                            </span>
                            {milestoneNotes[idx] && (
                              <p className="text-[11px] text-emerald-700 mt-1">
                                ✓ {milestoneNotes[idx]}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: SCENARIO LIBRARY */}
        {activeTab === "scenarios" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
                  Pilihan Bahasa &amp; Skenario Percakapan Dari Dasar
                </h1>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                  Tersedia Bahasa Inggris, Jepang, Korea, Prancis, Spanyol, dan Jerman lengkap dengan panduan ulangi kata dan terjemahan Bahasa Indonesia per kata.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setScenarioFilterLang("all")}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    scenarioFilterLang === "all"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Semua Bahasa
                </button>
                {uniqueLanguages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setScenarioFilterLang(lang)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      scenarioFilterLang === lang
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredScenarios.map((sc) => {
                const isSelected = sc.id === currentScenario.id;
                return (
                  <div
                    key={sc.id}
                    className={`bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-colors ${
                      isSelected
                        ? "border-[#4F46E5]"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <ScenarioIllustration
                        motif={sc.motifType}
                        cityLabel={sc.cityAndLocation}
                        language={sc.language}
                      />

                      <div className="p-5 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">
                            {sc.language}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{sc.defaultCefr}</span>
                          <span aria-hidden="true">·</span>
                          <span>Suara: {sc.defaultVoice}</span>
                        </div>

                        <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                          {sc.title}
                        </h2>

                        <p className="text-xs text-slate-600 leading-relaxed">
                          {sc.settingDescription}
                        </p>

                        <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                          <span className="font-medium text-slate-700">
                            Lawan Bicara:{" "}
                          </span>
                          {sc.partnerName} ({sc.partnerRole})
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2">
                      <button
                        type="button"
                        onClick={() => handleSelectScenario(sc)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>
                          {isSelected
                            ? "Kembali ke Studio Aktif"
                            : "Mulai Latihan Bahasa Ini"}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 3: VOCABULARY DECK */}
        {activeTab === "vocabulary" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
                  Kamus Kosakata &amp; Ungkapan (Terjemahan Indonesia)
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Daftar kata dan kalimat penting beserta cara baca dan artinya dalam Bahasa Indonesia.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={vocabSearch}
                    onChange={(e) => setVocabSearch(e.target.value)}
                    placeholder="Cari kata atau arti Indonesia..."
                    className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>

                <select
                  value={vocabFilterLang}
                  onChange={(e) => setVocabFilterLang(e.target.value)}
                  className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800"
                >
                  <option value="all">Semua Bahasa</option>
                  {uniqueLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <form
              onSubmit={handleSaveCustomVocab}
              className="card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kata / Frasa ({currentScenario.language})
                </label>
                <input
                  type="text"
                  value={newVocabTerm}
                  onChange={(e) => setNewVocabTerm(e.target.value)}
                  placeholder="Contoh: Could I have..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Cara Baca / Fonetik
                </label>
                <input
                  type="text"
                  value={newVocabReading}
                  onChange={(e) => setNewVocabReading(e.target.value)}
                  placeholder="Contoh: kud ai hev"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Arti Bahasa Indonesia
                </label>
                <input
                  type="text"
                  value={newVocabTranslation}
                  onChange={(e) => setNewVocabTranslation(e.target.value)}
                  placeholder="Contoh: Bolehkah saya pesan..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Contoh Kalimat
                </label>
                <input
                  type="text"
                  value={newVocabExample}
                  onChange={(e) => setNewVocabExample(e.target.value)}
                  placeholder="Kalimat contoh"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Tambah Kata
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredVocabulary.map((card) => (
                <div
                  key={card.id}
                  className="card p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <div>
                        <span className="font-medium text-slate-700">
                          {card.language}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{card.partOfSpeech}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handlePronounceText(card.term)}
                          className="p-1.5 text-slate-500 hover:text-[#4F46E5] hover:bg-slate-100 rounded-md transition-colors"
                          title="Dengarkan pengucapan"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setVocabularyDeck((prev) =>
                              prev.filter((item) => item.id !== card.id)
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-slate-100 rounded-md transition-colors"
                          title="Hapus kartu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-lg font-semibold text-slate-900">
                      {card.term}
                    </h3>
                    <p className="font-mono text-xs text-slate-500">
                      Cara baca: {card.readingOrPhonetic}
                    </p>
                    <p className="text-sm font-medium text-[#4F46E5] pt-1">
                      Arti: {card.translation}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                      Contoh: {card.exampleSentence}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setInspectedPhrase(card.term)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
                    >
                      Bedah Per Kata
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setVocabularyDeck((prev) =>
                          prev.map((item) =>
                            item.id === card.id
                              ? { ...item, mastered: !item.mastered }
                              : item
                          )
                        )
                      }
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        card.mastered
                          ? "text-emerald-700"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      {card.mastered ? "✓ Sudah Hafal" : "Tandai Hafal"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 4: GRAMMAR & WORD CHOICE CORRECTION LOG */}
        {activeTab === "grammar" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
                  Catatan Koreksi Kata yang Kurang Tepat &amp; Grammar
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Daftar koreksi pilihan kata (diksi), kesopanan, dan struktur kalimat dari lawan bicara AI Anda.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGenerateDebrief}
                disabled={isGeneratingDebrief}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {isGeneratingDebrief ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                Buat Evaluasi Perkembangan Belajar
              </button>
            </div>

            {debrief && (
              <div className="card p-4 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
                  <div>
                    <div className="text-xs text-slate-500">
                      Evaluasi Sesi · {currentScenario.language}
                    </div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Estimasi Level: {debrief.observedCefrAlignment}
                    </h2>
                  </div>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {debrief.overallSummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-900 mb-2">
                      Kelebihan Anda Saat Ini
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {debrief.strengths.map((s, i) => (
                        <li key={i}>• {s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-semibold text-slate-900 mb-2">
                      Fokus Perbaikan Pilihan Kata
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {debrief.focusAreas.map((f, i) => (
                        <li key={i}>• {f}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-4">Bahasa · Kategori</th>
                      <th className="py-3.5 px-4">Kata yang Kurang Tepat</th>
                      <th className="py-3.5 px-4">Kalimat yang Benar &amp; Natural</th>
                      <th className="py-3.5 px-4">Penjelasan (Bahasa Indonesia)</th>
                      <th className="py-3.5 px-4 text-right">Latihan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {grammarLog.map((entry) => (
                      <tr
                        key={entry.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <div className="text-xs font-medium text-slate-900">
                            {entry.language}
                          </div>
                          <div className="text-xs text-slate-500">
                            {entry.category} ·{" "}
                            <span className="font-mono tabular-nums">
                              {entry.timestamp}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top">
                          {entry.wrongWordUsed ? (
                            <div className="text-xs text-red-700 font-medium mb-1">
                              ✗ {entry.wrongWordUsed} →{" "}
                              <span className="text-emerald-700">
                                ✓ {entry.betterWordChoice}
                              </span>
                            </div>
                          ) : null}
                          <div className="text-slate-500 line-through text-xs">
                            {entry.originalPhrase}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 align-top font-medium text-emerald-800">
                          {entry.correctedPhrase}
                        </td>
                        <td className="py-3.5 px-4 align-top text-xs text-slate-600 leading-relaxed max-w-md">
                          {entry.explanation}
                        </td>
                        <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() =>
                              handlePronounceText(entry.correctedPhrase)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-[#4F46E5]" />
                            Dengar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/70 bg-white/60 backdrop-blur px-6 pt-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-5 mt-4">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <span className="hidden md:inline">
              LinguaLive · Belajar Percakapan Bahasa Inggris &amp; Bahasa Asing Dari Dasar dengan Terjemahan Indonesia Per Kata ·{" "}
            </span>
            Dibuat oleh{" "}
            <a href="https://audhyno.vercel.app" className="underline underline-offset-2 hover:text-slate-900" target="_blank" rel="noopener">
              Dude Audhyno Danarto
            </a>
          </div>
          <div className="hidden md:flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab("studio")}
              className="hover:text-slate-900 transition-colors"
            >
              Studio Percakapan
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveTab("scenarios")}
              className="hover:text-slate-900 transition-colors"
            >
              Pilihan Bahasa
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setActiveTab("vocabulary")}
              className="hover:text-slate-900 transition-colors"
            >
              Kamus Per Kata
            </button>
          </div>
        </div>
      </footer>

      {/* Linguistic & Cultural Phrase Breakdown Modal */}
      <PhraseInspectorModal
        phrase={inspectedPhrase}
        language={currentScenario.language}
        level={selectedCefr}
        contextScenario={currentScenario.title}
        onClose={() => setInspectedPhrase(null)}
        onPronounce={handlePronounceText}
        isPronouncing={isPronouncing}
        onSaveVocab={(card) => {
          setVocabularyDeck((prev) => [
            {
              ...card,
              id: `inspected-${Date.now()}`,
              language: currentScenario.language,
              mastered: false,
            },
            ...prev,
          ]);
        }}
      />
    </div>
  );
}
