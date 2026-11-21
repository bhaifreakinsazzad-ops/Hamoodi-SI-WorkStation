import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  FileEdit,
  GitBranch,
  Languages,
  MessageSquare,
  Mic,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CyberMandalaCanvas } from '../components/CyberMandalaCanvas';
import {
  BRAND_ASSETS,
  formatBdt,
  SPECIALIST_AGENTS,
  type AgentCode,
} from '../domain/catalog';
import { computeEffectiveEntitlements } from '../domain/entitlements';
import { analyzeBilingualPivot, computeLedgerSummary } from '../domain/ledger';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

const COMMAND_SKILLS = [
  {
    id: 'skill-catalog',
    label: 'Catalog Scope Check',
    prompt: 'Review our 03 Specialist Agents and confirm what is excluded in v3.0.',
    target: '/conversation' as const,
  },
  {
    id: 'skill-bangla-brief',
    label: 'Bangla Launch Brief',
    prompt: 'ঢাকা থেকে গ্লোবাল মার্কেটের জন্য HAMOODI SI-এর ১-পৃষ্ঠার লঞ্চ ব্রিফ তৈরি করো।',
    target: '/content' as const,
  },
  {
    id: 'skill-voice-memo',
    label: 'Voice Session',
    prompt: 'Record a Bangla/English strategy voice note and convert it to a structured brief.',
    target: '/voice' as const,
  },
  {
    id: 'skill-automation',
    label: 'Draft কামের Flow',
    prompt: 'Turn a meeting transcript into an approved bilingual stakeholder newsletter.',
    target: '/automations' as const,
  },
];

