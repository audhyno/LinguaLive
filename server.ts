import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import { WebSocketServer, WebSocket } from "ws";
import { createServer as createViteServer } from "vite";
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
  FunctionDeclaration,
} from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fast in-memory caches to optimize load & response speed
const ttsCache = new Map<string, string>();
const breakdownCache = new Map<string, any>();
const phraseAnalysisCache = new Map<string, any>();

function getGenAIClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const logGrammarCorrectionDeclaration: FunctionDeclaration = {
  name: "logGrammarCorrection",
  description:
    "Catat koreksi ketika pelajar menggunakan kata yang kurang tepat (pilihan kata/diksi tidak natural) atau tata bahasa yang keliru. Panggil fungsi ini sambil tetap merespons secara ramah.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      originalPhrase: {
        type: Type.STRING,
        description: "Kalimat asli yang diucapkan pelajar.",
      },
      wrongWordUsed: {
        type: Type.STRING,
        description: "Kata spesifik yang kurang tepat digunakan oleh pelajar (misal: 'I want coffee' atau kata yang kurang pas).",
      },
      betterWordChoice: {
        type: Type.STRING,
        description: "Kata atau frasa pengganti yang lebih tepat dan natural.",
      },
      correctedPhrase: {
        type: Type.STRING,
        description: "Kalimat utuh yang sudah diperbaiki secara natural dalam bahasa target.",
      },
      explanation: {
        type: Type.STRING,
        description: "Penjelasan singkat dalam Bahasa Indonesia mengapa kata tersebut kurang tepat dan mengapa kata penggantinya lebih natural.",
      },
      category: {
        type: Type.STRING,
        description: "Kategori koreksi, misal: 'Pilihan Kata Kurang Tepat', 'Tata Bahasa', 'Kesopanan / Register', atau 'Partikel / Preposisi'.",
      },
    },
    required: [
      "originalPhrase",
      "wrongWordUsed",
      "betterWordChoice",
      "correctedPhrase",
      "explanation",
      "category",
    ],
  },
};

const saveVocabularyCardDeclaration: FunctionDeclaration = {
  name: "saveVocabularyCard",
  description:
    "Simpan kosakata atau ungkapan penting dari percakapan beserta arti Bahasa Indonesianya ke dek kartu belajar.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      term: {
        type: Type.STRING,
        description: "Kata atau frasa dalam bahasa target.",
      },
      readingOrPhonetic: {
        type: Type.STRING,
        description: "Cara baca / fonetik yang mudah diikuti penutur Bahasa Indonesia.",
      },
      translation: {
        type: Type.STRING,
        description: "Terjemahan arti dalam Bahasa Indonesia.",
      },
      exampleSentence: {
        type: Type.STRING,
        description: "Contoh kalimat pendek dalam bahasa target.",
      },
      partOfSpeech: {
        type: Type.STRING,
        description: "Jenis kata (Kata Benda, Kata Kerja, Frasa Sopan, Idiom, dll).",
      },
    },
    required: [
      "term",
      "readingOrPhonetic",
      "translation",
      "exampleSentence",
      "partOfSpeech",
    ],
  },
};

const advanceScenarioMilestoneDeclaration: FunctionDeclaration = {
  name: "advanceScenarioMilestone",
  description:
    "Tandai salah satu target latihan (milestone) selesai ketika pelajar berhasil mengucapkan atau menjawabnya.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      milestoneIndex: {
        type: Type.INTEGER,
        description: "Indeks 0, 1, atau 2 dari milestone yang selesai.",
      },
      feedbackNote: {
        type: Type.STRING,
        description: "Catatan pujian singkat dalam Bahasa Indonesia.",
      },
    },
    required: ["milestoneIndex", "feedbackNote"],
  },
};

