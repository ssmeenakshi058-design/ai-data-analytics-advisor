import { AlertTriangle, RefreshCw } from 'lucide-react';

interface GeminiStatusBannerProps {
  isAnalyzing: boolean;
  error: string | null;
  onRetry: () => void;
  sectionTitle: string;
}

export function GeminiStatusBanner({
  isAnalyzing,
  error,
  onRetry,
  sectionTitle,
}: GeminiStatusBannerProps) {
  if (isAnalyzing) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0D9488]">Powered by Gemini · Live Analysis Running</p>
            <h3 className="font-display text-lg font-semibold text-[#0B1F3A] mt-1">
              Generating tailored {sectionTitle.toLowerCase()}
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              Gemini is reviewing your full-dataset statistical profile, column schema, quality signals, and representative sample rows.
            </p>
          </div>
          <div
            className="w-6 h-6 border-2 border-[#0D9488] border-t-transparent rounded-full animate-spin shrink-0"
            aria-label="Analyzing dataset"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="border border-slate-100 rounded-lg p-4 space-y-2.5">
              <div className="h-3.5 w-1/3 bg-slate-100 rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-slate-200/70 rounded animate-pulse" />
              <div className="h-3 w-full bg-slate-100 rounded animate-pulse" />
              <div className="h-3 w-5/6 bg-slate-100 rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="bg-white border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
      >
        <div className="flex items-start gap-3.5">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-red-700">Gemini API Analysis Failed</p>
            <h3 className="font-display text-base font-semibold text-[#0B1F3A] mt-0.5">
              Unable to generate {sectionTitle.toLowerCase()}
            </h3>
            <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">{error}</p>
            <p className="text-xs text-slate-500 mt-2">
              Your local full-dataset profiling, interactive charts, and data quality audit remain fully available. No simulated or fallback AI answers are shown.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#132E54] transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Gemini Analysis
        </button>
      </div>
    );
  }

  return null;
}
