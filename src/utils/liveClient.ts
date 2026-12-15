import {
  GoogleGenAI,
  LiveServerMessage,
  Session,
  type LiveConnectConfig,
} from "@google/genai";

// Browser-side Gemini Live connection.
// The server (/api/live-token) issues a single-use ephemeral token with the
// session config locked in, then the browser talks to Gemini Live directly.
// This replaces the old /live WebSocket proxy, which cannot run on Vercel.

export type LiveEvent =
  | { type: "connected" }
  | { type: "audio"; audio: string }
  | { type: "interrupted" }
  | { type: "inputTranscription"; text: string }
  | { type: "outputTranscription"; text: string }
  | { type: "turnComplete" }
  | { type: "toolCall"; name?: string; args?: any; id?: string }
  | { type: "error"; message: string }
  | { type: "closed" };

export interface LiveSessionParams {
  language: string;
  level: string;
  voice: string;
  partnerName: string;
  partnerRole: string;
  scenarioTitle: string;
  settingDescription: string;
  scaffoldingMode: string;
  milestones: string[];
}

export interface LiveConnection {
  isOpen(): boolean;
  sendAudio(base64Pcm16k: string): void;
  sendText(text: string): void;
  close(): void;
}

export async function connectLiveSession(
  params: LiveSessionParams,
  onEvent: (event: LiveEvent) => void
): Promise<LiveConnection> {
  const res = await fetch("/api/live-token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    throw new Error(
      data?.error || "Gagal mendapatkan token sesi Live dari server."
    );
  }

  const { token, model, config } = data as {
    token: string;
    model: string;
    config: LiveConnectConfig;
  };

  const ai = new GoogleGenAI({
    apiKey: token,
    httpOptions: { apiVersion: "v1alpha" },
  });

  let open = false;
  let closed = false;
  let session: Session | null = null;

  const emit = (event: LiveEvent) => {
    if (!closed || event.type === "closed") onEvent(event);
  };

  const handleMessage = (message: LiveServerMessage) => {
    const parts = message.serverContent?.modelTurn?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData?.data) {
          emit({ type: "audio", audio: part.inlineData.data });
        }
      }
    }

    const inputText = message.serverContent?.inputTranscription?.text;
    if (inputText) emit({ type: "inputTranscription", text: inputText });

    const outputText = message.serverContent?.outputTranscription?.text;
    if (outputText) emit({ type: "outputTranscription", text: outputText });

    if (message.serverContent?.interrupted) emit({ type: "interrupted" });
    if (message.serverContent?.turnComplete) emit({ type: "turnComplete" });

    const calls = message.toolCall?.functionCalls;
    if (calls?.length) {
      for (const fc of calls) {
        emit({ type: "toolCall", name: fc.name, args: fc.args, id: fc.id });
      }
      if (session && !closed) {
        session.sendToolResponse({
          functionResponses: calls.map((fc) => ({
            id: fc.id,
            name: fc.name,
            response: { result: "recorded_in_studio_ui" },
          })),
        });
      }
    }
  };

  session = await ai.live.connect({
    model,
    config,
    callbacks: {
      onopen: () => {
        open = true;
        emit({ type: "connected" });
      },
      onmessage: handleMessage,
      onerror: (err: ErrorEvent) => {
        emit({
          type: "error",
          message: err?.message || "Sesi suara Live mengalami kendala koneksi.",
        });
      },
      onclose: () => {
        open = false;
        if (!closed) {
          closed = true;
          onEvent({ type: "closed" });
        }
      },
    },
  });

  return {
    isOpen: () => open && !closed,
    sendAudio: (audio) => {
      if (!open || closed || !session) return;
      session.sendRealtimeInput({
        audio: { data: audio, mimeType: "audio/pcm;rate=16000" },
      });
    },
    sendText: (text) => {
      if (!open || closed || !session) return;
      session.sendRealtimeInput({ text });
    },
    close: () => {
      if (closed) return;
      closed = true;
      open = false;
      try {
        session?.close();
      } catch {
        // ignore
      }
    },
  };
}
