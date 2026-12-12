import { useMemo, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type {
  DatasetProfile,
  GeminiAdvisorReport,
  PreprocessingRecommendation,
  QualitySeverity,
} from '../types/analytics';
import { GeminiStatusBanner } from './GeminiStatusBanner';

interface QualityAndPrepViewProps {
  profile: DatasetProfile;
  advisor: GeminiAdvisorReport | null;
  isAnalyzing: boolean;
  aiError: string | null;
  onRetryAnalysis: () => void;
}

const PREP_AREAS: Array<'All' | PreprocessingRecommendation['area']> = [
  'All',
  'Missing Value Treatment',
  'Encoding',
  'Normalization & Scaling',
  'Data Cleaning',
  'Feature Engineering',
];

function SeverityLabel({ severity }: { severity: QualitySeverity }) {
  if (severity === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
        <AlertCircle className="w-3.5 h-3.5" />
        Critical
      </span>
    );
  }
  if (severity === 'Warning') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
        <AlertTriangle className="w-3.5 h-3.5" />
        Warning
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A]">
      <Info className="w-3.5 h-3.5 text-[#0D9488]" />
      Advisory
    </span>
  );
}

export function QualityAndPrepView({
  profile,
  advisor,
  isAnalyzing,
  aiError,
  onRetryAnalysis,
}: QualityAndPrepViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'All' | QualitySeverity>('All');
  const [prepAreaFilter, setPrepAreaFilter] = useState<'All' | PreprocessingRecommendation['area']>(
    'All'
  );

  const filteredIssues = useMemo(() => {
    if (severityFilter === 'All') return profile.qualityIssues;
    return profile.qualityIssues.filter((q) => q.severity === severityFilter);
  }, [profile.qualityIssues, severityFilter]);

  const filteredPrep = useMemo(() => {
    if (!advisor) return [];
    if (prepAreaFilter === 'All') return advisor.preprocessingRecommendations;
    return advisor.preprocessingRecommendations.filter((p) => p.area === prepAreaFilter);
  }, [advisor, prepAreaFilter]);

  const criticalCount = profile.qualityIssues.filter((i) => i.severity === 'Critical').length;
  const warningCount = profile.qualityIssues.filter((i) => i.severity === 'Warning').length;
  const advisoryCount = profile.qualityIssues.filter((i) => i.severity === 'Advisory').length;

  return (
    <div className="space-y-8">
      {/* Automated Full-Dataset Data Quality Report */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-[#0D9488]">
              Automated Full-Dataset Audit · {profile.rowCount.toLocaleString()} rows inspected
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
              Data Quality Report
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {criticalCount} Critical · {warningCount} Warning · {advisoryCount} Advisory findings detected across {profile.columnCount} columns
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit">
            {(['All', 'Critical', 'Warning', 'Advisory'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#0D9488] mx-auto" />
            <p className="font-display text-base font-semibold text-[#0B1F3A] mt-3">
              {profile.qualityIssues.length === 0
                ? 'No structural data quality issues detected'
                : `No ${severityFilter.toLowerCase()} issues found`}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              Completeness is {profile.completenessPercentage}% with {profile.duplicateRowCount} duplicate records.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredIssues.map((issue) => (
              <article key={issue.id} className="py-5 first:pt-5 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs text-slate-500">
                    <SeverityLabel severity={issue.severity} />
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">{issue.category}</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-medium text-[#0B1F3A]">
                    {issue.metric}
                  </span>
                </div>
                <h2 className="font-display text-base font-semibold text-[#0B1F3A] mt-2">
                  {issue.title}
                </h2>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">{issue.description}</p>
                <p className="text-xs text-slate-500 mt-2.5">
                  <span className="font-semibold text-slate-700">Affected columns: </span>
                  <span className="font-mono">{issue.affectedColumns.join(', ')}</span>
                </p>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Gemini Data Preprocessing Recommendations */}
      {advisor ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-[#0D9488]">
                Powered by Gemini · Tailored Pipeline Recommendations
              </p>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A] mt-1">
                Data Preprocessing &amp; Cleaning Roadmap
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Actionable recommendations for missing value imputation, categorical encoding, scaling, and data cleaning tailored to your dataset.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit">
            {PREP_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => setPrepAreaFilter(area)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  prepAreaFilter === area
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {area}
              </button>
            ))}
          </div>

          <div className="divide-y divide-slate-200 mt-2">
            {filteredPrep.length === 0 ? (
              <p className="py-8 text-sm text-slate-500 text-center">
                No preprocessing actions listed under {prepAreaFilter}.
              </p>
            ) : (
              filteredPrep.map((item, idx) => (
                <article key={`${item.area}-${idx}`} className="py-5 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <span className="font-semibold text-[#0D9488]">{item.area}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          item.priority === 'High'
                            ? 'font-semibold text-red-700'
                            : item.priority === 'Medium'
                              ? 'font-semibold text-amber-700'
                              : 'font-medium text-slate-600'
                        }
                      >
                        {item.priority} Priority
                      </span>
                    </div>
                    <span className="font-mono text-slate-600">
                      Columns: {item.targetColumns.join(', ')}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#0B1F3A] mt-2">
                    {item.technique}
                  </h3>
                  <p className="text-sm text-slate-700 mt-1.5 leading-relaxed">{item.rationale}</p>
                  <p className="text-xs text-slate-600 mt-2.5 bg-[#F8FAFC] border border-slate-200/80 rounded-lg px-3.5 py-2.5">
                    <span className="font-semibold text-[#0B1F3A]">Implementation guidance: </span>
                    {item.implementationNote}
                  </p>
                </article>
              ))
            )}
          </div>
        </section>
      ) : (
        <GeminiStatusBanner
          isAnalyzing={isAnalyzing}
          error={aiError}
          onRetry={onRetryAnalysis}
          sectionTitle="Data Preprocessing Recommendations"
        />
      )}
    </div>
  );
}
