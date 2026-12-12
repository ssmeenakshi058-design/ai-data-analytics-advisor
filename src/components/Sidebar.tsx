import type { ComponentType } from 'react';
import {
  BarChart3,
  Briefcase,
  Cpu,
  FileSpreadsheet,
  ShieldCheck,
  Sigma,
  Table2,
  Target,
  X,
} from 'lucide-react';
import type { DashboardSection } from '../types/analytics';

interface SidebarProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  hasDataset: boolean;
  isAnalyzing: boolean;
  hasAdvisorReport: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: DashboardSection;
  label: string;
  icon: ComponentType<{ className?: string }>;
  requiresDataset: boolean;
  usesAi: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'upload', label: 'Upload & Preview', icon: FileSpreadsheet, requiresDataset: false, usesAi: false },
  { id: 'overview', label: 'Overview & Charts', icon: BarChart3, requiresDataset: true, usesAi: false },
  { id: 'profiling', label: 'Column Profiling', icon: Table2, requiresDataset: true, usesAi: false },
  { id: 'quality', label: 'Quality & Prep', icon: ShieldCheck, requiresDataset: true, usesAi: true },
  { id: 'objectives', label: 'Analytical Objectives', icon: Target, requiresDataset: true, usesAi: true },
  { id: 'algorithms', label: 'ML Recommendations', icon: Cpu, requiresDataset: true, usesAi: true },
  { id: 'statistics', label: 'Statistical Analysis', icon: Sigma, requiresDataset: true, usesAi: true },
  { id: 'business', label: 'Business Insights', icon: Briefcase, requiresDataset: true, usesAi: true },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  hasDataset,
  isAnalyzing,
  hasAdvisorReport,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B1F3A] text-white">
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            onSelectSection('upload');
            onCloseMobile();
          }}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] rounded"
        >
          <span className="font-display text-base font-bold tracking-tight text-white block whitespace-nowrap">
            Data Analytics Advisor
          </span>
          <span className="text-xs text-slate-300/80 block mt-0.5 whitespace-nowrap">
            MBA Innovation Workbench
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Dashboard sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const isDisabled = item.requiresDataset && !hasDataset;

          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => {
                onSelectSection(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14B8A6] ${
                isActive
                  ? 'bg-[#0D9488] text-white'
                  : isDisabled
                    ? 'text-slate-400/45 cursor-not-allowed'
                    : 'text-slate-200 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-white' : isDisabled ? 'text-slate-500' : 'text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.usesAi && hasDataset && isAnalyzing && (
                <span className="text-[11px] text-teal-200 font-mono shrink-0">…</span>
              )}
              {item.usesAi && hasDataset && !isAnalyzing && hasAdvisorReport && !isActive && (
                <span className="text-[11px] text-teal-300/80 shrink-0">AI</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-6 py-4 border-t border-white/10 bg-[#08172B]">
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            className="w-4 h-4 text-[#2DD4BF] shrink-0"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2C12.8 7.2 16.8 11.2 22 12C16.8 12.8 12.8 16.8 12 22C11.2 16.8 7.2 12.8 2 12C7.2 11.2 11.2 7.2 12 2Z" />
          </svg>
          <div>
            <p className="text-xs font-semibold text-white tracking-wide">
              Powered by Gemini
            </p>
            <p className="text-[11px] text-slate-300/75 mt-0.5">
              Live server-side advisory API
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#0B1F3A] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B1F3A]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