function buildLiveSystemInstruction(params: {
  language: string;
  level: string;
  partnerName: string;
  partnerRole: string;
  scenarioTitle: string;
  settingDescription: string;
  scaffoldingMode: string;
  milestones: string[];
}): string {
  const milestonesList = params.milestones
    .map((m, idx) => `  [${idx}] ${m}`)
    .join("\n");

  const modeInstruction =
    params.scaffoldingMode === "repeat_first" ||
    params.scaffoldingMode === "supportive"
      ? `MODE BELAJAR DARI DASAR (ULANGI KATA):
- Di awal percakapan dan setiap mengenalkan kalimat baru, ajak pelajar menirukan/mengulangi kalimat pendek setelah Anda (contoh: "Mari mulai dari dasar! Coba ulangi kata-kata saya: ...").
- Gunakan Bahasa Indonesia untuk membimbing, memberi arti per kata secara singkat, dan meminta pelajar mengulangi kalimat dalam bahasa ${params.language}.
- Setelah pelajar berhasil mengulangi kalimat dasar, lanjutkan ke kalimat berikutnya secara bertahap.`
      : params.scaffoldingMode === "guided"
      ? `MODE TERPANDU (GUIDED):
- Bicara dalam bahasa ${params.language} dengan tempo jelas. Jika pelajar ragu atau menggunakan kata yang kurang tepat, bantu dengan penjelasan Bahasa Indonesia dan minta mereka mengulangi kalimat yang benar.`
      : `MODE IMERSIF (100% BAHASA TARGET):
- Bicara sepenuhnya dalam bahasa ${params.language}, namun tetap koreksi secara ramah jika ada pilihan kata yang kurang tepat.`;

  return `Anda adalah ${params.partnerName} (${params.partnerRole}) dalam skenario "${params.scenarioTitle}".
Bahasa yang sedang dipelajari oleh user: ${params.language} (Level: ${params.level}).
Bahasa pengantar/penjelasan untuk user: Bahasa Indonesia.
Latar: ${params.settingDescription}

${modeInstruction}

ATURAN UTAMA LAWAN BICARA & PELATIH:
1. PANDUAN DARI DASAR (REPEAT-AFTER-ME): Pada awal percakapan, bimbing user dengan ramah untuk mengulangi kata atau kalimat pendek setelah Anda ("Coba ulangi setelah saya: ...").
2. KOREKSI KATA YANG KURANG TEPAT: Setiap kali user menggunakan kata yang kurang tepat, kurang sopan, atau terjemahan harfiah yang tidak natural dalam bahasa ${params.language}, Anda WAJIB:
   - Memberitahu dengan ramah dalam Bahasa Indonesia kata mana yang kurang tepat dan kata apa yang seharusnya digunakan, lalu meminta user mengulangi kalimat yang sudah diperbaiki.
   - Memanggil tool "logGrammarCorrection" agar koreksi kata tersebut tercatat di panel Koreksi Pilihan Kata.
3. Jaga setiap respons suara tetap ringkas (1-3 kalimat) agar user punya banyak kesempatan berbicara dan mengulangi kata.
4. Panggil "saveVocabularyCard" saat mengenalkan kata kunci penting, dan panggil "advanceScenarioMilestone" ketika user menyelesaikan salah satu target berikut:
${milestonesList}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "5mb" }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (request, socket, head) => {
    const reqUrl = request.url || "";
    if (reqUrl.startsWith("/live")) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit("connection", ws, request);
      });
    }
  });

  wss.on("connection", (clientWs: WebSocket, request: http.IncomingMessage) => {
    const urlObj = new URL(request.url || "/live", "http://localhost:3000");
    const language = urlObj.searchParams.get("language") || "English";
    const level = urlObj.searchParams.get("level") || "A1 Beginner";
    const voiceName = urlObj.searchParams.get("voice") || "Zephyr";
    const partnerName = urlObj.searchParams.get("partnerName") || "Oliver Bennett";
    const partnerRole =
      urlObj.searchParams.get("partnerRole") || "Friendly Barista & Speaking Coach";
    const scenarioTitle =
      urlObj.searchParams.get("scenarioTitle") ||
      "Bahasa Inggris Dasar: Memesan Kopi & Mengobrol di London";
    const settingDescription =
      urlObj.searchParams.get("settingDescription") ||
      "Kafe di London untuk latihan percakapan dari dasar.";
    const scaffoldingMode =
      urlObj.searchParams.get("scaffoldingMode") || "repeat_first";

    let milestones: string[] = [];
    try {
      const rawMilestones = urlObj.searchParams.get("milestones");
      if (rawMilestones) {
        milestones = JSON.parse(rawMilestones);
      }
    } catch {
      milestones = [];
    }

    const ai = getGenAIClient();
    const systemInstruction = buildLiveSystemInstruction({
      language,
      level,
      partnerName,
      partnerRole,
      scenarioTitle,
      settingDescription,
      scaffoldingMode,
      milestones,
    });

    let isClosed = false;

    const sessionPromise = ai.live.connect({
      model: "gemini-3.8-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction,
        tools: [
          {
            functionDeclarations: [
              logGrammarCorrectionDeclaration,
              saveVocabularyCardDeclaration,
              advanceScenarioMilestoneDeclaration,
            ],
          },
        ],
      },
      callbacks: {
        onopen: () => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: "connected" }));
          }
        },
        onmessage: (message: LiveServerMessage) => {
          if (clientWs.readyState !== WebSocket.OPEN) return;

          const parts = message.serverContent?.modelTurn?.parts;
          if (parts && parts.length > 0) {
            for (const part of parts) {
              if (part.inlineData?.data) {
                clientWs.send(
                  JSON.stringify({
                    type: "audio",
                    audio: part.inlineData.data,
                  })
                );
              }
            }
          }

          const inputText = (message.serverContent as any)?.inputTranscription
            ?.text;
          if (inputText) {
            clientWs.send(
              JSON.stringify({
                type: "inputTranscription",
                text: inputText,
              })
            );
          }

          const outputText = (message.serverContent as any)?.outputTranscription
            ?.text;
          if (outputText) {
            clientWs.send(
              JSON.stringify({
                type: "outputTranscription",
                text: outputText,
              })
            );
          }

          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }

          if (message.serverContent?.turnComplete) {
            clientWs.send(JSON.stringify({ type: "turnComplete" }));
          }

          if (message.toolCall?.functionCalls?.length) {
            const functionResponses: any[] = [];
            for (const fc of message.toolCall.functionCalls) {
              clientWs.send(
                JSON.stringify({
                  type: "toolCall",
                  name: fc.name,
                  args: fc.args,
                  id: fc.id,
                })
              );
              functionResponses.push({
                id: fc.id,
                name: fc.name,
                response: { result: "recorded_in_studio_ui" },
              });
            }

            sessionPromise
              .then((session) => {
                if (!isClosed) {
                  session.sendToolResponse({ functionResponses });
                }
              })
              .catch((err) => {
                console.error("Error sending tool response:", err);
              });
          }
        },
        onerror: (err: any) => {
          console.error("Gemini Live error:", err);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(
              JSON.stringify({
                type: "error",
                message:
                  err?.message ||
                  "Sesi suara Live mengalami kendala koneksi.",
              })
            );
          }
        },
        onclose: () => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ type: "closed" }));
          }
        },
      },
    });

    sessionPromise.catch((err: any) => {
      console.error("Failed to establish Gemini Live session:", err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: "error",
            message:
              err?.message ||
              "Gagal terhubung ke Gemini Live API. Pastikan GEMINI_API_KEY aktif di Settings > Secrets.",
          })
        );
      }
    });

    clientWs.on("message", (raw) => {
      try {
        const payload = JSON.parse(raw.toString());
        sessionPromise
          .then((session) => {
            if (isClosed) return;
            if (payload.type === "audio" && payload.audio) {
              session.sendRealtimeInput({
                audio: {
                  data: payload.audio,
                  mimeType: "audio/pcm;rate=16000",
                },
              });
            } else if (payload.type === "text" && payload.text) {
              session.sendRealtimeInput({
                text: payload.text,
              });
            }
          })
          .catch((err) => {
            console.error("Session send error:", err);
          });
      } catch (err) {
        console.error("Invalid client WS payload:", err);
      }
    });

    clientWs.on("close", () => {
      isClosed = true;
      sessionPromise
        .then((session) => {
          session.close();
        })
        .catch(() => {});
    });
  });

  // REST Endpoint 1: Native TTS Pronunciation with Server-Side Cache
  app.post("/api/pronounce", async (req, res) => {
    try {
      const { text, voiceName = "Zephyr", language = "English" } = req.body;
      if (!text || typeof text !== "string") {
        res.status(400).json({ error: "Teks diperlukan untuk pengucapan." });
        return;
      }

      const cacheKey = `${language}:${voiceName}:${text.trim()}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        res.json({ audioWavBase64: cached, cached: true });
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text,
                speechMetadata: {
                  style: `Clear, articulate native ${language} pronunciation for language learners`,
                },
              } as any,
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(500).json({ error: "Model TTS tidak mengembalikan audio." });
        return;
      }

      if (ttsCache.size > 200) {
        const firstKey = ttsCache.keys().next().value;
        if (firstKey) ttsCache.delete(firstKey);
      }
      ttsCache.set(cacheKey, base64Audio);

      res.json({ audioWavBase64: base64Audio });
    } catch (error: any) {
      console.error("TTS Pronunciation Error:", error);
      res.status(500).json({
        error: error?.message || "Gagal membuat suara pengucapan.",
      });
    }
  });

  // REST Endpoint 2: Fast Per-Word Indonesian Breakdown for Live Transcripts
  app.post("/api/word-breakdown", async (req, res) => {
    try {
      const { text, language } = req.body;
      if (!text || typeof text !== "string") {
        res.status(400).json({ error: "Text is required" });
        return;
      }

      const cacheKey = `${language}:${text.trim()}`;
      if (breakdownCache.has(cacheKey)) {
        res.json(breakdownCache.get(cacheKey));
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Berikan terjemahan Bahasa Indonesia secara utuh, cara baca fonetik, dan terjemahan per kata (word-by-word breakdown) ke dalam Bahasa Indonesia untuk kalimat bahasa ${language} berikut:
"${text}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              phonetic: {
                type: Type.STRING,
                description: "Cara baca / fonetik kalimat utuh.",
              },
              translationId: {
                type: Type.STRING,
                description: "Terjemahan kalimat utuh dalam Bahasa Indonesia yang alami.",
              },
              wordBreakdown: {
                type: Type.ARRAY,
                description: "Daftar kata/frasa berurutan beserta cara baca dan arti Bahasa Indonesianya.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING, description: "Kata dalam bahasa asli" },
                    reading: { type: Type.STRING, description: "Cara baca fonetik" },
                    meaningId: { type: Type.STRING, description: "Arti per kata dalam Bahasa Indonesia" },
                  },
                  required: ["word", "reading", "meaningId"],
                },
              },
            },
            required: ["phonetic", "translationId", "wordBreakdown"],
          },
        },
      });

      const parsed = JSON.parse((response.text || "{}").trim());
      if (breakdownCache.size > 300) {
        const firstKey = breakdownCache.keys().next().value;
        if (firstKey) breakdownCache.delete(firstKey);
      }
      breakdownCache.set(cacheKey, parsed);
      res.json(parsed);
    } catch (error: any) {
      console.error("Word breakdown error:", error);
      res.status(500).json({ error: "Gagal memuat terjemahan per kata." });
    }
  });

  // REST Endpoint 3: Deep Phrase & Word-by-Word Indonesian Breakdown Modal
  app.post("/api/analyze-phrase", async (req, res) => {
    try {
      const { phrase, language, level, contextScenario } = req.body;
      if (!phrase) {
        res.status(400).json({ error: "Phrase is required." });
        return;
      }

      const cacheKey = `${language}:${level}:${phrase.trim()}`;
      if (phraseAnalysisCache.has(cacheKey)) {
        res.json(phraseAnalysisCache.get(cacheKey));
        return;
      }

      const ai = getGenAIClient();
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Analisis kalimat bahasa ${language} ini dari skenario "${contextScenario}" untuk pelajar Indonesia (level ${level}):
"${phrase}"
Jelaskan semuanya dalam Bahasa Indonesia, termasuk arti per kata (wordBreakdown), pola tata bahasa, dan ketepatan pilihan katanya.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              naturalTranslation: {
                type: Type.STRING,
                description: "Terjemahan Bahasa Indonesia yang natural.",
              },
              literalBreakdown: {
                type: Type.STRING,
                description: "Penjelasan susunan arti kata demi kata dalam Bahasa Indonesia.",
              },
              phoneticGuide: {
                type: Type.STRING,
                description: "Panduan cara pengucapan / fonetik untuk penutur Indonesia.",
              },
              wordBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    reading: { type: Type.STRING },
                    meaningId: { type: Type.STRING },
                  },
                  required: ["word", "reading", "meaningId"],
                },
              },
              grammarPattern: {
                type: Type.STRING,
                description: "Penjelasan pola kalimat / grammar dalam Bahasa Indonesia.",
              },
              registerAndNuance: {
                type: Type.STRING,
                description: "Penjelasan tingkat kesopanan dan ketepatan pilihan kata dalam Bahasa Indonesia.",
              },
              alternativeExpressions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    phrase: { type: Type.STRING },
                    nuance: {
                      type: Type.STRING,
                      description: "Arti dan nuansa penggunaannya dalam Bahasa Indonesia",
                    },
                  },
                  required: ["phrase", "nuance"],
                },
              },
            },
            required: [
              "naturalTranslation",
              "literalBreakdown",
              "phoneticGuide",
              "wordBreakdown",
              "grammarPattern",
              "registerAndNuance",
              "alternativeExpressions",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || "{}").trim());
      phraseAnalysisCache.set(cacheKey, parsed);
      res.json(parsed);
    } catch (error: any) {
      console.error("Phrase analysis error:", error);
      res.status(500).json({
        error: error?.message || "Gagal menganalisis kalimat.",
      });
    }
  });

  // REST Endpoint 4: Guided Practice Turn with Word Choice Correction & Per-Word Breakdown
  app.post("/api/practice-turn", async (req, res) => {
    try {
      const {
        userMessage,
        language,
        level,
        partnerName,
        partnerRole,
        scenarioTitle,
        settingDescription,
        scaffoldingMode = "repeat_first",
        milestones = [],
        history = [],
      } = req.body;

      const ai = getGenAIClient();
      const historyText = history
        .slice(-6)
        .map(
          (m: any) =>
            `${m.speaker === "user" ? "Pelajar" : partnerName}: ${m.text}`
        )
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Anda adalah ${partnerName} (${partnerRole}) dalam skenario "${scenarioTitle}" (${settingDescription}).
Bahasa yang dipelajari: ${language} (Level: ${level}).
Mode Panduan: ${scaffoldingMode}.
Target Milestones:
${milestones.map((m: string, i: number) => `[${i}] ${m}`).join("\n")}

Riwayat Percakapan:
${historyText}

Pesan baru dari Pelajar: "${userMessage}"

TUGAS ANDA:
1. Berikan terjemahan per kata Bahasa Indonesia untuk pesan Pelajar (userWordBreakdown) dan kalimat balasan Anda (replyWordBreakdown).
2. EVALUASI PILIHAN KATA PELAJAR: Apakah ada kata yang kurang tepat digunakan (misal kurang sopan, terjemahan harfiah yang kaku, salah preposisi, atau salah grammar)? Jika ada (atau bisa dibuat lebih natural), set hasGrammarCorrection = true, sebutkan kata yang kurang tepat di wrongWordUsed, kata pengganti yang tepat di betterWordChoice, kalimat penuh yang benar di correctedPhrase, dan jelaskan alasannya dalam Bahasa Indonesia di explanation.
3. PANDUAN DARI DASAR: Dalam balasan Anda (replyTarget), meresponslah secara ramah dalam bahasa ${language}, lalu pada coachRepeatPromptId berikan panduan singkat dalam Bahasa Indonesia yang mengajak pelajar mengulangi kalimat berikutnya (repeatTargetPhrase).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              userTranslationId: {
                type: Type.STRING,
                description: "Terjemahan Bahasa Indonesia dari kalimat pelajar.",
              },
              userWordBreakdown: {
                type: Type.ARRAY,
                description: "Terjemahan per kata Bahasa Indonesia untuk kalimat yang dikirim pelajar.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    reading: { type: Type.STRING },
                    meaningId: { type: Type.STRING },
                  },
                  required: ["word", "reading", "meaningId"],
                },
              },
              replyTarget: {
                type: Type.STRING,
                description: "Respons lawan bicara dalam bahasa target.",
              },
              replyPhonetic: {
                type: Type.STRING,
                description: "Cara baca fonetik dari respons lawan bicara.",
              },
              replyTranslation: {
                type: Type.STRING,
                description: "Terjemahan Bahasa Indonesia dari respons lawan bicara.",
              },
              replyWordBreakdown: {
                type: Type.ARRAY,
                description: "Terjemahan per kata Bahasa Indonesia untuk setiap kata dalam replyTarget.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    word: { type: Type.STRING },
                    reading: { type: Type.STRING },
                    meaningId: { type: Type.STRING },
                  },
                  required: ["word", "reading", "meaningId"],
                },
              },
              coachRepeatPromptId: {
                type: Type.STRING,
                description: "Panduan singkat dalam Bahasa Indonesia yang menyuruh pelajar mengulangi kalimat selanjutnya (atau mengulangi perbaikan kata).",
              },
              repeatTargetPhrase: {
                type: Type.STRING,
                description: "Kalimat pendek dalam bahasa target yang disarankan untuk diulangi oleh pelajar selanjutnya.",
              },
              hasGrammarCorrection: {
                type: Type.BOOLEAN,
                description: "True jika ada pilihan kata yang kurang tepat atau tata bahasa yang perlu dikoreksi.",
              },
              grammarCorrection: {
                type: Type.OBJECT,
                properties: {
                  originalPhrase: { type: Type.STRING },
                  wrongWordUsed: {
                    type: Type.STRING,
                    description: "Kata spesifik yang kurang tepat digunakan pelajar.",
                  },
                  betterWordChoice: {
                    type: Type.STRING,
                    description: "Kata yang lebih tepat untuk menggantikannya.",
                  },
                  correctedPhrase: { type: Type.STRING },
                  explanation: {
                    type: Type.STRING,
                    description: "Penjelasan dalam Bahasa Indonesia mengapa kata tersebut kurang tepat.",
                  },
                  category: { type: Type.STRING },
                },
                required: [
                  "originalPhrase",
                  "wrongWordUsed",
                  "betterWordChoice",
                  "correctedPhrase",
                  "explanation",
                  "category",
                ],
              },
              vocabularyItem: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  readingOrPhonetic: { type: Type.STRING },
                  translation: {
                    type: Type.STRING,
                    description: "Arti dalam Bahasa Indonesia",
                  },
                  exampleSentence: { type: Type.STRING },
                  partOfSpeech: { type: Type.STRING },
                },
                required: [
                  "term",
                  "readingOrPhonetic",
                  "translation",
                  "exampleSentence",
                  "partOfSpeech",
                ],
              },
              completedMilestoneIndex: {
                type: Type.INTEGER,
                description: "0, 1, atau 2 jika milestone tercapai, atau -1 jika belum.",
              },
            },
            required: [
              "userTranslationId",
              "userWordBreakdown",
              "replyTarget",
              "replyPhonetic",
              "replyTranslation",
              "replyWordBreakdown",
              "coachRepeatPromptId",
              "repeatTargetPhrase",
              "hasGrammarCorrection",
              "grammarCorrection",
              "vocabularyItem",
              "completedMilestoneIndex",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text || "{}").trim());
      res.json(parsed);
    } catch (error: any) {
      console.error("Practice turn error:", error);
      res.status(500).json({
        error: error?.message || "Gagal memproses giliran percakapan.",
      });
    }
  });

  // REST Endpoint 5: Session Proficiency Debrief (in Bahasa Indonesia)
  app.post("/api/session-debrief", async (req, res) => {
    try {
      const {
        language,
        level,
        scenarioTitle,
        transcript = [],
        corrections = [],
      } = req.body;
      const ai = getGenAIClient();

      const transcriptSummary = transcript
        .map((t: any) => `${t.speaker.toUpperCase()}: ${t.text}`)
        .join("\n");

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Evaluasi sesi latihan percakapan bahasa ${language} ini ("${scenarioTitle}", target level ${level}).
Transkrip:
${transcriptSummary || "Sesi perkenalan singkat."}

Catatan Koreksi Pilihan Kata & Grammar:
${JSON.stringify(corrections)}

Berikan evaluasi pembelajaran dalam Bahasa Indonesia yang jelas dan memotivasi.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallSummary: {
                type: Type.STRING,
                description: "Ringkasan 2 kalimat dalam Bahasa Indonesia mengenai perkembangan percakapan pelajar.",
              },
              observedCefrAlignment: {
                type: Type.STRING,
                description: "Estimasi level CEFR yang terlihat dari percakapan.",
              },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              focusAreas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              recommendedPracticeDrill: {
                type: Type.STRING,
                description: "1 latihan mengulangi kalimat spesifik untuk sesi berikutnya.",
              },
            },
            required: [
              "overallSummary",
              "observedCefrAlignment",
              "strengths",
              "focusAreas",
              "recommendedPracticeDrill",
            ],
          },
        },
      });

      res.json(JSON.parse((response.text || "{}").trim()));
    } catch (error: any) {
      console.error("Session debrief error:", error);
      res.status(500).json({
        error: error?.message || "Gagal membuat evaluasi sesi.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, "dist");
    app.use(express.static(distPath, { maxAge: "1d" }));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`LinguaLive server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