export function HomeHubView() {
  const navigate = useNavigate();
  const projects = useWorkspaceStore((s) => s.projects);
  const settings = useWorkspaceStore((s) => s.settings);
  const ledger = useWorkspaceStore((s) => s.ledger);
  const workflowRuns = useWorkspaceStore((s) => s.workflowRuns);
  const threads = useWorkspaceStore((s) => s.threads);
  const updateRoutingSettings = useWorkspaceStore((s) => s.updateRoutingSettings);
  const toggleMilestoneStatus = useWorkspaceStore((s) => s.toggleMilestoneStatus);
  const setPendingHandoff = useWorkspaceStore((s) => s.setPendingHandoff);

  const [commandInput, setCommandInput] = useState('');
  const [targetRoute, setTargetRoute] = useState<'/conversation' | '/voice' | '/content' | '/automations'>('/conversation');
  const [validationError, setValidationError] = useState('');

  const activeProject = projects.find((p) => p.id === settings.activeProjectId) ?? projects[0];
  const entitlements = computeEffectiveEntitlements(settings.activePlanId, settings.activeAddOns);
  const ledgerSummary = computeLedgerSummary(ledger);

  const livePivotPreview = analyzeBilingualPivot(
    commandInput || 'ঢাকা থেকে গ্লোবাল লঞ্চ প্ল্যান তৈরি করো',
    settings.bilingualPivotEnabled,
    settings.routingNode,
  );

  const handleComposerSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = commandInput.trim();
    if (!cleaned) {
      setValidationError('Enter a command, Bangla/English question, or workflow goal before dispatching.');
      return;
    }
    setValidationError('');
    setPendingHandoff({
      sourceAgent: 'HOME',
      targetRoute,
      text: cleaned,
      autoSubmit: targetRoute === '/conversation',
    });
    navigate(targetRoute);
  };

  const getAgentIcon = (code: AgentCode) => {
    if (code === 'SI-AGENT-01') return MessageSquare;
    if (code === 'SI-AGENT-02') return Mic;
    return FileEdit;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-8">
      {/* Hero Banner with Official Display Picture + Three.js Cyber-Mandala Canvas */}
      <section className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-[#071121]">
        <CyberMandalaCanvas />
        <div className="relative z-10 grid gap-6 p-6 lg:grid-cols-12 lg:items-center lg:p-7 bg-[#060f1d]/82">
          <div className="lg:col-span-6 space-y-3">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
              HAMOODI SI · MADE IN BANGLADESH · BUILT FOR THE WORLD
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
              Governed Synthetic Intelligence Workspace
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Orchestrate three specialist agents—SI Conversation, SI Voice, and SI Content—grounded in{' '}
              <span className="text-amber-200">Synthetic ঘিলু</span> (Second Brain) and{' '}
              <span className="text-emerald-300">কামের Flow</span> (SI Automation Studio) with Human
              Approval Gates and Double-Entry BDT Ledger governance.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-slate-400 font-mono tabular-nums">
              <span>Plan: {entitlements.planName}</span>
              <span>·</span>
              <span>Settled: {ledgerSummary.totalSettled} cr</span>
              <span>·</span>
              <span>Pivot Saved: {ledgerSummary.totalTokensSaved} tok</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-amber-400/25 bg-[#040b14] shadow-lg">
              <img
                src={BRAND_ASSETS.heroDisplayBanner}
                alt="Hamoodi Synthetic Intelligence — The First Synthetic Agentic Intelligence Made in Bangladesh, Built for the World"
                className="w-full object-cover scale-[1.03]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* W01 SI Command Composer */}
      <section aria-labelledby="command-composer-heading" className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="command-composer-heading" className="text-base font-semibold text-slate-100">
              SI Command Composer (W01)
            </h2>
            <p className="text-xs text-slate-400">
              Route a bilingual prompt directly into an entitled specialist agent or workflow draft.
            </p>
          </div>

          {/* Interactive Routing & Bilingual Pivot Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Routing node selector"
              className="inline-flex rounded-md border border-slate-700/80 bg-[#050d18] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => void updateRoutingSettings({ routingNode: 'standard' })}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  settings.routingNode === 'standard'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                Standard Node
              </button>
              <button
                type="button"
                onClick={() => void updateRoutingSettings({ routingNode: 'ultra' })}
                className={`rounded px-2.5 py-1 font-medium transition-colors ${
                  settings.routingNode === 'ultra'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:text-slate-100'
                }`}
              >
                Ultra Reasoning
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                void updateRoutingSettings({
                  bilingualPivotEnabled: !settings.bilingualPivotEnabled,
                })
              }
              aria-pressed={settings.bilingualPivotEnabled}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                settings.bilingualPivotEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-300'
                  : 'border-slate-700 bg-[#050d18] text-slate-400'
              }`}
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bilingual Pivot: {settings.bilingualPivotEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleComposerSubmit} className="mt-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Dispatch target:</span>
            {(
              [
                { route: '/conversation', label: 'SI Conversation' },
                { route: '/content', label: 'SI Content' },
                { route: '/voice', label: 'SI Voice' },
                { route: '/automations', label: 'কামের Flow Draft' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.route}
                type="button"
                onClick={() => setTargetRoute(opt.route)}
                className={`rounded-md border px-2.5 py-1 font-medium transition-colors ${
                  targetRoute === opt.route
                    ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                    : 'border-slate-800 bg-[#050d18] text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label htmlFor="si-command-input" className="sr-only">
            Command prompt in English or Bangla
          </label>
          <textarea
            id="si-command-input"
            rows={3}
            value={commandInput}
            onChange={(e) => {
              setCommandInput(e.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="Ask in English or বাংলা (e.g., 'Summarize our v3.0 BDT launch plans and compare SI Complete vs SI Complete Team' or 'বাংলায় একটি লঞ্চ নোট লেখো')..."
            className="w-full rounded-lg border border-slate-700/90 bg-[#050d18] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />

          {validationError && (
            <p role="alert" className="text-xs text-rose-400">
              {validationError}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-400">
              <span>Est. Hold: {livePivotPreview.estimatedCredits} cr</span>
              <span>·</span>
              <span>Cap: {settings.maxCreditsPerRun} cr/run</span>
              {livePivotPreview.isBanglaHeavy && settings.bilingualPivotEnabled && (
                <>
                  <span>·</span>
                  <span className="text-emerald-300">
                    Bangla Pivot saves ~{livePivotPreview.savingsPercent}% tokens
                  </span>
                </>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dispatch to Workspace</span>
            </button>
          </div>
        </form>

        {/* Quick Skill Starters */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          <span className="text-[11px] font-medium text-slate-400">Quick starters:</span>
          {COMMAND_SKILLS.map((skill) => (
            <button
              key={skill.id}
              type="button"
              onClick={() => {
                setCommandInput(skill.prompt);
                setTargetRoute(skill.target);
                setValidationError('');
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#050d18] px-2.5 py-1 text-xs text-slate-300 transition-colors hover:border-amber-400/50 hover:text-amber-200"
            >
              <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
              <span>{skill.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 03 Sellable Specialist AI Agents */}
      <section aria-labelledby="specialists-heading" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 id="specialists-heading" className="text-base font-semibold text-slate-100">
              03 Specialist AI Agents
            </h2>
            <p className="text-xs text-slate-400">
              Official Catalog v3.0 launch scope · strict capability boundaries · shared কামের Flow automation.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/catalog')}
            className="text-xs font-medium text-amber-300 hover:text-amber-200 whitespace-nowrap"
          >
            View full scope & pricing →
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SPECIALIST_AGENTS.map((agent) => {
            const Icon = getAgentIcon(agent.code);
            const unlocked = entitlements.includedAgents.includes(agent.code);
            return (
              <div
                key={agent.code}
                className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#081324] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="rounded-md border border-amber-400/30 bg-amber-400/10 p-2 text-amber-300">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-mono text-[11px] text-slate-400">{agent.code}</p>
                        <h3 className="text-sm font-semibold text-slate-100">{agent.name}</h3>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-[11px] ${
                        unlocked ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-amber-300/90">{agent.banglaTag}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{agent.tagline}</p>

                  <div className="mt-3 border-t border-slate-800/80 pt-3 font-mono text-[11px] tabular-nums text-slate-400">
                    <span className="text-slate-100 font-semibold">
                      Launch {formatBdt(agent.launchBdt)}/mo
                    </span>{' '}
                    <span className="line-through text-slate-500">
                      {formatBdt(agent.regularBdt)}
                    </span>
                    <div className="mt-1 text-slate-400">{agent.monthlyAllowanceLabel}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigate(agent.route)}
                  className="mt-4 inline-flex w-full items-center justify-between rounded-md border border-slate-700/80 bg-[#0b1729] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200"
                >
                  <span>Open {agent.name.replace(' Agent', '')}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Work Graph & Milestones (W03) + Recent Activity (W06) */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#081324] p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Work Graph & Milestones (W03)
              </h2>
              <p className="text-xs text-slate-400">
                {activeProject?.name} · Click any milestone to cycle status.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/brain')}
              className="text-xs text-amber-300 hover:text-amber-200"
            >
              Open Projects →
            </button>
          </div>

          <ul className="mt-4 divide-y divide-slate-800/80">
            {(activeProject?.milestones ?? []).map((ms) => (
              <li key={ms.id} className="py-2.5">
                <button
                  type="button"
                  onClick={() =>
                    activeProject && void toggleMilestoneStatus(activeProject.id, ms.id)
                  }
                  className="flex w-full items-start justify-between gap-3 text-left group"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {ms.status === 'done' ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : ms.status === 'in_progress' ? (
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-medium group-hover:text-amber-200 transition-colors ${
                          ms.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-100'
                        }`}
                      >
                        {ms.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {ms.ownerAgent} · {ms.dueLabel}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] uppercase text-slate-400 shrink-0">
                    {ms.status.replace('_', ' ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#081324] p-5 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Recent Runs & Governance (W06 · W09)
            </h2>
            <p className="text-xs text-slate-400">
              Latest conversation threads and কামের Flow automation executions.
            </p>

            <div className="mt-4 space-y-2.5">
              {workflowRuns.slice(0, 2).map((run) => (
                <div
                  key={run.id}
                  className="rounded-lg border border-slate-800 bg-[#050d18] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-100 flex items-center gap-1.5">
                      <GitBranch className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {run.workflowName}
                    </span>
                    <span className="font-mono text-[11px] uppercase text-amber-300">
                      {run.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {run.artifactSummary ?? `${run.stepLogs.length} steps tracked with Human Approval Gate`}
                  </p>
                </div>
              ))}

              {threads.slice(0, 2).map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => navigate('/conversation')}
                  className="block w-full rounded-lg border border-slate-800 bg-[#050d18] p-3 text-left transition-colors hover:border-amber-400/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-100 truncate">{thread.title}</span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {thread.messages.length} msgs
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[11px] text-slate-400">
                    SI-AGENT-01 · Grounded thread
                  </p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              PDPA 2026 & Circuit Breaker Active
            </span>
            <button
              type="button"
              onClick={() => navigate('/automations')}
              className="font-medium text-amber-300 hover:text-amber-200"
            >
              Open কামের Flow →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
