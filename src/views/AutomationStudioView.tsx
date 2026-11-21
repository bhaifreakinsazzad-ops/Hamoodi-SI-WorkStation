import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Lock,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AgentCode } from '../domain/catalog';
import {
  checkWorkflowEntitlement,
  computeEffectiveEntitlements,
} from '../domain/entitlements';
import {
  advanceWorkflowRun,
  createWorkflowRun,
  resolveApprovalGate,
  validateWorkflowDefinition,
  type WorkflowDefinition,
  type WorkflowRunState,
  type WorkflowStep,
} from '../domain/workflowEngine';
import { requestWorkflowDraft } from '../lib/aiClient';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

export function AutomationStudioView() {
  const navigate = useNavigate();
  const workflows = useWorkspaceStore((s) => s.workflows);
  const workflowRuns = useWorkspaceStore((s) => s.workflowRuns);
  const settings = useWorkspaceStore((s) => s.settings);
  const pendingHandoff = useWorkspaceStore((s) => s.pendingHandoff);
  const setPendingHandoff = useWorkspaceStore((s) => s.setPendingHandoff);
  const upsertWorkflow = useWorkspaceStore((s) => s.upsertWorkflow);
  const upsertWorkflowRun = useWorkspaceStore((s) => s.upsertWorkflowRun);
  const addFile = useWorkspaceStore((s) => s.addFile);
  const incrementUsage = useWorkspaceStore((s) => s.incrementUsage);
  const appendLedgerEntry = useWorkspaceStore((s) => s.appendLedgerEntry);

  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(
    workflows[0]?.id ?? '',
  );
  const [goalPrompt, setGoalPrompt] = useState('');
  const [draftBusy, setDraftBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Manual step adder form
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepAgent, setNewStepAgent] = useState<AgentCode | 'WORKSPACE'>('SI-AGENT-01');
  const [newStepApproval, setNewStepApproval] = useState(true);

  const selectedWorkflow =
    workflows.find((w) => w.id === selectedWorkflowId) ?? workflows[0] ?? null;

  const entitlements = computeEffectiveEntitlements(
    settings.activePlanId,
    settings.activeAddOns,
  );
  const activeFlowsCount = workflows.filter((w) => w.enabled).length;

  useEffect(() => {
    if (pendingHandoff && pendingHandoff.targetRoute === '/automations') {
      setGoalPrompt(pendingHandoff.text);
      setPendingHandoff(null);
    }
  }, [pendingHandoff]);

  const validation = selectedWorkflow
    ? validateWorkflowDefinition(selectedWorkflow)
    : null;

  const entitlementCheck =
    selectedWorkflow && validation
      ? checkWorkflowEntitlement(
          entitlements,
          validation.requiredAgents,
          selectedWorkflow.steps.length,
          {
            ...settings.usage,
            activeFlowsCount,
          },
        )
      : { allowed: true };

  const activeRunForWorkflow: WorkflowRunState | null = selectedWorkflow
    ? workflowRuns.find((r) => r.workflowId === selectedWorkflow.id) ?? null
    : null;

  const handleRunWorkflow = async (workflow: WorkflowDefinition) => {
    setErrorMessage('');
    setStatusMessage('');

    const check = validateWorkflowDefinition(workflow);
    if (!check.valid) {
      setErrorMessage(check.errors.join(' '));
      return;
    }

    const ent = checkWorkflowEntitlement(
      entitlements,
      check.requiredAgents,
      workflow.steps.length,
      {
        ...settings.usage,
        activeFlowsCount,
      },
    );
    if (!ent.allowed) {
      setErrorMessage(ent.reason ?? 'Required agent is locked on your current plan.');
      return;
    }

    const nowIso = new Date().toISOString();
    const runId = `wfrun-${Date.now()}`;
    const initialRun = createWorkflowRun(workflow, runId, nowIso);
    const advanced = advanceWorkflowRun(
      initialRun,
      workflow,
      nowIso,
      (step, idx) =>
        `Step ${idx + 1} (${step.agentCode}) completed: ${step.instruction}`,
    );

    await upsertWorkflowRun(advanced);
    await appendLedgerEntry({
      id: `led-wf-hold-${Date.now()}`,
      runId,
      timestamp: nowIso,
      agentCode: 'AUTOMATION',
      type: advanced.status === 'completed' ? 'SETTLE' : 'HOLD',
      credits: workflow.steps.length,
      bucket: 'subscription',
      summary: `${workflow.name} · ${
        advanced.status === 'waiting_approval'
          ? 'Paused at Human Approval Gate (W09)'
          : 'Completed'
      }`,
      bilingualPivotApplied: settings.bilingualPivotEnabled,
      tokensSaved: settings.bilingualPivotEnabled ? 35 : 0,
    });

    if (advanced.status === 'waiting_approval') {
      setStatusMessage(
        `Workflow "${workflow.name}" paused at Human Approval Gate (W09/A07). Review and approve or reject below.`,
      );
    } else if (advanced.status === 'completed') {
      await finalizeWorkflowCompletion(workflow, advanced);
    }
  };

  const finalizeWorkflowCompletion = async (
    workflow: WorkflowDefinition,
    run: WorkflowRunState,
  ) => {
    const nowIso = new Date().toISOString();
    await incrementUsage({ automationStepsUsed: workflow.steps.length });
    await appendLedgerEntry({
      id: `led-wf-settle-${Date.now()}`,
      runId: run.id,
      timestamp: nowIso,
      agentCode: 'AUTOMATION',
      type: 'SETTLE',
      credits: workflow.steps.length,
      bucket: 'subscription',
      summary: `Settled · ${workflow.name} (${workflow.steps.length} steps approved)`,
      bilingualPivotApplied: settings.bilingualPivotEnabled,
      tokensSaved: settings.bilingualPivotEnabled ? 42 : 0,
    });

    const artifactMarkdown = [
      `# Automation Artifact: ${workflow.name}`,
      `Run ID: ${run.id}`,
      `Completed: ${nowIso}`,
      '',
      '## Step Audit Trail',
      ...run.stepLogs.map(
        (s, idx) =>
          `${idx + 1}. **${s.title}** (${s.agentCode}) — \`${s.status}\`\n   - ${s.outputPreview ?? ''}`,
      ),
    ].join('\n');

    await addFile({
      id: `art-${Date.now()}`,
      projectId: settings.activeProjectId,
      name: `${workflow.id}-run-${run.id.slice(-4)}.md`,
      mimeType: 'text/markdown',
      sizeBytes: artifactMarkdown.length,
      content: artifactMarkdown,
      kind: 'artifact',
      createdAt: nowIso,
    });

    setStatusMessage(
      `Approved & completed "${workflow.name}". Saved audit artifact to Files & Artifact Library (W04).`,
    );
  };

  const handleApprovalDecision = async (approved: boolean) => {
    if (!selectedWorkflow || !activeRunForWorkflow) return;
    const nowIso = new Date().toISOString();
    const resolved = resolveApprovalGate(
      activeRunForWorkflow,
      selectedWorkflow,
      approved,
      nowIso,
      (step, idx) =>
        `Step ${idx + 1} (${step.agentCode}) approved & executed: ${step.instruction}`,
    );

    await upsertWorkflowRun(resolved);

    if (!approved) {
      await appendLedgerEntry({
        id: `led-wf-rel-${Date.now()}`,
        runId: resolved.id,
        timestamp: nowIso,
        agentCode: 'AUTOMATION',
        type: 'RELEASE',
        credits: selectedWorkflow.steps.length,
        bucket: 'subscription',
        summary: `Released · Human reviewer rejected "${selectedWorkflow.name}"`,
        bilingualPivotApplied: false,
        tokensSaved: 0,
      });
      setStatusMessage(
        `Workflow "${selectedWorkflow.name}" halted cleanly by human reviewer. Held credits released.`,
      );
      return;
    }

    if (resolved.status === 'completed') {
      await finalizeWorkflowCompletion(selectedWorkflow, resolved);
    } else {
      setStatusMessage('Step approved. Next Human Approval Gate ready for review.');
    }
  };

  const handlePromptToWorkflow = async () => {
    const cleaned = goalPrompt.trim();
    if (!cleaned) {
      setErrorMessage('Describe your workflow goal first (A02 Prompt-to-Workflow Draft).');
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setDraftBusy(true);

    try {
      const response = await requestWorkflowDraft(cleaned);
      const validAgents = new Set(['SI-AGENT-01', 'SI-AGENT-02', 'SI-AGENT-03', 'WORKSPACE']);
      const steps: WorkflowStep[] = (response.draft.steps ?? []).slice(0, 6).map((s, i) => ({
        id: `ai-step-${Date.now()}-${i}`,
        title: s.title || `Step ${i + 1}`,
        agentCode: validAgents.has(s.agentCode)
          ? (s.agentCode as AgentCode | 'WORKSPACE')
          : 'SI-AGENT-01',
        instruction: s.instruction || cleaned,
        requiresApproval: Boolean(s.requiresApproval),
      }));

      if (steps.length === 0) {
        throw new Error('Model returned an empty step list.');
      }

      const newWf: WorkflowDefinition = {
        id: `wf-custom-${Date.now()}`,
        name: response.draft.name || cleaned.slice(0, 40),
        banglaSubtitle: response.draft.banglaSubtitle || 'কাস্টম কামের Flow',
        patternTag: 'Prompt-to-Workflow (A02)',
        description: response.draft.description || cleaned,
        trigger:
          response.draft.trigger === 'weekly_schedule' || response.draft.trigger === 'on_upload'
            ? response.draft.trigger
            : 'manual',
        enabled: true,
        steps,
        createdAt: new Date().toISOString(),
      };

      await upsertWorkflow(newWf);
      setSelectedWorkflowId(newWf.id);
      setGoalPrompt('');
      setStatusMessage(`Drafted "${newWf.name}" via ${response.model}.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Failed to generate workflow draft.',
      );
    } finally {
      setDraftBusy(false);
    }
  };

  const handleAddManualStep = async () => {
    if (!selectedWorkflow || !newStepTitle.trim()) return;
    const step: WorkflowStep = {
      id: `step-${Date.now()}`,
      title: newStepTitle.trim(),
      agentCode: newStepAgent,
      instruction: `Execute ${newStepTitle.trim()} via ${newStepAgent}.`,
      requiresApproval: newStepApproval,
    };
    await upsertWorkflow({
      ...selectedWorkflow,
      steps: [...selectedWorkflow.steps, step],
    });
    setNewStepTitle('');
    setStatusMessage(`Added step "${step.title}" to ${selectedWorkflow.name}.`);
  };

  const handleToggleStepApproval = async (stepId: string) => {
    if (!selectedWorkflow) return;
    await upsertWorkflow({
      ...selectedWorkflow,
      steps: selectedWorkflow.steps.map((s) =>
        s.id === stepId ? { ...s, requiresApproval: !s.requiresApproval } : s,
      ),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-6">
      {/* Header & A02 Prompt-to-Workflow Draft */}
      <section className="rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-[11px] text-emerald-400">
              কামের Flow · A01–A08 · SHARED PLATFORM CAPABILITY (NOT A 4TH AGENT)
            </p>
            <h1 className="text-xl font-bold text-slate-100">SI Automation Studio</h1>
            <p className="text-xs text-slate-400">
              Orchestrate entitled specialist agents with Human Approval Gates (W09) and safe step limits.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-300">
            Steps: {settings.usage.automationStepsUsed}/{entitlements.limits.automationSteps} · Active Flows:{' '}
            {activeFlowsCount}/{entitlements.limits.activeFlows}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="workflow-goal-input" className="sr-only">
            Prompt-to-Workflow Goal
          </label>
          <input
            id="workflow-goal-input"
            type="text"
            value={goalPrompt}
            onChange={(e) => setGoalPrompt(e.target.value)}
            placeholder="A02 Prompt-to-Workflow: describe a multi-step flow (e.g., 'Turn Bangla voice notes into an executive brief with human sign-off')..."
            className="flex-1 rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <button
            type="button"
            disabled={draftBusy}
            onClick={() => void handlePromptToWorkflow()}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{draftBusy ? 'Drafting…' : 'AI Draft Flow (A02)'}</span>
          </button>
        </div>

        {errorMessage && (
          <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
        {statusMessage && (
          <p role="status" className="text-xs text-emerald-300">
            {statusMessage}
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: 5 Official Workflow Patterns + Custom Flows */}
        <aside className="lg:col-span-4 space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
            Workflows ({workflows.length})
          </h2>
          {workflows.map((wf) => {
            const wfVal = validateWorkflowDefinition(wf);
            const wfEnt = checkWorkflowEntitlement(
              entitlements,
              wfVal.requiredAgents,
              wf.steps.length,
              { ...settings.usage, activeFlowsCount },
            );
            const selected = selectedWorkflow?.id === wf.id;

            return (
              <button
                key={wf.id}
                type="button"
                onClick={() => {
                  setSelectedWorkflowId(wf.id);
                  setErrorMessage('');
                }}
                className={`block w-full rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? 'border-amber-400/60 bg-[#0d1b30]'
                    : 'border-slate-800/90 bg-[#081324] hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-amber-300">
                    {wf.patternTag}
                  </span>
                  {!wfEnt.allowed && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-400">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      Plan Lock
                    </span>
                  )}
                </div>
                <div className="mt-1 text-sm font-semibold text-slate-100">{wf.name}</div>
                <div className="text-[11px] text-emerald-300/90">{wf.banglaSubtitle}</div>
                <div className="mt-2 font-mono text-[11px] text-slate-400 tabular-nums">
                  {wf.steps.length} steps · Trigger: {wf.trigger.replace('_', ' ')}
                </div>
              </button>
            );
          })}
        </aside>

        {/* Right: Visual Workflow Builder (A03) + Run Execution + Human Approval Gate (W09) */}
        <section className="lg:col-span-8 space-y-5">
          {selectedWorkflow && (
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-800 pb-4">
                <div>
                  <h2 className="text-base font-bold text-slate-100">
                    {selectedWorkflow.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {selectedWorkflow.description}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-400">
                    Required agents:{' '}
                    {validation && validation.requiredAgents.length > 0
                      ? validation.requiredAgents.join(' · ')
                      : 'Workspace only'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!entitlementCheck.allowed}
                    onClick={() => void handleRunWorkflow(selectedWorkflow)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Run Workflow</span>
                  </button>
                  {activeRunForWorkflow && (
                    <button
                      type="button"
                      disabled={!entitlementCheck.allowed}
                      onClick={() => void handleRunWorkflow(selectedWorkflow)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-2 text-xs text-slate-200 hover:border-amber-400/50 disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Replay</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Plan Lock Banner if single-agent plan excludes a required step */}
              {!entitlementCheck.allowed && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-950/25 p-3.5 text-xs"
                >
                  <div className="flex items-start gap-2 text-amber-200">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                    <span>{entitlementCheck.reason}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/catalog')}
                    className="rounded border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-400/25"
                  >
                    Manage Plan
                  </button>
                </div>
              )}

              {/* Active Human Approval Gate Panel (W09 / A07) */}
              {activeRunForWorkflow?.status === 'waiting_approval' && (
                <div
                  role="region"
                  aria-label="Human Approval Gate"
                  className="rounded-lg border border-amber-400/60 bg-amber-950/30 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-amber-200">
                        Human Approval Gate Paused (W09 · A07)
                      </p>
                      <p className="mt-1 text-xs text-slate-200">
                        Step {activeRunForWorkflow.currentStepIndex + 1}:{' '}
                        <strong>
                          {
                            selectedWorkflow.steps[activeRunForWorkflow.currentStepIndex]
                              ?.title
                          }
                        </strong>{' '}
                        requires explicit human sign-off before proceeding.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleApprovalDecision(true)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Approve & Continue</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleApprovalDecision(false)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/15 px-3.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/25"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reject & Release Hold</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Visual Step Flow Graph (A03) */}
              <div className="space-y-2.5">
                {selectedWorkflow.steps.map((step, index) => {
                  const runLog = activeRunForWorkflow?.stepLogs[index];
                  return (
                    <div
                      key={step.id}
                      className="rounded-lg border border-slate-800 bg-[#050d18] p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs text-amber-300 tabular-nums">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <GitBranch className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          <span className="text-xs font-semibold text-slate-100">
                            {step.title}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            · {step.agentCode}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void handleToggleStepApproval(step.id)}
                            className={`rounded border px-2 py-0.5 text-[11px] font-mono ${
                              step.requiresApproval
                                ? 'border-amber-400/50 bg-amber-400/10 text-amber-200'
                                : 'border-slate-700 text-slate-400'
                            }`}
                          >
                            {step.requiresApproval ? 'Approval Gate: ON' : 'Approval Gate: OFF'}
                          </button>

                          {runLog && (
                            <span
                              className={`font-mono text-[11px] uppercase ${
                                runLog.status === 'completed'
                                  ? 'text-emerald-400'
                                  : runLog.status === 'waiting_approval'
                                    ? 'text-amber-300'
                                    : runLog.status === 'rejected'
                                      ? 'text-rose-400'
                                      : 'text-slate-500'
                              }`}
                            >
                              {runLog.status.replace('_', ' ')}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="mt-1.5 pl-6 text-xs text-slate-400">
                        {runLog?.outputPreview ?? step.instruction}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Add Step Mini-Builder */}
              <div className="border-t border-slate-800 pt-4">
                <p className="text-xs font-semibold text-slate-300">
                  Append Step to Visual Flow (A03)
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-12">
                  <input
                    type="text"
                    aria-label="New step title"
                    value={newStepTitle}
                    onChange={(e) => setNewStepTitle(e.target.value)}
                    placeholder="Step title (e.g., Translate Executive Summary to Bangla)"
                    className="sm:col-span-5 rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <select
                    aria-label="Step specialist agent"
                    value={newStepAgent}
                    onChange={(e) =>
                      setNewStepAgent(e.target.value as AgentCode | 'WORKSPACE')
                    }
                    className="sm:col-span-3 rounded-md border border-slate-700 bg-[#050d18] px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="SI-AGENT-01">SI-AGENT-01</option>
                    <option value="SI-AGENT-02">SI-AGENT-02</option>
                    <option value="SI-AGENT-03">SI-AGENT-03</option>
                    <option value="WORKSPACE">WORKSPACE</option>
                  </select>
                  <label className="sm:col-span-2 flex items-center gap-1.5 text-xs text-slate-300">
                    <input
                      type="checkbox"
                      checked={newStepApproval}
                      onChange={(e) => setNewStepApproval(e.target.checked)}
                      className="accent-amber-400"
                    />
                    <span>Gate</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleAddManualStep()}
                    className="sm:col-span-2 inline-flex items-center justify-center gap-1 rounded-md border border-slate-700 bg-[#0b1729] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-400/50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Recent Automation Run History (A06) */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5">
            <h3 className="text-sm font-semibold text-slate-100">
              Validation & Run Logs (A06)
            </h3>
            {workflowRuns.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                No workflow runs logged yet. Select any official pattern and click Run Workflow.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Workflow</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 pr-4">Steps</th>
                      <th className="py-2 text-right">Run ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {workflowRuns.slice(0, 6).map((run) => (
                      <tr key={run.id} className="hover:bg-slate-900/40">
                        <td className="py-2.5 pr-4 font-medium text-slate-100">
                          {run.workflowName}
                        </td>
                        <td className="py-2.5 pr-4 font-mono uppercase text-[11px] text-amber-300">
                          {run.status.replace('_', ' ')}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-300">
                          {run.stepLogs.filter((s) => s.status === 'completed').length}/
                          {run.stepLogs.length}
                        </td>
                        <td className="py-2.5 text-right font-mono text-[11px] text-slate-500">
                          {run.id}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
