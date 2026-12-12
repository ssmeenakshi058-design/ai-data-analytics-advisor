import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DatasetProfile, GeminiAdvisorReport } from '../types/analytics';
import { GeminiStatusBanner } from './GeminiStatusBanner';

interface OverviewChartsViewProps {
  profile: DatasetProfile;
  advisor: GeminiAdvisorReport | null;
  isAnalyzing: boolean;
  aiError: string | null;
  onRetryAnalysis: () => void;
}

const TYPE_COLORS: Record<string, string> = {
  numerical: '#0B1F3A',
  categorical: '#0D9488',
  date: '#1D4ED8',
  text: '#475569',
  boolean: '#0F766E',
  mixed: '#D97706',
};

export function OverviewChartsView({
  profile,
  advisor,
  isAnalyzing,
  aiError,
  onRetryAnalysis,
}: OverviewChartsViewProps) {
  const defaultColumn =
    profile.columns.find((c) => c.dataType === 'numerical' && !c.isLikelyId)?.name ??
    profile.columns[0]?.name ??
    '';
  const [selectedColumnName, setSelectedColumnName] = useState<string>(defaultColumn);

  const selectedColumn = useMemo(
    () => profile.columns.find((c) => c.name === selectedColumnName) ?? profile.columns[0],
    [profile.columns, selectedColumnName]
  );

  const typeChartData = useMemo(
    () =>
      Object.entries(profile.typeSummary)
        .filter(([, count]) => count > 0)
        .map(([type, count]) => ({
          type: type.charAt(0).toUpperCase() + type.slice(1),
          rawType: type,
          count,
        })),
    [profile.typeSummary]
  );

  const missingChartData = useMemo(
    () =>
      profile.columns
        .filter((c) => c.missingCount > 0)
        .sort((a, b) => b.missingPercentage - a.missingPercentage)
        .slice(0, 10)
        .map((c) => ({
          column: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
          fullName: c.name,
          missingPct: c.missingPercentage,
          missingCount: c.missingCount,
        })),
    [profile.columns]
  );

  const correlationChartData = useMemo(
    () =>
      profile.topCorrelations.slice(0, 8).map((pair) => ({
        pair: `${pair.colA} × ${pair.colB}`,
        shortPair:
          `${pair.colA.slice(0, 12)} × ${pair.colB.slice(0, 12)}`,
        correlation: pair.correlation,
      })),
    [profile.topCorrelations]
  );

  const totalOutliers = useMemo(
    () => profile.columns.reduce((acc, c) => acc + (c.numericStats?.outlierCount ?? 0), 0),
    [profile.columns]
  );

  return (
    <div className="space-y-8">
      {/* 4-column KPI strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Records</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-2">
            {profile.rowCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {profile.totalCells.toLocaleString()} total cells profiled
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Columns</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-2">
            {profile.columnCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {profile.typeSummary.numerical} numeric · {profile.typeSummary.categorical} categorical ·{' '}
            {profile.typeSummary.date + profile.typeSummary.text + profile.typeSummary.boolean + profile.typeSummary.mixed} other
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Data Completeness</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0D9488] mt-2">
            {profile.completenessPercentage.toFixed(2)}%
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {profile.totalMissingCells.toLocaleString()} missing cells ({profile.overallMissingPercentage}%)
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Duplicates &amp; Outliers</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0B1F3A] mt-2">
            {profile.duplicateRowCount.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {profile.duplicateRowPercentage}% duplicates · {totalOutliers.toLocaleString()} IQR outliers
          </p>
        </div>
      </section>

      {/* Gemini Executive Snapshot */}
      {advisor ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-medium text-[#0D9488]">
                Powered by Gemini · Dynamic Dataset Briefing
              </p>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] mt-0.5">
                {advisor.datasetDomainSummary}
              </h2>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              {advisor.analyticalObjectives.length} Objectives · {advisor.statisticalRecommendations.length} Statistical Methods
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
            <div className="lg:col-span-2">
              <h3 className="text-xs font-semibold text-slate-500">Executive Overview</h3>
              <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                {advisor.executiveOverview}
              </p>
            </div>
            <div className="lg:border-l lg:border-slate-200 lg:pl-6">
              <h3 className="text-xs font-semibold text-slate-500">Analytical Readiness</h3>
              <p className="text-sm text-slate-700 leading-relaxed mt-1.5">
                {advisor.readinessAssessment}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <GeminiStatusBanner
          isAnalyzing={isAnalyzing}
          error={aiError}
          onRetry={onRetryAnalysis}
          sectionTitle="Executive Dataset Briefing"
        />
      )}

      {/* Interactive Column Explorer */}
      {selectedColumn && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Interactive Column Distribution Explorer
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {selectedColumn.dataType.charAt(0).toUpperCase() + selectedColumn.dataType.slice(1)} ·{' '}
                {selectedColumn.nonNullCount.toLocaleString()} non-null ·{' '}
                {selectedColumn.missingPercentage}% missing ·{' '}
                {selectedColumn.uniqueCount.toLocaleString()} unique values
              </p>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-600">
              <span className="whitespace-nowrap text-xs font-medium">Inspect Column:</span>
              <select
                value={selectedColumn.name}
                onChange={(e) => setSelectedColumnName(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-sm font-medium text-[#0B1F3A] bg-white focus:outline-none focus:border-[#0D9488] min-w-[200px]"
              >
                {profile.columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.dataType})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5 items-start">
            <div className="lg:col-span-2 h-72">
              {selectedColumn.distribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={selectedColumn.distribution}
                    margin={{ top: 8, right: 16, left: 0, bottom: 32 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      angle={-22}
                      textAnchor="end"
                      interval={0}
                      height={54}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [
                        `${Number(val).toLocaleString()} records`,
                        'Count',
                      ]}
                    />
                    <Bar dataKey="count" fill="#0D9488" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-sm text-slate-500 border border-slate-100 rounded-lg">
                  No non-null distribution values available for this column.
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-[#F8FAFC] space-y-3">
              <h3 className="text-xs font-semibold text-[#0B1F3A]">
                Key Metrics — {selectedColumn.name}
              </h3>

              {selectedColumn.numericStats && (
                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Mean</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.mean.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Median</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.median.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Std. Deviation</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.stdDev.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Skewness</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.skewness}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min / Max</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.min.toLocaleString()} / {selectedColumn.numericStats.max.toLocaleString()}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">IQR Outliers</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.numericStats.outlierCount.toLocaleString()}
                    </dd>
                  </div>
                </dl>
              )}

              {selectedColumn.dateStats && (
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500">Earliest Date</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.dateStats.earliest}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Latest Date</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.dateStats.latest}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Time Span</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.dateStats.spanDays.toLocaleString()} days
                    </dd>
                  </div>
                </dl>
              )}

              {selectedColumn.textStats && (
                <dl className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <dt className="text-slate-500">Avg Chars</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.textStats.avgLength}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Avg Words</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.textStats.avgWordCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Min Length</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.textStats.minLength}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Max Length</dt>
                    <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                      {selectedColumn.textStats.maxLength}
                    </dd>
                  </div>
                </dl>
              )}

              {selectedColumn.topCategories && selectedColumn.topCategories.length > 0 && (
                <div className="space-y-2 text-xs">
                  <p className="text-slate-500">Most Frequent Categories</p>
                  {selectedColumn.topCategories.slice(0, 5).map((cat) => (
                    <div key={cat.value} className="flex items-center justify-between gap-2">
                      <span className="truncate text-[#0B1F3A] font-medium">{cat.value}</span>
                      <span className="font-mono tabular-nums text-slate-600 shrink-0">
                        {cat.count.toLocaleString()} ({cat.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selectedColumn.mixedTypeBreakdown && (
                <div className="pt-2 border-t border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-amber-700">Mixed Token Breakdown</p>
                  <p className="text-slate-600 font-mono tabular-nums">
                    Numeric: {selectedColumn.mixedTypeBreakdown.numericCount} · Date:{' '}
                    {selectedColumn.mixedTypeBreakdown.dateCount} · Text:{' '}
                    {selectedColumn.mixedTypeBreakdown.textCount}
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Secondary Charts Grid: Types & Missingness */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Column Data Type Composition
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Automatic schema inference across all {profile.columnCount} columns
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={typeChartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  dataKey="type"
                  type="category"
                  width={88}
                  tick={{ fontSize: 12, fill: '#0B1F3A' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [`${val} columns`, 'Count']}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={26}>
                  {typeChartData.map((entry) => (
                    <Cell key={entry.rawType} fill={TYPE_COLORS[entry.rawType] ?? '#0B1F3A'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Missing Value Percentage by Column
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Top columns with incomplete values computed across {profile.rowCount.toLocaleString()} rows
          </p>
          <div className="h-64 mt-4">
            {missingChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={missingChartData}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 'auto']}
                    unit="%"
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <YAxis
                    dataKey="column"
                    type="category"
                    width={120}
                    tick={{ fontSize: 11, fill: '#0B1F3A' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #CBD5E1',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val: unknown) => [`${val}%`, 'Missing']}
                  />
                  <Bar dataKey="missingPct" fill="#0B1F3A" radius={[0, 4, 4, 0]} maxBarSize={24} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center border border-slate-100 rounded-lg p-6 bg-[#F8FAFC]">
                <p className="font-display text-base font-semibold text-[#0D9488]">
                  100% Complete Dataset
                </p>
                <p className="text-xs text-slate-600 mt-1 max-w-xs">
                  Zero missing values were detected across all {profile.totalCells.toLocaleString()} cells.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Strongest Numerical Correlations */}
      {correlationChartData.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Strongest Numerical Feature Correlations (Pearson r)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Computed across all non-null numerical pairs in the dataset (excluding identifier fields)
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono">Range: −1.00 to +1.00</span>
          </div>
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={correlationChartData}
                layout="vertical"
                margin={{ top: 8, right: 28, left: 32, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" domain={[-1, 1]} tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  dataKey="pair"
                  type="category"
                  width={210}
                  tick={{ fontSize: 11, fill: '#0B1F3A' }}
                />
                <ReferenceLine x={0} stroke="#94A3B8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(val: unknown) => [Number(val).toFixed(3), 'Pearson r']}
                />
                <Bar dataKey="correlation" radius={[4, 4, 4, 4]} maxBarSize={22}>
                  {correlationChartData.map((entry) => (
                    <Cell
                      key={entry.pair}
                      fill={entry.correlation >= 0 ? '#0D9488' : '#0B1F3A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}
