import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  FileText,
  Plus,
  RotateCcw,
  Send,
  Square,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNavigate } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import { EntitlementLockNotice } from '../components/EntitlementLockNotice';
import type { ChatMessageRecord, ConversationThread } from '../db/workspaceDb';
import { BRAND_ASSETS } from '../domain/catalog';
import {
  checkAgentEntitlement,
  computeEffectiveEntitlements,
} from '../domain/entitlements';
import {
  analyzeBilingualPivot,
  checkRunawayCircuitBreaker,
} from '../domain/ledger';
import { requestConversationCompletion } from '../lib/aiClient';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

interface TimelineStep {
  label: string;
  status: 'done' | 'active' | 'error';
  detail: string;
}

export function ConversationView() {
  const navigate = useNavigate();
  const projects = useWorkspaceStore((s) => s.projects);
  const threads = useWorkspaceStore((s) => s.threads);
  const files = useWorkspaceStore((s) => s.files);
  const notes = useWorkspaceStore((s) => s.notes);
  const settings = useWorkspaceStore((s) => s.settings);
  const pendingHandoff = useWorkspaceStore((s) => s.pendingHandoff);
  const setPendingHandoff = useWorkspaceStore((s) => s.setPendingHandoff);
  const upsertThread = useWorkspaceStore((s) => s.upsertThread);
  const deleteThread = useWorkspaceStore((s) => s.deleteThread);
  const appendLedgerEntry = useWorkspaceStore((s) => s.appendLedgerEntry);
  const incrementUsage = useWorkspaceStore((s) => s.incrementUsage);

  const activeProject = projects.find((p) => p.id === settings.activeProjectId) ?? projects[0];
  const projectThreads = threads.filter((t) => t.projectId === settings.activeProjectId);
  const projectFiles = files.filter((f) => f.projectId === settings.activeProjectId);
  const projectNotes = notes.filter((n) => n.projectId === settings.activeProjectId);

  const [selectedThreadId, setSelectedThreadId] = useState<string>(
    projectThreads[0]?.id ?? threads[0]?.id ?? '',
  );
  const [promptInput, setPromptInput] = useState('');
  const [instructions, setInstructions] = useState(
    activeProject?.instructions ?? '',
  );
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>(() =>
    projectFiles.slice(0, 2).map((f) => f.id),
  );
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState('');
  const [timeline, setTimeline] = useState<TimelineStep[]>([]);
  const [lastUserPrompt, setLastUserPrompt] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const entitlements = computeEffectiveEntitlements(settings.activePlanId, settings.activeAddOns);
  const entitlementCheck = checkAgentEntitlement(entitlements, 'SI-AGENT-01', {
    ...settings.usage,
    activeFlowsCount: 0,
  });

  const activeThread =
    threads.find((t) => t.id === selectedThreadId) ?? projectThreads[0] ?? null;

  useEffect(() => {
    if (activeThread) {
      setInstructions(activeThread.instructions || activeProject?.instructions || '');
    }
  }, [activeThread?.id]);

  const handledConvHandoffRef = useRef<string | null>(null);

  // Accept incoming W07 / W01 handoff from Home or Voice
  useEffect(() => {
    const incoming = useWorkspaceStore.getState().pendingHandoff;
    if (!incoming || incoming.targetRoute !== '/conversation') return;
    const signature = `${incoming.sourceAgent}:${incoming.text.slice(0, 64)}`;
    if (handledConvHandoffRef.current === signature) return;
    handledConvHandoffRef.current = signature;

    setPendingHandoff(null);
    setPromptInput(incoming.text);
    if (incoming.autoSubmit && entitlementCheck.allowed) {
      void executePrompt(incoming.text, true);
    }
  }, [pendingHandoff]);

  const handleNewThread = async () => {
    const newThread: ConversationThread = {
      id: `thread-${Date.now()}`,
      projectId: settings.activeProjectId,
      title: 'New Grounded Thread',
      instructions: activeProject?.instructions ?? '',
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    await upsertThread(newThread);
    setSelectedThreadId(newThread.id);
    setRunError('');
    setTimeline([]);
  };

  const executePrompt = async (rawText: string, forceNewThread = false) => {
    const cleaned = rawText.trim();
    if (!cleaned) {
      setRunError('Please enter a message before sending.');
      return;
    }
    if (!entitlementCheck.allowed) {
      setRunError(entitlementCheck.reason ?? 'SI Conversation Agent is locked on your current plan.');
      return;
    }

    const analysis = analyzeBilingualPivot(
      cleaned,
      settings.bilingualPivotEnabled,
      settings.routingNode,
    );
    const breaker = checkRunawayCircuitBreaker(
      analysis.estimatedCredits,
      settings.maxCreditsPerRun,
    );
    if (!breaker.allowed) {
      setRunError(breaker.reason ?? 'Runaway Circuit Breaker blocked this run.');
      return;
    }

    setRunError('');
    setLastUserPrompt(cleaned);
    setIsRunning(true);

    const runId = `run-conv-${Date.now()}`;
    const nowIso = new Date().toISOString();

    let targetThread = !forceNewThread ? activeThread : null;
    if (!targetThread) {
      targetThread = {
        id: `thread-${Date.now()}`,
        projectId: settings.activeProjectId,
        title: cleaned.slice(0, 56),
        instructions: instructions.trim() || activeProject?.instructions || '',
        messages: [],
        updatedAt: nowIso,
      };
    }

    const userMsg: ChatMessageRecord = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content: cleaned,
      createdAt: nowIso,
    };

    const updatedWithUser: ConversationThread = {
      ...targetThread,
      title:
        targetThread.messages.length === 0 ? cleaned.slice(0, 56) : targetThread.title,
      instructions: instructions.trim(),
      messages: [...targetThread.messages, userMsg],
      updatedAt: nowIso,
    };

    await upsertThread(updatedWithUser);
    setSelectedThreadId(updatedWithUser.id);
    setPromptInput('');

    // Double-Entry Ledger: Post pre-flight HOLD
    await appendLedgerEntry({
      id: `led-hold-${Date.now()}`,
      runId,
      timestamp: nowIso,
      agentCode: 'SI-AGENT-01',
      type: 'HOLD',
      credits: analysis.estimatedCredits,
      bucket: 'subscription',
      summary: `Pre-flight hold · ${cleaned.slice(0, 48)}`,
      bilingualPivotApplied: settings.bilingualPivotEnabled,
      tokensSaved: 0,
    });

    const groundedSources = [
      ...projectFiles
        .filter((f) => selectedSourceIds.includes(f.id))
        .map((f) => ({ title: f.name, snippet: f.content })),
      ...projectNotes.slice(0, 2).map((n) => ({
        title: `Second Brain: ${n.title}`,
        snippet: n.body,
      })),
    ];

    setTimeline([
      {
        label: 'Ledger Pre-Flight HOLD',
        status: 'done',
        detail: `Reserved ${analysis.estimatedCredits} cr · Cap ${settings.maxCreditsPerRun}`,
      },
      {
        label: 'Source Grounding (W04 · W05)',
        status: 'done',
        detail: `${groundedSources.length} workspace sources attached`,
      },
      {
        label: 'SI-AGENT-01 Inference',
        status: 'active',
        detail: `${settings.routingNode.toUpperCase()} node · Bilingual Pivot ${settings.bilingualPivotEnabled ? 'ON' : 'OFF'}`,
      },
    ]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await requestConversationCompletion(
        {
          prompt: cleaned,
          instructions: instructions.trim(),
          history: updatedWithUser.messages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          groundedSources,
          bilingualPivot: settings.bilingualPivotEnabled,
          routingNode: settings.routingNode,
          projectName: activeProject?.name,
        },
        controller.signal,
      );

      const finishIso = new Date().toISOString();
      const assistantMsg: ChatMessageRecord = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: response.text || 'Empty response received from model.',
        citations: response.citationsUsed,
        modelUsed: response.model,
        tokensSaved: analysis.tokensSaved,
        createdAt: finishIso,
      };

      await upsertThread({
        ...updatedWithUser,
        messages: [...updatedWithUser.messages, assistantMsg],
        updatedAt: finishIso,
      });

      await appendLedgerEntry({
        id: `led-settle-${Date.now()}`,
        runId,
        timestamp: finishIso,
        agentCode: 'SI-AGENT-01',
        type: 'SETTLE',
        credits: analysis.estimatedCredits,
        bucket: 'subscription',
        summary: `Settled · ${response.model} (${response.citationsUsed.length} sources)`,
        bilingualPivotApplied: settings.bilingualPivotEnabled,
        tokensSaved: analysis.tokensSaved,
      });

      await incrementUsage({ standardRepliesUsed: 1 });

      setTimeline([
        {
          label: 'Ledger Pre-Flight HOLD',
          status: 'done',
          detail: `Reserved ${analysis.estimatedCredits} cr`,
        },
        {
          label: 'Source Grounding (W04 · W05)',
          status: 'done',
          detail: `${groundedSources.length} sources cited`,
        },
        {
          label: 'SI-AGENT-01 Completed & Settled',
          status: 'done',
          detail: `${response.model} · Saved ${analysis.tokensSaved} tokens`,
        },
      ]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request interrupted.';
      const abortIso = new Date().toISOString();

      await appendLedgerEntry({
        id: `led-release-${Date.now()}`,
        runId,
        timestamp: abortIso,
        agentCode: 'SI-AGENT-01',
        type: 'RELEASE',
        credits: analysis.estimatedCredits,
        bucket: 'subscription',
        summary: `Released hold · ${message.slice(0, 60)}`,
        bilingualPivotApplied: settings.bilingualPivotEnabled,
        tokensSaved: 0,
      });

      setRunError(`${message} (Held credits automatically released back to your ledger.)`);
      setTimeline((prev) =>
        prev.map((step, i) =>
          i === prev.length - 1
            ? { ...step, status: 'error', detail: 'Stopped · Ledger HOLD released' }
            : step,
        ),
      );
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executePrompt(promptInput);
  };

  const handleHandoffToContent = (content: string) => {
    setPendingHandoff({
      sourceAgent: 'SI-AGENT-01',
      targetRoute: '/content',
      title: activeThread ? `Draft from: ${activeThread.title}` : 'Draft from SI Conversation',
      text: content,
    });
    navigate('/content');
  };

  const handleExportThread = () => {
    if (!activeThread) return;
    const md = [
      `# ${activeThread.title}`,
      `Project: ${activeProject?.name ?? 'HAMOODI SI'}`,
      `Exported: ${new Date().toISOString()}`,
      '',
      ...activeThread.messages.map(
        (m) => `## ${m.role.toUpperCase()} (${m.createdAt})\n\n${m.content}\n`,
      ),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeThread.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleSource = (fileId: string) => {
    setSelectedSourceIds((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId],
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-5">
      {!entitlementCheck.allowed && (
        <EntitlementLockNotice
          agentCode="SI-AGENT-01"
          agentName="SI Conversation Agent"
          reason={entitlementCheck.reason ?? 'Locked on active plan.'}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Rail: Saved Threads + Grounded Files + Reusable Instructions */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
            <div className="flex items-center justify-between gap-2">
              <h1 className="text-sm font-semibold text-slate-100">Saved Threads</h1>
              <button
                type="button"
                onClick={() => void handleNewThread()}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-400/20"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New</span>
              </button>
            </div>

            <div className="mt-3 space-y-1.5 max-h-60 overflow-y-auto">
              {threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                return (
                  <div
                    key={thread.id}
                    className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs ${
                      isSelected
                        ? 'border-amber-400/50 bg-amber-400/10 text-amber-100'
                        : 'border-slate-800 bg-[#050d18] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedThreadId(thread.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-medium">{thread.title}</div>
                      <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {thread.messages.length} msgs
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteThread(thread.id)}
                      aria-label={`Delete thread ${thread.title}`}
                      className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              {threads.length === 0 && (
                <p className="text-xs text-slate-400 py-3">
                  No saved threads yet. Start a grounded conversation on the right.
                </p>
              )}
            </div>
          </div>

          {/* Grounded Workspace Sources (W04) */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4 space-y-3">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Grounded Project Files (W04)
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Checked files are passed as cited context to SI-AGENT-01.
              </p>
            </div>
            <div className="space-y-1.5">
              {projectFiles.map((file) => (
                <label
                  key={file.id}
                  className="flex items-center gap-2 rounded border border-slate-800 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-200 cursor-pointer hover:border-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={selectedSourceIds.includes(file.id)}
                    onChange={() => toggleSource(file.id)}
                    className="accent-amber-400"
                  />
                  <FileText className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  <span className="truncate">{file.name}</span>
                </label>
              ))}
              {projectFiles.length === 0 && (
                <p className="text-xs text-slate-500">
                  No files in this project. Upload documents in Second Brain & Files.
                </p>
              )}
            </div>

            <div className="border-t border-slate-800 pt-3">
              <label
                htmlFor="reusable-instructions"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Reusable Instructions
              </label>
              <textarea
                id="reusable-instructions"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-slate-700/80 bg-[#050d18] p-2 text-xs text-slate-200 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Scope Boundary Reminder */}
          <div className="rounded-xl border border-slate-800/80 bg-[#060f1d] p-4 text-[11px] text-slate-400 space-y-1">
            <p className="font-mono uppercase text-amber-300">SI-AGENT-01 Scope Boundary</p>
            <p>
              Quota:{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {settings.usage.standardRepliesUsed}/{entitlements.limits.standardReplies} replies
              </span>
            </p>
            <p>Excludes CRM pipeline management, lead scoring, and external customer web chat.</p>
          </div>
        </aside>

        {/* Main Conversation Workspace */}
        <section className="lg:col-span-8 flex flex-col rounded-xl border border-slate-800/90 bg-[#081324] min-h-[620px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 px-5 py-3.5">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-100">
                {activeThread?.title ?? 'SI Conversation Agent'}
              </h2>
              <p className="font-mono text-[11px] text-slate-400">
                SI-AGENT-01 · {settings.routingNode.toUpperCase()} · Bilingual Pivot{' '}
                {settings.bilingualPivotEnabled ? 'ON' : 'OFF'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportThread}
                disabled={!activeThread}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-400/50 disabled:opacity-40"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export .md</span>
              </button>
            </div>
          </div>

          {/* W06 Run Timeline Strip */}
          {timeline.length > 0 && (
            <div className="border-b border-slate-800/80 bg-[#050d18] px-5 py-2.5">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-mono">
                {timeline.map((step) => (
                  <div key={step.label} className="flex items-center gap-1.5">
                    <span
                      className={
                        step.status === 'done'
                          ? 'text-emerald-400'
                          : step.status === 'error'
                            ? 'text-rose-400'
                            : 'text-amber-300'
                      }
                    >
                      [{step.status.toUpperCase()}]
                    </span>
                    <span className="text-slate-200">{step.label}:</span>
                    <span className="text-slate-400">{step.detail}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
            {(activeThread?.messages ?? []).map((msg) => (
              <article
                key={msg.id}
                className={`rounded-lg border p-4 ${
                  msg.role === 'user'
                    ? 'border-slate-700/80 bg-[#0b1729]'
                    : 'border-amber-400/25 bg-[#06101e]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/70">
                  <div className="flex items-center gap-2">
                    {msg.role === 'assistant' && (
                      <img
                        src={BRAND_ASSETS.portraitAppIcon}
                        alt="SI Conversation Agent"
                        className="h-5 w-5 rounded border border-amber-400/40 object-cover"
                      />
                    )}
                    <span className="font-mono text-xs font-semibold text-slate-200">
                      {msg.role === 'user' ? 'You' : 'SI Conversation Agent (SI-AGENT-01)'}
                    </span>
                    {msg.modelUsed && (
                      <span className="font-mono text-[11px] text-slate-500">
                        · {msg.modelUsed}
                      </span>
                    )}
                    {typeof msg.tokensSaved === 'number' && msg.tokensSaved > 0 && (
                      <span className="font-mono text-[11px] text-emerald-400 tabular-nums">
                        · Saved {msg.tokensSaved} tok
                      </span>
                    )}
                  </div>

                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => handleHandoffToContent(msg.content)}
                      className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20"
                    >
                      <span>Handoff to SI Content (W07)</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="si-markdown mt-3 text-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                </div>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 border-t border-slate-800/70 pt-2 font-mono text-[11px] text-slate-400">
                    Sources cited: {msg.citations.join(' · ')}
                  </div>
                )}
              </article>
            ))}

            {(!activeThread || activeThread.messages.length === 0) && (
              <div className="rounded-lg border border-dashed border-slate-700/80 p-8 text-center">
                <p className="text-sm font-medium text-slate-200">
                  Ready for grounded analysis & bilingual synthesis
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Ask in English or বাংলা. Attached project files and Synthetic ঘিলু notes will be
                  cited transparently.
                </p>
              </div>
            )}
          </div>

          {/* Error Banner with Retry */}
          {runError && (
            <div
              role="alert"
              className="mx-5 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{runError}</span>
              </div>
              {lastUserPrompt && (
                <button
                  type="button"
                  onClick={() => void executePrompt(lastUserPrompt)}
                  className="inline-flex items-center gap-1 rounded border border-rose-400/50 px-2.5 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/20"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Message Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-800/90 bg-[#060f1d] p-4 space-y-2.5"
          >
            <label htmlFor="conversation-composer" className="sr-only">
              Message SI Conversation Agent
            </label>
            <textarea
              id="conversation-composer"
              rows={2}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              disabled={!entitlementCheck.allowed || isRunning}
              placeholder={
                entitlementCheck.allowed
                  ? 'Ask SI Conversation Agent to summarize, compare, extract, or synthesize...'
                  : 'Unlock SI Conversation Agent in Plans & Ledger to send messages.'
              }
              className="w-full rounded-lg border border-slate-700/80 bg-[#050d18] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {selectedSourceIds.length} files grounded · Double-entry HOLD/SETTLE active
              </span>
              <div className="flex items-center gap-2">
                {isRunning && (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                  >
                    <Square className="h-3 w-3" aria-hidden="true" />
                    <span>Stop</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!entitlementCheck.allowed || isRunning}
                  className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isRunning ? 'Running…' : 'Send'}</span>
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
