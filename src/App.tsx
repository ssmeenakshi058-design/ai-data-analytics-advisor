import { useCallback, useRef, useState } from 'react';
import { AlertCircle, Download, Menu, RotateCcw, Upload, X } from 'lucide-react';
import type {
  DashboardSection,
  DatasetProfile,
  GeminiAdvisorReport,
  ParsedDataset,
} from './types/analytics';
import {
  parseDatasetFile,
  parseExcelWorkbookBuffer,
} from './utils/datasetParser';
import { profileDataset } from './utils/dataProfiler';
import { triggerHtmlReportDownload } from './utils/reportExporter';
import { Sidebar } from './components/Sidebar';
import { UploadPreviewView } from './components/UploadPreviewView';
import { OverviewChartsView } from './components/OverviewChartsView';
import { ColumnProfilingView } from './components/ColumnProfilingView';
import { QualityAndPrepView } from './components/QualityAndPrepView';
import { ObjectivesAndMlView } from './components/ObjectivesAndMlView';
import { StatisticsAndBusinessView } from './components/StatisticsAndBusinessView';

const SECTION_TITLES: Record<DashboardSection, string> = {
  upload: 'Upload & Preview',
  overview: 'Overview & Charts',
  profiling: 'Column Profiling',
  quality: 'Data Quality & Preprocessing',
  objectives: 'Analytical Objectives',
  algorithms: 'ML Algorithm Recommendations',
  statistics: 'Statistical Analysis',
  business: 'Business Insights',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<DashboardSection>('upload');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [parsedDataset, setParsedDataset] = useState<ParsedDataset | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [advisor, setAdvisor] = useState<GeminiAdvisorReport | null>(null);

  const [isParsing, setIsParsing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | null>(null);

  const quickUploadInputRef = useRef<HTMLInputElement | null>(null);
  const activeRequestIdRef = useRef(0);

  const runGeminiAnalysis = useCallback(async (computedProfile: DatasetProfile) => {
    const requestId = activeRequestIdRef.current + 1;
    activeRequestIdRef.current = requestId;

    setIsAnalyzing(true);
    setAiError(null);
    setAdvisor(null);
    setSelectedObjectiveId(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ profile: computedProfile }),
      });

      const data = (await response.json().catch(() => null)) as
        | { report?: GeminiAdvisorReport; error?: string }
        | null;

      if (activeRequestIdRef.current !== requestId) {
        return; // Ignore stale response if user reset or uploaded another dataset
      }

      if (!response.ok || !data?.report) {
        const message =
          data?.error ||
          `Server returned HTTP ${response.status} while contacting the Gemini API.`;
        setAiError(message);
        setIsAnalyzing(false);
        return;
      }

      setAdvisor(data.report);
      setSelectedObjectiveId(data.report.analyticalObjectives[0]?.id ?? null);
      setIsAnalyzing(false);
    } catch (err) {
      if (activeRequestIdRef.current !== requestId) return;
      const msg =
        err instanceof Error
          ? err.message
          : 'Network error while requesting Gemini AI analysis.';
      setAiError(msg);
      setIsAnalyzing(false);
    }
  }, []);

  const ingestParsedDataset = useCallback(
    (parsed: ParsedDataset) => {
      const computedProfile = profileDataset(parsed);
      setParsedDataset(parsed);
      setProfile(computedProfile);
      setUploadError(null);
      setActiveSection('overview');
      void runGeminiAnalysis(computedProfile);
    },
    [runGeminiAnalysis]
  );

  const handleFileSelected = useCallback(
    async (file: File) => {
      setIsParsing(true);
      setUploadError(null);
      try {
        const parsed = await parseDatasetFile(file);
        ingestParsedDataset(parsed);
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? err.message
            : 'Unable to parse the uploaded dataset file.'
        );
      } finally {
        setIsParsing(false);
      }
    },
    [ingestParsedDataset]
  );

  const handleChangeSheet = useCallback(
    (sheetName: string) => {
      if (!parsedDataset?.rawWorkbookBuffer) return;
      setIsParsing(true);
      setUploadError(null);
      try {
        const nextParsed = parseExcelWorkbookBuffer(
          parsedDataset.rawWorkbookBuffer,
          parsedDataset.fileName,
          parsedDataset.fileFormat,
          parsedDataset.fileSizeBytes,
          sheetName
        );
        const computedProfile = profileDataset(nextParsed);
        setParsedDataset(nextParsed);
        setProfile(computedProfile);
        void runGeminiAnalysis(computedProfile);
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'Unable to read the selected worksheet.'
        );
      } finally {
        setIsParsing(false);
      }
    },
    [parsedDataset, runGeminiAnalysis]
  );

  const handleReset = useCallback(() => {
    activeRequestIdRef.current += 1;
    setParsedDataset(null);
    setProfile(null);
    setAdvisor(null);
    setUploadError(null);
    setAiError(null);
    setIsAnalyzing(false);
    setIsParsing(false);
    setSelectedObjectiveId(null);
    setActiveSection('upload');
  }, []);

  const handleRetryAnalysis = useCallback(() => {
    if (profile) {
      void runGeminiAnalysis(profile);
    }
  }, [profile, runGeminiAnalysis]);

  const handleDownloadReport = useCallback(() => {
    if (!profile) return;
    triggerHtmlReportDownload(profile, advisor);
  }, [profile, advisor]);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F2942]">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        hasDataset={Boolean(profile)}
        isAnalyzing={isAnalyzing}
        hasAdvisorReport={Boolean(advisor)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Contextual Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#0B1F3A] hover:bg-slate-100 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-bold text-[#0B1F3A] whitespace-nowrap hidden sm:inline">
                AI-Powered Data Analytics Advisor
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#0D9488] truncate">
                {SECTION_TITLES[activeSection]}
              </span>
              {profile && (
                <>
                  <span className="text-slate-300 hidden md:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-mono text-slate-500 truncate max-w-[200px] hidden md:inline">
                    {profile.fileName}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <input
              ref={quickUploadInputRef}
              type="file"
              accept=".csv,.xls,.xlsx"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleFileSelected(file);
                  e.target.value = '';
                }
              }}
              className="hidden"
              aria-label="Upload new dataset file"
            />

            {profile && (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reset</span>
                </button>

                <button
                  type="button"
                  disabled={isParsing}
                  onClick={() => quickUploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] hover:border-[#0D9488] hover:text-[#0D9488] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{isParsing ? 'Parsing…' : 'Upload New'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Report</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {uploadError && activeSection !== 'upload' && (
            <div
              role="alert"
              className="mb-6 flex items-start justify-between gap-4 p-4 rounded-xl border border-red-200 bg-white text-sm text-red-800"
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#0B1F3A]">Dataset Upload Error</p>
                  <p className="mt-0.5 text-slate-700">{uploadError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                aria-label="Dismiss error"
                className="p-1.5 rounded-md text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeSection === 'upload' && (
            <UploadPreviewView
              parsedDataset={parsedDataset}
              profile={profile}
              uploadError={uploadError}
              isParsing={isParsing}
              isAnalyzing={isAnalyzing}
              onFileSelected={(f) => void handleFileSelected(f)}
              onChangeSheet={handleChangeSheet}
              onNavigateOverview={() => setActiveSection('overview')}
            />
          )}

          {activeSection === 'overview' && profile && (
            <OverviewChartsView
              key={profile.profiledAt}
              profile={profile}
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
            />
          )}

          {activeSection === 'profiling' && profile && (
            <ColumnProfilingView key={profile.profiledAt} profile={profile} />
          )}

          {activeSection === 'quality' && profile && (
            <QualityAndPrepView
              key={profile.profiledAt}
              profile={profile}
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
            />
          )}

          {activeSection === 'objectives' && profile && (
            <ObjectivesAndMlView
              mode="objectives"
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
              selectedObjectiveId={selectedObjectiveId}
              onSelectObjective={setSelectedObjectiveId}
              onInspectAlgorithms={(id) => {
                setSelectedObjectiveId(id);
                setActiveSection('algorithms');
              }}
            />
          )}

          {activeSection === 'algorithms' && profile && (
            <ObjectivesAndMlView
              mode="algorithms"
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
              selectedObjectiveId={selectedObjectiveId}
              onSelectObjective={setSelectedObjectiveId}
              onInspectAlgorithms={(id) => setSelectedObjectiveId(id)}
            />
          )}

          {activeSection === 'statistics' && profile && (
            <StatisticsAndBusinessView
              mode="statistics"
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
            />
          )}

          {activeSection === 'business' && profile && (
            <StatisticsAndBusinessView
              mode="business"
              advisor={advisor}
              isAnalyzing={isAnalyzing}
              aiError={aiError}
              onRetryAnalysis={handleRetryAnalysis}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>AI-Powered Data Analytics Advisor · MBA Entrepreneurship &amp; Innovation Project</span>
          <span>Powered by Google Gemini · Analytical Advisory Only (No Model Execution)</span>
        </footer>
      </div>
    </div>
  );
}
