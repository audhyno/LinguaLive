import React, { useEffect, useState, memo } from "react";
import { X, Volume2, Plus, Check, BookOpen, Loader2 } from "lucide-react";
import { VocabularyCard, WordToken } from "../data/scenarios";

export interface PhraseAnalysisResult {
  naturalTranslation: string;
  literalBreakdown: string;
  phoneticGuide: string;
  wordBreakdown?: WordToken[];
  grammarPattern: string;
  registerAndNuance: string;
  alternativeExpressions: { phrase: string; nuance: string }[];
}

interface PhraseInspectorModalProps {
  phrase: string | null;
  language: string;
  level: string;
  contextScenario: string;
  onClose: () => void;
  onPronounce: (text: string) => void;
  isPronouncing: boolean;
  onSaveVocab: (card: Omit<VocabularyCard, "id" | "language">) => void;
}

export const PhraseInspectorModal: React.FC<PhraseInspectorModalProps> = memo(({
  phrase,
  language,
  level,
  contextScenario,
  onClose,
  onPronounce,
  isPronouncing,
  onSaveVocab,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PhraseAnalysisResult | null>(null);
  const [savedToDeck, setSavedToDeck] = useState(false);

  useEffect(() => {
    if (!phrase) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setSavedToDeck(false);

    fetch("/api/analyze-phrase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phrase,
        language,
        level,
        contextScenario,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Gagal menganalisis kalimat.");
        }
        return res.json();
      })
      .then((data: PhraseAnalysisResult) => {
        if (!cancelled) {
          setAnalysis(data);
          setLoading(false);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err?.message || "Gagal memuat analisis kalimat.");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [phrase, language, level, contextScenario]);

  if (!phrase) return null;

  const handleSave = () => {
    if (!analysis) return;
    onSaveVocab({
      term: phrase,
      readingOrPhonetic: analysis.phoneticGuide,
      translation: analysis.naturalTranslation,
      exampleSentence:
        analysis.alternativeExpressions?.[0]?.phrase || phrase,
      partOfSpeech: "Ungkapan",
    });
    setSavedToDeck(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="phrase-inspector-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 shadow-lg max-h-[88vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <span>Bedah Arti Per Kata &amp; Tata Bahasa</span>
              <span aria-hidden="true">·</span>
              <span>{language}</span>
              <span aria-hidden="true">·</span>
              <span>{level}</span>
            </div>
            <h3
              id="phrase-inspector-title"
              className="text-xl font-semibold text-slate-900 leading-snug"
            >
              {phrase}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Tutup analisis"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-5 space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onPronounce(phrase)}
              disabled={isPronouncing}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0284C7] hover:bg-[#0369A1] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isPronouncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              Dengarkan Pengucapan Penutur Asli
            </button>

            {analysis && (
              <button
                type="button"
                onClick={handleSave}
                disabled={savedToDeck}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {savedToDeck ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    Tersimpan di Dek Kosakata
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Simpan ke Dek Kosakata
                  </>
                )}
              </button>
            )}
          </div>

          {loading && (
            <div className="py-8 flex items-center gap-3 text-sm text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-[#0284C7]" />
              <span>Membedah arti Bahasa Indonesia per kata &amp; struktur kalimat...</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          {analysis && (
            <div className="space-y-5">
              {/* Per-word Bahasa Indonesia breakdown grid */}
              {analysis.wordBreakdown && analysis.wordBreakdown.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    Terjemahan Bahasa Indonesia Per Kata (Klik kata untuk mendengar suara):
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {analysis.wordBreakdown.map((token, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onPronounce(token.word)}
                        className="text-left px-3 py-2 rounded-lg bg-slate-50 hover:bg-[#0284C7]/5 border border-slate-200 hover:border-[#0284C7]/40 transition-colors"
                      >
                        <div className="text-sm font-semibold text-slate-900">
                          {token.word}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {token.reading}
                        </div>
                        <div className="text-xs font-medium text-[#0284C7] mt-0.5">
                          = {token.meaningId}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 mb-1">
                    Cara Baca / Fonetik
                  </div>
                  <p className="font-mono text-sm text-slate-900">
                    {analysis.phoneticGuide}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 mb-1">
                    Terjemahan Kalimat Utuh (Bahasa Indonesia)
                  </div>
                  <p className="text-sm font-medium text-slate-900">
                    {analysis.naturalTranslation}
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <div className="text-xs text-slate-500 mb-1">
                    Urutan Makna Harfiah
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {analysis.literalBreakdown}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200/80">
                  <div className="text-xs text-slate-500 mb-1">
                    Pola Tata Bahasa (Grammar)
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {analysis.grammarPattern}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200/80">
                  <div className="text-xs text-slate-500 mb-1">
                    Ketepatan Pilihan Kata &amp; Konteks Sopan Santun
                  </div>
                  <p className="text-sm text-slate-800 leading-relaxed">
                    {analysis.registerAndNuance}
                  </p>
                </div>
              </div>

              {analysis.alternativeExpressions?.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-600 mb-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#0284C7]" />
                    <span>Alternatif Pilihan Kata yang Lebih Tepat / Natural</span>
                  </div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white">
                    {analysis.alternativeExpressions.map((alt, idx) => (
                      <div
                        key={idx}
                        className="p-3 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-sm font-medium text-slate-900">
                            {alt.phrase}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {alt.nuance}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onPronounce(alt.phrase)}
                          className="p-2 text-slate-600 hover:text-[#0284C7] hover:bg-slate-100 rounded-lg transition-colors shrink-0"
                          title="Dengarkan pengucapan"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
