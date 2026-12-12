import { ArrowRight, Award, Check, Minus } from 'lucide-react';
import type { GeminiAdvisorReport } from '../types/analytics';
import { GeminiStatusBanner } from './GeminiStatusBanner';

interface ObjectivesAndMlViewProps {
  mode: 'objectives' | 'algorithms';
  advisor: GeminiAdvisorReport | null;
  isAnalyzing: boolean;
  aiError: string | null;
  onRetryAnalysis: () => void;
  selectedObjectiveId: string | null;
  onSelectObjective: (id: string) => void;
  onInspectAlgorithms: (id: string) => void;
}

export function ObjectivesAndMlView({
  mode,
  advisor,
  isAnalyzing,
  aiError,
  onRetryAnalysis,
  selectedObjectiveId,
  onSelectObjective,
  onInspectAlgorithms,
}: ObjectivesAndMlViewProps) {
  if (!advisor) {
    return (
      <GeminiStatusBanner
        isAnalyzing={isAnalyzing}
        error={aiError}
        onRetry={onRetryAnalysis}
        sectionTitle={
          mode === 'objectives'
            ? 'Analytical Objectives'
            : 'Machine Learning Algorithm Recommendations'
        }
      />
    );
  }

  const objectives = advisor.analyticalObjectives;

  if (mode === 'objectives') {
    const supervisedCount = objectives.filter((o) =>
      o.learningParadigm.startsWith('Supervised')
    ).length;
    const unsupervisedCount = objectives.length - supervisedCount;

    return (
      <div className="space-y-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <p className="text-xs font-medium text-[#0D9488]">
            Powered by Gemini · {supervisedCount} Supervised · {unsupervisedCount} Unsupervised Objectives
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
            Identified Analytical Objectives
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-3xl leading-relaxed">
            Based on your dataset&apos;s schema, variable types, and statistical profile, Gemini identified the following supervised and unsupervised modeling opportunities with mapped target and input features.
          </p>
        </section>

        <div className="grid grid-cols-1 gap-5">
          {objectives.map((obj, idx) => {
            const bestAlgo =
              obj.algorithms.find((a) => a.isBest) ??
              [...obj.algorithms].sort((a, b) => a.rank - b.rank)[0];

            return (
              <article
                key={obj.id || idx}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0D9488]">{obj.learningParadigm}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Target Variable:{' '}
                        <strong className="font-mono text-[#0B1F3A]">{obj.targetVariable}</strong>
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#0B1F3A] mt-1.5">
                      0{idx + 1}. {obj.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectAlgorithms(obj.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#143056] transition-colors whitespace-nowrap shrink-0 self-start"
                  >
                    Inspect Ranked Algorithms ({obj.algorithms.length})
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{obj.relevanceExplanation}</p>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                  <div className="lg:col-span-2">
                    <p className="font-semibold text-[#0B1F3A]">Recommended Input Variables</p>
                    <p className="font-mono text-slate-600 mt-1 leading-relaxed">
                      {obj.inputVariables.join(', ')}
                    </p>
                  </div>
                  <div className="lg:border-l lg:border-slate-200 lg:pl-4">
                    <p className="font-semibold text-[#0B1F3A]">Top-Ranked Algorithm</p>
                    <p className="text-[#0D9488] font-semibold mt-1">
                      {bestAlgo ? bestAlgo.algorithmName : 'View ML tab'}
                    </p>
                    <p className="text-slate-600 mt-1">{obj.businessValue}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // ML Recommendations Mode
  const activeObjective =
    objectives.find((o) => o.id === selectedObjectiveId) ?? objectives[0];

  if (!activeObjective) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-600">
        No analytical objectives were returned for this dataset.
      </div>
    );
  }

  const sortedAlgorithms = [...activeObjective.algorithms].sort((a, b) => a.rank - b.rank);
  const bestAlgorithm = sortedAlgorithms.find((a) => a.isBest) ?? sortedAlgorithms[0];
  const alternativeAlgorithms = sortedAlgorithms.filter((a) => a !== bestAlgorithm);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0D9488]">
              Powered by Gemini · Dynamic Algorithm Selection (Unrestricted Candidate Pool)
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
              Machine Learning Recommendations
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Algorithms are selected and ranked dynamically for each objective based on data volume, feature types, skew, and business interpretability. No training accuracy or model metrics are fabricated.
            </p>
          </div>
        </div>

        {/* Objective Selector Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 pt-4 border-t border-slate-100">
          {objectives.map((obj, idx) => {
            const isSelected = obj.id === activeObjective.id;
            return (
              <button
                key={obj.id || idx}
                type="button"
                onClick={() => onSelectObjective(obj.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors text-left border ${
                  isSelected
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#0D9488] hover:text-[#0B1F3A]'
                }`}
              >
                0{idx + 1}. {obj.title}
              </button>
            );
          })}
        </div>

        <div className="mt-4 text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#0D9488]">{activeObjective.learningParadigm}</span>
          <span aria-hidden="true">·</span>
          <span>
            Target: <strong className="font-mono text-[#0B1F3A]">{activeObjective.targetVariable}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Inputs: <span className="font-mono">{activeObjective.inputVariables.join(', ')}</span>
          </span>
        </div>
      </section>

      {/* Best Algorithm Highlighted Spotlight */}
      {bestAlgorithm && (
        <section className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#99F6E4]/80">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0F766E]">
                <Award className="w-4 h-4" />
                Rank #1 · Best Recommended Algorithm for This Objective
              </div>
              <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1.5">
                {bestAlgorithm.algorithmName}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Model Family: <strong className="text-[#0B1F3A]">{bestAlgorithm.family}</strong>
              </p>
            </div>
            <div className="text-xs text-slate-700 bg-white border border-[#99F6E4] rounded-lg px-4 py-2.5 max-w-sm">
              <span className="font-semibold text-[#0B1F3A] block">Suitability Summary</span>
              <span className="mt-0.5 block leading-relaxed">{bestAlgorithm.suitabilitySummary}</span>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#0B1F3A]">Why It Ranks #1</h3>
            <p className="text-sm text-slate-800 mt-1.5 leading-relaxed">
              {bestAlgorithm.justification}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <h3 className="text-xs font-semibold text-[#0F766E] mb-2">Key Advantages</h3>
              <ul className="space-y-2 text-sm text-slate-700">
                {bestAlgorithm.advantages.map((adv, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-amber-800 mb-2">Limitations &amp; Trade-offs</h3>
              <ul className="space-y-2 text-sm text-slate-700">
                {bestAlgorithm.limitations.map((lim, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Minus className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{lim}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-xs text-slate-600 pt-3 border-t border-[#99F6E4]/80">
            <strong className="text-[#0B1F3A]">When to prefer: </strong>
            {bestAlgorithm.whenToPrefer}
          </p>
        </section>
      )}

      {/* Ranked Alternative Algorithms */}
      {alternativeAlgorithms.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Ranked Alternative Algorithms
          </h2>
          <div className="grid grid-cols-1 gap-4">
            {alternativeAlgorithms.map((alg) => (
              <article
                key={`${alg.rank}-${alg.algorithmName}`}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-mono font-semibold text-[#0D9488]">
                      Rank #{alg.rank}
                    </span>
                    <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500">{alg.family}</span>
                    <h3 className="font-display text-lg font-bold text-[#0B1F3A] mt-1">
                      {alg.algorithmName}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 max-w-md">{alg.suitabilitySummary}</p>
                </div>

                <p className="text-sm text-slate-700 leading-relaxed">{alg.justification}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div>
                    <h4 className="text-xs font-semibold text-[#0B1F3A] mb-2">Advantages</h4>
                    <ul className="space-y-1.5 text-slate-700">
                      {alg.advantages.map((adv, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
                          <span>{adv}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#0B1F3A] mb-2">Limitations</h4>
                    <ul className="space-y-1.5 text-slate-700">
                      {alg.limitations.map((lim, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Minus className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          <span>{lim}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <strong className="text-[#0B1F3A]">When to prefer: </strong>
                  {alg.whenToPrefer}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
