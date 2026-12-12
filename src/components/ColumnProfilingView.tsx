import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search } from 'lucide-react';
import type { ColumnDataType, ColumnProfile, DatasetProfile } from '../types/analytics';

interface ColumnProfilingViewProps {
  profile: DatasetProfile;
}

const TYPE_FILTERS: Array<{ value: 'all' | ColumnDataType; label: string }> = [
  { value: 'all', label: 'All Types' },
  { value: 'numerical', label: 'Numerical' },
  { value: 'categorical', label: 'Categorical' },
  { value: 'date', label: 'Date' },
  { value: 'text', label: 'Text' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'mixed', label: 'Mixed' },
];

type SortOption = 'index' | 'missingDesc' | 'uniqueDesc';

function summarizeColumnStats(col: ColumnProfile): string {
  if (col.numericStats) {
    return `Mean ${col.numericStats.mean.toLocaleString()} · Median ${col.numericStats.median.toLocaleString()} · SD ${col.numericStats.stdDev.toLocaleString()}`;
  }
  if (col.dateStats) {
    return `${col.dateStats.earliest} to ${col.dateStats.latest} (${col.dateStats.spanDays.toLocaleString()} d)`;
  }
  if (col.textStats) {
    return `Avg ${col.textStats.avgLength} chars · ${col.textStats.avgWordCount} words`;
  }
  if (col.topCategories && col.topCategories.length > 0) {
    const top = col.topCategories[0];
    return `Top: ${top.value} (${top.percentage}%)`;
  }
  return 'No non-null values';
}

