import {
  AlertTriangle,
  Columns2,
  Download,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { EntitlementLockNotice } from '../components/EntitlementLockNotice';
import type { ContentDraftRecord, ContentVersionRecord } from '../db/workspaceDb';
import {
  checkAgentEntitlement,
  computeEffectiveEntitlements,
} from '../domain/entitlements';
import { requestContentGeneration } from '../lib/aiClient';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

const CONTENT_FORMATS: ContentDraftRecord['format'][] = [
  'Blog Post',
  'Social Caption',
  'Video Script',
  'Newsletter',
  'Web Copy',
];

const TRANSFORM_ACTIONS = [
  { id: 'outline', label: 'Generate Outline' },
  { id: 'draft', label: 'Draft from Brief' },
  { id: 'rewrite', label: 'Brand Rewrite' },
  { id: 'shorten', label: 'Shorten' },
  { id: 'expand', label: 'Expand' },
  { id: 'translate', label: 'Translate (BN↔EN)' },
  { id: 'repurpose', label: 'Repurpose' },
] as const;

export function ContentStudioView() {
  const drafts = useWorkspaceStore((s) => s.contentDrafts);
  const settings = useWorkspaceStore((s) => s.settings);
  const pendingHandoff = useWorkspaceStore((s) => s.pendingHandoff);
  const setPendingHandoff = useWorkspaceStore((s) => s.setPendingHandoff);
  const upsertContentDraft = useWorkspaceStore((s) => s.upsertContentDraft);
  const deleteContentDraft = useWorkspaceStore((s) => s.deleteContentDraft);
  const appendLedgerEntry = useWorkspaceStore((s) => s.appendLedgerEntry);
  const incrementUsage = useWorkspaceStore((s) => s.incrementUsage);

  const [selectedDraftId, setSelectedDraftId] = useState<string>(drafts[0]?.id ?? '');
  const activeDraft = drafts.find((d) => d.id === selectedDraftId) ?? drafts[0] ?? null;

  const [title, setTitle] = useState(activeDraft?.title ?? '');
  const [format, setFormat] = useState<ContentDraftRecord['format']>(
    activeDraft?.format ?? 'Blog Post',
  );
  const [targetLanguage, setTargetLanguage] = useState<ContentDraftRecord['targetLanguage']>(
    activeDraft?.targetLanguage ?? 'Bilingual',
  );
  const [brief, setBrief] = useState(activeDraft?.brief ?? '');
  const [brandVoice, setBrandVoice] = useState(activeDraft?.brandVoice ?? '');
  const [editorBody, setEditorBody] = useState('');
  const [compareVersionId, setCompareVersionId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'edit' | 'preview'>('edit');
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const entitlements = computeEffectiveEntitlements(settings.activePlanId, settings.activeAddOns);
  const entitlementCheck = checkAgentEntitlement(entitlements, 'SI-AGENT-03', {
    ...settings.usage,
    activeFlowsCount: 0,
  });

  useEffect(() => {
    if (!activeDraft) return;
    setTitle(activeDraft.title);
    setFormat(activeDraft.format);
    setTargetLanguage(activeDraft.targetLanguage);
    setBrief(activeDraft.brief);
    setBrandVoice(activeDraft.brandVoice);
    const activeVer =
      activeDraft.versions.find((v) => v.id === activeDraft.activeVersionId) ??
      activeDraft.versions[activeDraft.versions.length - 1];
    setEditorBody(activeVer?.body ?? '');
    setCompareVersionId(null);
  }, [activeDraft?.id]);

  const handledHandoffRef = useRef<string | null>(null);

  // Receive W07 handoffs from SI Conversation, SI Voice, or Home
  useEffect(() => {
    const incoming = useWorkspaceStore.getState().pendingHandoff;
    if (!incoming || incoming.targetRoute !== '/content') return;
    const signature = `${incoming.sourceAgent}:${incoming.title ?? ''}:${incoming.text.slice(0, 64)}`;
    if (handledHandoffRef.current === signature) return;
    handledHandoffRef.current = signature;

    setPendingHandoff(null);
    const nowIso = new Date().toISOString();
    const verId = `ver-${Date.now()}`;
    const newDraft: ContentDraftRecord = {
      id: `draft-${Date.now()}`,
      projectId: settings.activeProjectId,
      title: incoming.title || `Handoff from ${incoming.sourceAgent}`,
      format: 'Blog Post',
      targetLanguage: 'Bilingual',
      brief: incoming.text.slice(0, 600),
      brandVoice:
        'Confident, engineering-led, zero hype. Grounded in concrete facts and clear bilingual voice.',
      activeVersionId: verId,
      updatedAt: nowIso,
      versions: [
        {
          id: verId,
          label: `v1 · Handoff (${incoming.sourceAgent})`,
          body: incoming.text,
          createdAt: nowIso,
        },
      ],
    };
    void upsertContentDraft(newDraft).then(() => {
      setSelectedDraftId(newDraft.id);
      setStatusMessage(`Created "${newDraft.title}" from ${incoming.sourceAgent} handoff (W07).`);
    });
  }, [pendingHandoff]);

  const handleCreateDraft = async () => {
    const nowIso = new Date().toISOString();
    const verId = `ver-${Date.now()}`;
    const newDraft: ContentDraftRecord = {
      id: `draft-${Date.now()}`,
      projectId: settings.activeProjectId,
      title: 'Untitled Content Draft',
      format: 'Blog Post',
      targetLanguage: 'Bilingual',
      brief: '',
      brandVoice: 'Authoritative, grounded, transparent. Avoid generic hype.',
      activeVersionId: verId,
      updatedAt: nowIso,
      versions: [
        {
          id: verId,
          label: 'v1 · Initial Draft',
          body: '# New Draft\n\nStart writing or generate from your brief.',
          createdAt: nowIso,
        },
      ],
    };
    await upsertContentDraft(newDraft);
    setSelectedDraftId(newDraft.id);
    setStatusMessage('Created new content draft.');
  };

  const handleSaveVersion = async (customBody?: string, customLabel?: string) => {
    if (!activeDraft) return;
    const bodyToSave = customBody ?? editorBody;
    const nowIso = new Date().toISOString();
    const nextNum = activeDraft.versions.length + 1;
    const newVersion: ContentVersionRecord = {
      id: `ver-${Date.now()}`,
      label: customLabel ?? `v${nextNum} · Manual Snapshot`,
      body: bodyToSave,
      createdAt: nowIso,
    };
    const updated: ContentDraftRecord = {
      ...activeDraft,
      title: title.trim() || activeDraft.title,
      format,
      targetLanguage,
      brief,
      brandVoice,
      versions: [...activeDraft.versions, newVersion],
      activeVersionId: newVersion.id,
      updatedAt: nowIso,
    };
    await upsertContentDraft(updated);
    setEditorBody(bodyToSave);
    setStatusMessage(`Saved ${newVersion.label}.`);
  };

  const handleRunAiTransform = async (
    action: (typeof TRANSFORM_ACTIONS)[number]['id'],
  ) => {
    setErrorMessage('');
    setStatusMessage('');
    if (!entitlementCheck.allowed) {
      setErrorMessage(entitlementCheck.reason ?? 'SI Content Agent is locked.');
      return;
    }
    if (!brief.trim() && !editorBody.trim()) {
      setErrorMessage('Provide a brief or existing draft text first.');
      return;
    }

    const runId = `run-content-${Date.now()}`;
    const nowIso = new Date().toISOString();
    setBusyAction(action);

    await appendLedgerEntry({
      id: `led-chold-${Date.now()}`,
      runId,
      timestamp: nowIso,
      agentCode: 'SI-AGENT-03',
      type: 'HOLD',
      credits: 2,
      bucket: 'subscription',
      summary: `Pre-flight hold · Content ${action} (${format})`,
      bilingualPivotApplied: targetLanguage !== 'English' && settings.bilingualPivotEnabled,
      tokensSaved: 0,
    });

    try {
      const result = await requestContentGeneration({
        brief,
        currentDraft: editorBody,
        format,
        action,
        brandVoice,
        targetLanguage,
      });

      const nextNum = (activeDraft?.versions.length ?? 0) + 1;
      await handleSaveVersion(result.text, `v${nextNum} · AI ${action}`);
      await incrementUsage({ contentCreditsUsed: 1 });
      await appendLedgerEntry({
        id: `led-csettle-${Date.now()}`,
        runId,
        timestamp: new Date().toISOString(),
        agentCode: 'SI-AGENT-03',
        type: 'SETTLE',
        credits: 2,
        bucket: 'subscription',
        summary: `Settled · Content ${action} (${result.model})`,
        bilingualPivotApplied: targetLanguage !== 'English' && settings.bilingualPivotEnabled,
        tokensSaved: targetLanguage !== 'English' ? 54 : 0,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Content generation failed.';
      await appendLedgerEntry({
        id: `led-crel-${Date.now()}`,
        runId,
        timestamp: new Date().toISOString(),
        agentCode: 'SI-AGENT-03',
        type: 'RELEASE',
        credits: 2,
        bucket: 'subscription',
        summary: `Released hold · ${message.slice(0, 60)}`,
        bilingualPivotApplied: false,
        tokensSaved: 0,
      });
      setErrorMessage(`${message} (Held credits released.)`);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = (ext: 'md' | 'txt') => {
    const blob = new Blob([editorBody], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(title || 'hamoodi-draft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const comparedVersion = activeDraft?.versions.find((v) => v.id === compareVersionId) ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-5">
      {!entitlementCheck.allowed && (
        <EntitlementLockNotice
          agentCode="SI-AGENT-03"
          agentName="SI Content Agent"
          reason={entitlementCheck.reason ?? 'Locked on active plan.'}
        />
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Rail: Draft List + Brand Voice Rules */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] text-amber-300">SI-AGENT-03 · কনটেন্ট এজেন্ট</p>
                <h1 className="text-sm font-semibold text-slate-100">Content Drafts</h1>
              </div>
              <button
                type="button"
                onClick={() => void handleCreateDraft()}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-400/20"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New</span>
              </button>
            </div>

            <div className="mt-3 space-y-1.5 max-h-52 overflow-y-auto">
              {drafts.map((draft) => (
                <div
                  key={draft.id}
                  className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs ${
                    activeDraft?.id === draft.id
                      ? 'border-amber-400/50 bg-amber-400/10 text-amber-100'
                      : 'border-slate-800 bg-[#050d18] text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedDraftId(draft.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="truncate font-medium">{draft.title}</div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {draft.format} · {draft.versions.length} versions
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteContentDraft(draft.id)}
                    aria-label={`Delete draft ${draft.title}`}
                    className="rounded p-1 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Brief & Brand Voice Governance */}
          <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="content-format-select" className="block text-[11px] text-slate-400">
                  Format
                </label>
                <select
                  id="content-format-select"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ContentDraftRecord['format'])}
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                >
                  {CONTENT_FORMATS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="content-lang-select" className="block text-[11px] text-slate-400">
                  Target Language
                </label>
                <select
                  id="content-lang-select"
                  value={targetLanguage}
                  onChange={(e) =>
                    setTargetLanguage(e.target.value as ContentDraftRecord['targetLanguage'])
                  }
                  className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-2 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                >
                  <option value="Bilingual">Bilingual (BN+EN)</option>
                  <option value="English">English</option>
                  <option value="Bangla">বাংলা (Bangla)</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="content-brief-input" className="block text-[11px] text-slate-400">
                Content Brief
              </label>
              <textarea
                id="content-brief-input"
                rows={4}
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] p-2.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="brand-voice-input" className="block text-[11px] text-slate-400">
                Brand Voice & Style Rules
              </label>
              <textarea
                id="brand-voice-input"
                rows={3}
                value={brandVoice}
                onChange={(e) => setBrandVoice(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] p-2.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="border-t border-slate-800 pt-2.5 text-[11px] text-slate-400 space-y-1">
              <p className="font-mono tabular-nums">
                Quota: {settings.usage.contentCreditsUsed}/{entitlements.limits.contentCredits} content credits
              </p>
              <p>Scope boundary: No direct social publishing, guaranteed SEO claims, or video production.</p>
            </div>
          </div>
        </aside>

        {/* Main Editor, Version Compare & Export */}
        <section className="lg:col-span-8 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="draft-title-input" className="sr-only">
                Draft Title
              </label>
              <input
                id="draft-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-base font-semibold text-slate-100 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleSaveVersion()}
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Version</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-400/50"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>.md</span>
              </button>
              <button
                type="button"
                onClick={() => handleExport('txt')}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-200 hover:border-amber-400/50"
              >
                <span>.txt</span>
              </button>
            </div>
          </div>

          {/* One-Click AI Transformation Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {TRANSFORM_ACTIONS.map((act) => (
              <button
                key={act.id}
                type="button"
                disabled={!entitlementCheck.allowed || Boolean(busyAction)}
                onClick={() => void handleRunAiTransform(act.id)}
                className="inline-flex items-center gap-1 rounded border border-slate-700/90 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-200 transition-colors hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-40"
              >
                <Sparkles className="h-3 w-3 text-amber-300" aria-hidden="true" />
                <span>{busyAction === act.id ? 'Working…' : act.label}</span>
              </button>
            ))}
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

          {/* Version History & Comparison Bar */}
          {activeDraft && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#050d18] px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-400">Versions:</span>
                {activeDraft.versions.map((ver) => (
                  <button
                    key={ver.id}
                    type="button"
                    onClick={() => {
                      setEditorBody(ver.body);
                      setStatusMessage(`Loaded ${ver.label}`);
                    }}
                    className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-200 hover:border-amber-400/60"
                  >
                    {ver.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {activeDraft.versions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCompareVersionId((prev) =>
                        prev ? null : activeDraft.versions[0].id,
                      )
                    }
                    className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] ${
                      compareVersionId
                        ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                        : 'border-slate-700 text-slate-300'
                    }`}
                  >
                    <Columns2 className="h-3 w-3" aria-hidden="true" />
                    <span>{compareVersionId ? 'Close Compare' : 'Compare v1'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setPreviewMode((prev) => (prev === 'edit' ? 'preview' : 'edit'))
                  }
                  className="rounded border border-slate-700 px-2 py-0.5 text-[11px] text-slate-300 hover:text-slate-100"
                >
                  {previewMode === 'edit' ? 'Markdown Preview' : 'Edit Source'}
                </button>
              </div>
            </div>
          )}

          {/* Editor / Side-by-Side Comparison */}
          <div className={`grid gap-4 ${comparedVersion ? 'md:grid-cols-2' : 'grid-cols-1'}`}>
            <div>
              {comparedVersion && (
                <p className="mb-1.5 font-mono text-[11px] text-amber-300">
                  Active Working Copy
                </p>
              )}
              {previewMode === 'edit' ? (
                <textarea
                  aria-label="Content draft editor"
                  rows={16}
                  value={editorBody}
                  onChange={(e) => setEditorBody(e.target.value)}
                  className="w-full rounded-lg border border-slate-700/80 bg-[#050d18] p-4 font-mono text-xs leading-relaxed text-slate-100 focus:border-amber-400 focus:outline-none"
                />
              ) : (
                <div className="si-markdown min-h-[340px] rounded-lg border border-slate-700/80 bg-[#050d18] p-5 text-sm">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{editorBody}</ReactMarkdown>
                </div>
              )}
            </div>

            {comparedVersion && (
              <div>
                <p className="mb-1.5 font-mono text-[11px] text-slate-400">
                  Baseline · {comparedVersion.label}
                </p>
                <div className="min-h-[340px] rounded-lg border border-slate-800 bg-[#040a12] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-400">
                  {comparedVersion.body}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
