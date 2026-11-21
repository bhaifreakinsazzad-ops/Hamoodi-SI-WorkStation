import {
  Brain,
  ChevronDown,
  FileEdit,
  GitBranch,
  Home,
  Menu,
  MessageSquare,
  Mic,
  Scale,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BRAND_ASSETS, formatBdt } from '../domain/catalog';
import { computeEffectiveEntitlements } from '../domain/entitlements';
import { useWorkspaceStore } from '../store/useWorkspaceStore';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  children: ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Command Hub', meta: 'W01 · Home', icon: Home, end: true },
  { to: '/conversation', label: 'SI Conversation', meta: 'SI-AGENT-01', icon: MessageSquare, end: false },
  { to: '/voice', label: 'SI Voice', meta: 'SI-AGENT-02', icon: Mic, end: false },
  { to: '/content', label: 'SI Content', meta: 'SI-AGENT-03', icon: FileEdit, end: false },
  { to: '/automations', label: 'Automations', meta: 'কামের Flow · A01–A08', icon: GitBranch, end: false },
  { to: '/brain', label: 'Second Brain & Files', meta: 'Synthetic ঘিলু · W04–W08', icon: Brain, end: false },
  { to: '/catalog', label: 'Plans, Ledger & Scope', meta: 'BDT v3.0 · W11–W12', icon: Scale, end: false },
] as const;

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Command Hub',
  '/conversation': 'SI Conversation Agent (SI-AGENT-01)',
  '/voice': 'SI Voice Agent (SI-AGENT-02)',
  '/content': 'SI Content Agent (SI-AGENT-03)',
  '/automations': 'SI Automation Studio (কামের Flow)',
  '/brain': 'Synthetic ঘিলু · Second Brain & Files',
  '/catalog': 'Official Catalog v3.0, BDT Pricing & Ledger',
};

export function AppShell({ children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const projects = useWorkspaceStore((s) => s.projects);
  const settings = useWorkspaceStore((s) => s.settings);
  const setActiveProject = useWorkspaceStore((s) => s.setActiveProject);

  const activeProject = projects.find((p) => p.id === settings.activeProjectId) ?? projects[0];
  const entitlements = computeEffectiveEntitlements(settings.activePlanId, settings.activeAddOns);
  const currentBreadcrumb = ROUTE_LABELS[location.pathname] ?? 'Workspace';

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-[#060f1d] text-slate-200">
      {/* Brand Header utilizing official wordmark + portrait icon */}
      <div className="flex items-center justify-between border-b border-slate-800/90 px-4 py-3.5">
        <button
          type="button"
          onClick={() => {
            navigate('/');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md"
          aria-label="Go to HAMOODI SI Command Hub"
        >
          <img
            src={BRAND_ASSETS.portraitAppIcon}
            alt="HAMOODI SI Portrait Emblem"
            className="h-9 w-9 rounded-md border border-amber-400/40 object-cover shrink-0"
          />
          <img
            src={BRAND_ASSETS.wordmarkDark}
            alt="Hamoodi Synthetic Intelligence"
            className="h-7 w-auto max-w-[148px] object-contain"
          />
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Active Project Selector (W02) */}
      <div className="border-b border-slate-800/80 px-4 py-3">
        <label
          htmlFor="sidebar-project-select"
          className="block text-[11px] font-medium uppercase tracking-wider text-slate-400"
        >
          Active Workspace Project (W02)
        </label>
        <div className="relative mt-1.5">
          <select
            id="sidebar-project-select"
            value={settings.activeProjectId}
            onChange={(e) => void setActiveProject(e.target.value)}
            className="w-full appearance-none rounded-md border border-slate-700/80 bg-[#0b1729] py-1.5 pl-2.5 pr-8 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        </div>
        {activeProject && (
          <p className="mt-1.5 truncate text-[11px] text-amber-300/90">
            {activeProject.banglaTag}
          </p>
        )}
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Workspace navigation" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-amber-400/12 text-amber-200 border border-amber-400/30'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/60 hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-amber-300/90" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium leading-tight">{item.label}</div>
                <div className="truncate text-[11px] text-slate-400">{item.meta}</div>
              </div>
            </NavLink>
          );
        })}
      </nav>

      {/* Active Plan & Quota Compact Footer */}
      <div className="border-t border-slate-800/90 bg-[#050d18] px-4 py-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-100">{entitlements.planName}</span>
          <span className="font-mono tabular-nums text-amber-300">
            {formatBdt(entitlements.launchMonthlyBdt)}/mo
          </span>
        </div>
        <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
          {entitlements.includedAgents.length}/3 Agents · {entitlements.seats}{' '}
          {entitlements.seats === 1 ? 'Seat' : 'Seats'} · Cap {settings.maxCreditsPerRun} cr/run
        </p>
        <button
          type="button"
          onClick={() => {
            navigate('/catalog');
            setMobileMenuOpen(false);
          }}
          className="mt-2 w-full rounded-md border border-slate-700/80 bg-[#0b1729] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/50 hover:text-amber-200"
        >
          Manage Plan & Ledger
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#040b14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-slate-800/90 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close menu backdrop"
            className="fixed inset-0 bg-slate-950/80"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] border-r border-slate-800">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineIndicator />

        {/* Single-row Top Header (Top Bar Contract: Breadcrumb left, max 2 actions right) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-slate-800/90 bg-[#060f1d]/95 px-4 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-slate-700/80 p-1.5 text-slate-300 hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-xs sm:text-sm">
              <span className="hidden sm:inline text-slate-400 truncate">
                {activeProject?.name ?? 'HAMOODI SI'}
              </span>
              <span className="hidden sm:inline text-slate-600">/</span>
              <span className="truncate font-semibold text-slate-100">
                {currentBreadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => navigate('/conversation')}
              className="rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
            >
              New Thread
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