export function ColumnProfilingView({ profile }: ColumnProfilingViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | ColumnDataType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('index');
  const [expandedCol, setExpandedCol] = useState<string | null>(profile.columns[0]?.name ?? null);

  const filteredColumns = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = profile.columns.filter((c) => {
      if (typeFilter !== 'all' && c.dataType !== typeFilter) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'missingDesc') {
      return [...list].sort((a, b) => b.missingPercentage - a.missingPercentage);
    }
    if (sortBy === 'uniqueDesc') {
      return [...list].sort((a, b) => b.uniqueCount - a.uniqueCount);
    }
    return list;
  }, [profile.columns, search, typeFilter, sortBy]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#0D9488]">
              Full-Dataset Schema &amp; Descriptive Statistics
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0B1F3A] mt-1">
              Column Profiling Table
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select any column row to inspect complete descriptive statistics, quartiles, outlier bounds, category frequencies, or mixed-type tokens.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search column name…"
                className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488] w-52"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort columns"
              className="border border-slate-300 rounded-lg px-3 py-2 text-sm text-[#0B1F3A] bg-white focus:outline-none focus:border-[#0D9488]"
            >
              <option value="index">Sort: Original Order</option>
              <option value="missingDesc">Sort: Highest Missing %</option>
              <option value="uniqueDesc">Sort: Most Unique Values</option>
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg w-fit">
          {TYPE_FILTERS.map((f) => {
            const count =
              f.value === 'all' ? profile.columnCount : profile.typeSummary[f.value];
            if (f.value !== 'all' && count === 0) return null;
            const active = typeFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() => setTypeFilter(f.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3.5 w-10" aria-label="Expand details" />
                <th className="px-4 py-3.5">Column Name</th>
                <th className="px-4 py-3.5">Detected Type</th>
                <th className="px-4 py-3.5 text-right">Missing</th>
                <th className="px-4 py-3.5 text-right">Unique</th>
                <th className="px-4 py-3.5 text-right">Outliers</th>
                <th className="px-4 py-3.5">Descriptive Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-sm">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-500">
                    No columns match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => {
                  const isExpanded = expandedCol === col.name;
                  const flags: string[] = [];
                  if (col.isLikelyId) flags.push('Likely Identifier');
                  if (col.isConstant) flags.push('Zero Variance');
                  if (col.hasWhitespaceOrCaseInconsistency) flags.push('Formatting Variance');

                  return (
                    <Fragment key={col.name}>
                      <tr
                        onClick={() => setExpandedCol(isExpanded ? null : col.name)}
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? 'bg-[#F0FDFA]/60' : 'hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <td className="px-4 py-3 text-slate-500">
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[#0D9488]" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0B1F3A]">{col.name}</div>
                          {flags.length > 0 && (
                            <div className="text-xs text-amber-700 mt-0.5">
                              {flags.join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 capitalize text-slate-700 font-medium">
                          {col.dataType}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          <span
                            className={
                              col.missingPercentage >= 20
                                ? 'text-red-700 font-semibold'
                                : col.missingPercentage > 0
                                  ? 'text-amber-700 font-medium'
                                  : 'text-slate-600'
                            }
                          >
                            {col.missingCount.toLocaleString()} ({col.missingPercentage}%)
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0B1F3A]">
                          {col.uniqueCount.toLocaleString()}{' '}
                          <span className="text-slate-500 text-xs">({col.uniquePercentage}%)</span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {col.numericStats
                            ? col.numericStats.outlierCount.toLocaleString()
                            : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">
                          {summarizeColumnStats(col)}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={7} className="px-6 py-5 border-t border-slate-200/70">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                              <div className="lg:col-span-2 space-y-4">
                                {col.numericStats && (
                                  <div>
                                    <h3 className="text-xs font-semibold text-[#0B1F3A] mb-3">
                                      Numerical Distribution &amp; Outlier Statistics
                                    </h3>
                                    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                                      <div>
                                        <dt className="text-slate-500">Min</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.min.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">25% (Q1)</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.q1.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Median (Q2)</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.median.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">75% (Q3)</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.q3.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Max</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.max.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Mean</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.mean.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Std. Dev / IQR</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.stdDev.toLocaleString()} / {col.numericStats.iqr.toLocaleString()}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Skewness</dt>
                                        <dd className="font-mono tabular-nums font-semibold text-[#0B1F3A] mt-0.5">
                                          {col.numericStats.skewness}
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">IQR Outlier Bounds</dt>
                                        <dd className="font-mono tabular-nums text-slate-700 mt-0.5">
                                          [{col.numericStats.outlierLowerBound.toLocaleString()}, {col.numericStats.outlierUpperBound.toLocaleString()}]
                                        </dd>
                                      </div>
                                      <div>
                                        <dt className="text-slate-500">Zeros / Negatives</dt>
                                        <dd className="font-mono tabular-nums text-slate-700 mt-0.5">
                                          {col.numericStats.zeroCount.toLocaleString()} / {col.numericStats.negativeCount.toLocaleString()}
                                        </dd>
                                      </div>
                                    </dl>
                                  </div>
                                )}

                                {col.dateStats && (
                                  <div>
                                    <h3 className="text-xs font-semibold text-[#0B1F3A] mb-2">
                                      Temporal Range
                                    </h3>
                                    <p className="text-xs text-slate-700 font-mono tabular-nums">
                                      Earliest: {col.dateStats.earliest} · Latest: {col.dateStats.latest} · Span:{' '}
                                      {col.dateStats.spanDays.toLocaleString()} days
                                    </p>
                                  </div>
                                )}

                                {col.textStats && (
                                  <div>
                                    <h3 className="text-xs font-semibold text-[#0B1F3A] mb-2">
                                      Text Length &amp; Token Metrics
                                    </h3>
                                    <p className="text-xs text-slate-700 font-mono tabular-nums">
                                      Min {col.textStats.minLength} chars · Avg {col.textStats.avgLength} chars · Max{' '}
                                      {col.textStats.maxLength} chars · Avg {col.textStats.avgWordCount} words
                                    </p>
                                  </div>
                                )}

                                {col.topCategories && col.topCategories.length > 0 && (
                                  <div>
                                    <h3 className="text-xs font-semibold text-[#0B1F3A] mb-2.5">
                                      Top Category Frequencies
                                    </h3>
                                    <div className="space-y-2">
                                      {col.topCategories.slice(0, 6).map((cat) => (
                                        <div key={cat.value} className="space-y-1">
                                          <div className="flex items-center justify-between text-xs">
                                            <span className="text-[#0B1F3A] font-medium truncate max-w-md">
                                              {cat.value}
                                            </span>
                                            <span className="font-mono tabular-nums text-slate-600">
                                              {cat.count.toLocaleString()} ({cat.percentage}%)
                                            </span>
                                          </div>
                                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                            <div
                                              className="h-full bg-[#0D9488]"
                                              style={{ width: `${Math.min(100, cat.percentage)}%` }}
                                            />
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {col.mixedTypeBreakdown && (
                                  <div className="pt-2 border-t border-slate-200">
                                    <h3 className="text-xs font-semibold text-amber-800 mb-1">
                                      Mixed-Type Composition
                                    </h3>
                                    <p className="text-xs text-slate-700 font-mono tabular-nums">
                                      Numeric tokens: {col.mixedTypeBreakdown.numericCount} · Date tokens:{' '}
                                      {col.mixedTypeBreakdown.dateCount} · Boolean tokens:{' '}
                                      {col.mixedTypeBreakdown.booleanCount} · Text tokens:{' '}
                                      {col.mixedTypeBreakdown.textCount}
                                    </p>
                                  </div>
                                )}
                              </div>

                              <div className="lg:border-l lg:border-slate-200 lg:pl-6">
                                <h3 className="text-xs font-semibold text-[#0B1F3A] mb-2">
                                  Observed Sample Values
                                </h3>
                                {col.sampleValues.length > 0 ? (
                                  <ul className="space-y-1.5 text-xs text-slate-700 font-mono">
                                    {col.sampleValues.map((val, i) => (
                                      <li key={`${col.name}-sample-${i}`} className="truncate">
                                        {val}
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-xs text-slate-500">All values in this column are missing.</p>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
