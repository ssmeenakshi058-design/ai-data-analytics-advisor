import { AlertTriangle, CheckCircle2, Compass } from 'lucide-react';
import type { GeminiAdvisorReport } from '../types/analytics';
import { GeminiStatusBanner } from './GeminiStatusBanner';

interface StatisticsAndBusinessViewProps {
  mode: 'statistics' | 'business';
  advisor: GeminiAdvisorReport | null;
  isAnalyzing: boolean;
  aiError: string | null;
  onRetryAnalysis: () => void;
}

export function StatisticsAndBusinessView({
  mode,
  advisor,
  isAnalyzing,
  aiError,
  onRetryAnalysis,
}: StatisticsAndBusinessViewProps) {
  if (!advisor) {
    return (
      <GeminiStatusBanner
        isAnalyzing={isAnalyzing}
        error={aiError}
        onRetry={onRetryAnalysis}
        sectionTitle={
          mode === 'statistics'
            ? 'Statistical Analysis Recommendations'
            : 'Business Insights & Strategic Recommendations'
        }
      />
    );
  }

  if (mode === 'statistics') {
    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-medium text-[#0D9488]">
            Powered by Gemini · Tailored Statistical Methodology
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
            Recommended Statistical &amp; Analytical Techniques
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
            Statistical tests, diagnostic methods, and exploratory techniques aligned with your dataset&apos;s variable types, sample size, and analytical questions.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {advisor.statisticalRecommendations.map((stat, idx) => (
            <article
              key={`${stat.techniqueName}-${idx}`}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#0D9488]">{stat.category}</div>
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {stat.techniqueName}
                </h2>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Purpose</h3>
                  <p className="text-sm text-slate-700 mt-1 leading-relaxed">{stat.purpose}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-slate-500">Expected Outcomes</h3>
                  <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                    {stat.expectedOutcomes}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs">
                <p className="text-slate-600">
                  <strong className="text-[#0B1F3A]">Applicable Columns: </strong>
                  <span className="font-mono">{stat.applicableColumns.join(', ')}</span>
                </p>
                <p className="text-slate-500">
                  <strong className="text-slate-700">Assumptions &amp; Notes: </strong>
                  {stat.assumptionsOrNotes}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    );
  }

  // Business Insights Mode
  const { applications, actionableRecommendations, expectedOutcomes, limitationsAndRisks } =
    advisor.businessInsights;

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <p className="text-xs font-medium text-[#0D9488]">
          Powered by Gemini · Executive Strategy &amp; Decision Support
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
          Business Insights &amp; Practical Applications
        </h1>
        <p className="text-sm text-slate-700 mt-2.5 leading-relaxed max-w-4xl">
          {advisor.executiveOverview}
        </p>
      </section>

      {/* Potential Business Applications */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
          High-Impact Business Applications
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {applications.map((app, idx) => (
            <article
              key={`${app.title}-${idx}`}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="text-xs font-semibold text-[#0D9488]">{app.department}</div>
                <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{app.title}</h3>
                <p className="text-sm text-slate-700 leading-relaxed">{app.description}</p>
                <div>
                  <h4 className="text-xs font-semibold text-slate-500 mb-1.5">Actionable Steps</h4>
                  <ol className="list-decimal list-inside space-y-1 text-sm text-slate-700">
                    {app.actionableSteps.map((step, sIdx) => (
                      <li key={sIdx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 text-xs text-slate-700">
                <strong className="text-[#0B1F3A]">Expected Outcome: </strong>
                {app.expectedOutcome}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Actionable Recommendations, Outcomes & Limitations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <Compass className="w-4 h-4 text-[#0D9488]" />
            <h2 className="font-display text-base font-bold">Actionable Recommendations</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
            {actionableRecommendations.map((rec, i) => (
              <li key={i} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                {rec}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
            <h2 className="font-display text-base font-bold">Expected Business Outcomes</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
            {expectedOutcomes.map((out, i) => (
              <li key={i} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                {out}
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h2 className="font-display text-base font-bold">Limitations &amp; Governance Risks</h2>
          </div>
          <ul className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
            {limitationsAndRisks.map((lim, i) => (
              <li key={i} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                {lim}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
