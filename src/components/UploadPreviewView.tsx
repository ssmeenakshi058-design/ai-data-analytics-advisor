import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Search,
  Upload,
} from 'lucide-react';
import type { DatasetProfile, ParsedDataset } from '../types/analytics';

interface UploadPreviewViewProps {
  parsedDataset: ParsedDataset | null;
  profile: DatasetProfile | null;
  uploadError: string | null;
  isParsing: boolean;
  isAnalyzing: boolean;
  onFileSelected: (file: File) => void;
  onChangeSheet: (sheetName: string) => void;
  onNavigateOverview: () => void;
}

const ROWS_PER_PAGE = 25;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadPreviewView({
  parsedDataset,
  profile,
  uploadError,
  isParsing,
  isAnalyzing,
  onFileSelected,
  onChangeSheet,
  onNavigateOverview,
}: UploadPreviewViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setPage(1);
      setSearchQuery('');
      onFileSelected(file);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPage(1);
      setSearchQuery('');
      onFileSelected(file);
      e.target.value = '';
    }
  };

  const filteredRows = useMemo(() => {
    if (!parsedDataset) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parsedDataset.rows;
    return parsedDataset.rows.filter((row) =>
      parsedDataset.headers.some((h) => String(row[h] ?? '').toLowerCase().includes(q))
    );
  }, [parsedDataset, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ROWS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * ROWS_PER_PAGE;
    return filteredRows.slice(start, start + ROWS_PER_PAGE);
  }, [filteredRows, safePage]);

  const columnTypeMap = useMemo(() => {
    const map = new Map<string, string>();
    if (profile) {
      for (const col of profile.columns) {
        map.set(col.name, col.dataType);
      }
    }
    return map;
  }, [profile]);

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium text-[#0D9488]">
            CSV, XLS &amp; XLSX Dataset Ingestion · Full-Dataset Profiling · Live Gemini Advisory
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] mt-2 tracking-tight">
            Upload your dataset for full statistical profiling and live AI analytics guidance
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
            Every row and column is profiled in your browser for exact descriptive statistics, missingness, duplicates, outliers, and correlations. Your computed profile and a bounded representative sample are then sent securely to the server-side Gemini API for tailored recommendations.
          </p>
        </div>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`mt-6 border-2 border-dashed rounded-xl p-8 sm:p-10 text-center transition-colors ${
            isDragging
              ? 'border-[#0D9488] bg-[#F0FDFA]'
              : 'border-slate-300 bg-[#F8FAFC] hover:border-[#0B1F3A]/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            onChange={handleInputChange}
            className="hidden"
            aria-label="Upload CSV or Excel dataset"
          />
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <h2 className="font-display text-lg font-semibold text-[#0B1F3A] mt-4">
            {isParsing ? 'Reading and profiling full dataset…' : 'Drop your CSV or Excel file here'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Supports <span className="font-mono text-[#0B1F3A]">.csv</span>,{' '}
            <span className="font-mono text-[#0B1F3A]">.xls</span>, and{' '}
            <span className="font-mono text-[#0B1F3A]">.xlsx</span> files up to 50 MB · Automatically parses all rows, columns, and Excel sheets
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={isParsing}
              onClick={() => fileInputRef.current?.click()}
              className="px-5 py-2.5 rounded-lg bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {isParsing ? 'Processing File…' : 'Select Dataset File'}
            </button>
          </div>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 p-4 rounded-lg border border-red-200 bg-red-50/60 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Dataset Upload Error</p>
              <p className="mt-0.5">{uploadError}</p>
            </div>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-slate-200">
          <h2 className="font-display text-sm font-semibold text-[#0B1F3A] mb-4">
            End-to-End Advisory Workflow
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <p className="text-xs font-mono font-semibold text-[#0D9488]">01. Full-Dataset Profiling</p>
              <p className="font-display font-semibold text-[#0B1F3A] mt-1">
                Exact Statistics &amp; Quality Audit
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Automatically detects numerical, categorical, date, text, boolean, and mixed types, computes quartiles, IQR outliers, Pearson correlations, duplicates, and missingness over 100% of rows.
              </p>
            </div>
            <div className="md:border-l md:border-slate-200 md:pl-6">
              <p className="text-xs font-mono font-semibold text-[#0D9488]">02. Live Gemini Analysis</p>
              <p className="font-display font-semibold text-[#0B1F3A] mt-1">
                Dynamic ML, Statistical &amp; Prep Plans
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Secure server-side serverless API routes send only the sanitized statistical profile and a 12-row representative sample to Gemini for custom objectives, ranked algorithms, and preprocessing guidance.
              </p>
            </div>
            <div className="md:border-l md:border-slate-200 md:pl-6">
              <p className="text-xs font-mono font-semibold text-[#0D9488]">03. Executive Deliverables</p>
              <p className="font-display font-semibold text-[#0B1F3A] mt-1">
                Interactive Charts &amp; Report Export
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Inspect column distributions interactively, compare ranked algorithms with highlighted best choices, review plain-English business recommendations, and download a standalone executive HTML report.
              </p>
            </div>
          </div>
        </div>
      </section>

      {parsedDataset && profile && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <FileSpreadsheet className="w-4 h-4 text-[#0D9488] shrink-0" />
                <span>{profile.fileFormat}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatFileSize(profile.fileSizeBytes)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {profile.rowCount.toLocaleString()} rows × {profile.columnCount.toLocaleString()} columns
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-[#0B1F3A] mt-1 truncate">
                Dataset Preview — {profile.fileName}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {profile.availableSheets && profile.availableSheets.length > 1 && (
                <label className="flex items-center gap-2 text-xs text-slate-600">
                  <span>Worksheet:</span>
                  <select
                    value={profile.sheetName}
                    onChange={(e) => {
                      setPage(1);
                      setSearchQuery('');
                      onChangeSheet(e.target.value);
                    }}
                    className="border border-slate-300 rounded-lg px-2.5 py-2 text-xs font-medium text-[#0B1F3A] bg-white focus:outline-none focus:border-[#0D9488]"
                  >
                    {profile.availableSheets.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Filter preview rows…"
                  className="pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:border-[#0D9488] w-56"
                />
              </div>

              <button
                type="button"
                onClick={onNavigateOverview}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#143056] transition-colors whitespace-nowrap"
              >
                {isAnalyzing ? 'View Profiling & Charts' : 'Explore Full Dashboard'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-slate-200">
                  <th className="px-4 py-3 text-xs font-semibold text-slate-500 font-mono w-14 border-r border-slate-200/70">
                    #
                  </th>
                  {parsedDataset.headers.map((header) => {
                    const colType = columnTypeMap.get(header) ?? 'categorical';
                    const isNum = colType === 'numerical';
                    return (
                      <th
                        key={header}
                        className={`px-4 py-3 text-xs font-semibold text-[#0B1F3A] whitespace-nowrap border-r border-slate-200/60 last:border-r-0 ${
                          isNum ? 'text-right' : 'text-left'
                        }`}
                      >
                        <div>{header}</div>
                        <div className="text-[11px] font-normal text-slate-500 capitalize mt-0.5">
                          {colType}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {pagedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={parsedDataset.headers.length + 1}
                      className="px-6 py-10 text-center text-sm text-slate-500"
                    >
                      No rows match &ldquo;{searchQuery}&rdquo;. Clear the search filter to view all records.
                    </td>
                  </tr>
                ) : (
                  pagedRows.map((row, idx) => {
                    const absoluteRowIndex = (safePage - 1) * ROWS_PER_PAGE + idx + 1;
                    return (
                      <tr
                        key={absoluteRowIndex}
                        className="hover:bg-[#F0FDFA]/50 transition-colors"
                      >
                        <td className="px-4 py-2.5 text-xs font-mono tabular-nums text-slate-400 border-r border-slate-100">
                          {absoluteRowIndex}
                        </td>
                        {parsedDataset.headers.map((header) => {
                          const colType = columnTypeMap.get(header) ?? 'categorical';
                          const isNum = colType === 'numerical';
                          const rawVal = row[header];
                          const isEmpty =
                            rawVal === null || rawVal === undefined || String(rawVal).trim() === '';
                          const display = isEmpty ? 'Missing' : String(rawVal);

                          return (
                            <td
                              key={header}
                              title={display}
                              className={`px-4 py-2.5 max-w-[240px] truncate border-r border-slate-100/80 last:border-r-0 ${
                                isEmpty
                                  ? 'text-slate-400 italic text-xs'
                                  : isNum
                                    ? 'text-right font-mono tabular-nums text-[#0B1F3A]'
                                    : 'text-slate-700'
                              }`}
                            >
                              {display}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <span className="font-mono tabular-nums">
              Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * ROWS_PER_PAGE + 1}–
              {Math.min(safePage * ROWS_PER_PAGE, filteredRows.length)} of{' '}
              {filteredRows.length.toLocaleString()} matching rows ({profile.rowCount.toLocaleString()} total loaded)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <span className="font-mono tabular-nums px-2">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 bg-white text-[#0B1F3A] hover:bg-slate-50 disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
