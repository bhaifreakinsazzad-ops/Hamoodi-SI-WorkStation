import { create } from 'zustand';
import {
  db,
  DEFAULT_SETTINGS,
  ensureSeededDatabase,
  type ContentDraftRecord,
  type ConversationThread,
  type VoiceSessionRecord,
  type WorkspaceFileRecord,
  type WorkspaceProject,
  type WorkspaceSettingsRecord,
} from '../db/workspaceDb';
import type { AddOnId, PlanId } from '../domain/catalog';
import type { KnowledgeNote } from '../domain/brainGraph';
import type { LedgerEntry } from '../domain/ledger';
import type { WorkflowDefinition, WorkflowRunState } from '../domain/workflowEngine';

export interface HandoffIntent {
  sourceAgent: 'SI-AGENT-01' | 'SI-AGENT-02' | 'SI-AGENT-03' | 'HOME';
  targetRoute: '/conversation' | '/voice' | '/content' | '/automations';
  title?: string;
  text: string;
  autoSubmit?: boolean;
}

interface WorkspaceState {
  hydrated: boolean;
  projects: WorkspaceProject[];
  threads: ConversationThread[];
  voiceSessions: VoiceSessionRecord[];
  contentDrafts: ContentDraftRecord[];
  files: WorkspaceFileRecord[];
  notes: KnowledgeNote[];
  workflows: WorkflowDefinition[];
  workflowRuns: WorkflowRunState[];
  ledger: LedgerEntry[];
  settings: WorkspaceSettingsRecord;
  pendingHandoff: HandoffIntent | null;
  aiConfigured: boolean | null;

  hydrate: () => Promise<void>;
  setAiConfigured: (configured: boolean) => void;
  setActiveProject: (projectId: string) => Promise<void>;
  createProject: (name: string, banglaTag: string, description: string, instructions: string) => Promise<WorkspaceProject>;
  toggleMilestoneStatus: (projectId: string, milestoneId: string) => Promise<void>;
  setActivePlan: (planId: PlanId) => Promise<void>;
  updateAddOnQuantity: (addOnId: AddOnId, delta: number) => Promise<void>;
  updateRoutingSettings: (patch: Partial<Pick<WorkspaceSettingsRecord, 'routingNode' | 'bilingualPivotEnabled' | 'maxCreditsPerRun' | 'pdpaTelemetryOptOut' | 'voiceRetentionDays'>>) => Promise<void>;
  incrementUsage: (delta: Partial<WorkspaceSettingsRecord['usage']>) => Promise<void>;

  upsertThread: (thread: ConversationThread) => Promise<void>;
  deleteThread: (threadId: string) => Promise<void>;

  addVoiceSession: (session: VoiceSessionRecord) => Promise<void>;
  updateVoiceSession: (session: VoiceSessionRecord) => Promise<void>;
  deleteVoiceSession: (sessionId: string) => Promise<void>;

  upsertContentDraft: (draft: ContentDraftRecord) => Promise<void>;
  deleteContentDraft: (draftId: string) => Promise<void>;

  addFile: (file: WorkspaceFileRecord) => Promise<void>;
  deleteFile: (fileId: string) => Promise<void>;

  upsertNote: (note: KnowledgeNote) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;

  upsertWorkflow: (workflow: WorkflowDefinition) => Promise<void>;
  upsertWorkflowRun: (run: WorkflowRunState) => Promise<void>;

  appendLedgerEntry: (entry: LedgerEntry) => Promise<void>;

  setPendingHandoff: (intent: HandoffIntent | null) => void;
  exportAllWorkspaceJson: () => string;
  eraseWorkspaceData: (scope: 'notes_and_voice' | 'full_reset') => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  hydrated: false,
  projects: [],
  threads: [],
  voiceSessions: [],
  contentDrafts: [],
  files: [],
  notes: [],
  workflows: [],
  workflowRuns: [],
  ledger: [],
  settings: DEFAULT_SETTINGS,
  pendingHandoff: null,
  aiConfigured: null,

  hydrate: async () => {
    await ensureSeededDatabase();
    const [
      projects,
      threads,
      voiceSessions,
      contentDrafts,
      files,
      notes,
      workflows,
      workflowRuns,
      ledger,
      settings,
    ] = await Promise.all([
      db.projects.toArray(),
      db.threads.orderBy('updatedAt').reverse().toArray(),
      db.voiceSessions.orderBy('createdAt').reverse().toArray(),
      db.contentDrafts.orderBy('updatedAt').reverse().toArray(),
      db.files.orderBy('createdAt').reverse().toArray(),
      db.notes.orderBy('updatedAt').reverse().toArray(),
      db.workflows.orderBy('createdAt').toArray(),
      db.workflowRuns.orderBy('startedAt').reverse().toArray(),
      db.ledger.orderBy('timestamp').reverse().toArray(),
      db.settings.get('singleton'),
    ]);

    set({
      hydrated: true,
      projects,
      threads,
      voiceSessions,
      contentDrafts,
      files,
      notes,
      workflows,
      workflowRuns,
      ledger,
      settings: settings ?? DEFAULT_SETTINGS,
    });
  },

  setAiConfigured: (configured) => set({ aiConfigured: configured }),

  setActiveProject: async (projectId) => {
    const nextSettings = { ...get().settings, activeProjectId: projectId };
    await db.settings.put(nextSettings);
    set({ settings: nextSettings });
  },

  createProject: async (name, banglaTag, description, instructions) => {
    const project: WorkspaceProject = {
      id: `proj-${Date.now()}`,
      name: name.trim(),
      banglaTag: banglaTag.trim() || 'নতুন প্রজেক্ট',
      description: description.trim(),
      instructions: instructions.trim(),
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: 'Define initial project brief & attach source files',
          ownerAgent: 'SI-AGENT-01',
          status: 'in_progress',
          dueLabel: 'Milestone 01',
        },
      ],
      updatedAt: new Date().toISOString(),
    };
    await db.projects.put(project);
    const nextSettings = { ...get().settings, activeProjectId: project.id };
    await db.settings.put(nextSettings);
    set((state) => ({
      projects: [project, ...state.projects],
      settings: nextSettings,
    }));
    return project;
  },

  toggleMilestoneStatus: async (projectId, milestoneId) => {
    const project = get().projects.find((p) => p.id === projectId);
    if (!project) return;
    const order: Array<'planned' | 'in_progress' | 'done'> = ['planned', 'in_progress', 'done'];
    const updated: WorkspaceProject = {
      ...project,
      milestones: project.milestones.map((m) => {
        if (m.id !== milestoneId) return m;
        const nextStatus = order[(order.indexOf(m.status) + 1) % order.length];
        return { ...m, status: nextStatus };
      }),
      updatedAt: new Date().toISOString(),
    };
    await db.projects.put(updated);
    set((state) => ({
      projects: state.projects.map((p) => (p.id === projectId ? updated : p)),
    }));
  },

  setActivePlan: async (planId) => {
    const nextSettings = { ...get().settings, activePlanId: planId };
    await db.settings.put(nextSettings);
    set({ settings: nextSettings });
  },

  updateAddOnQuantity: async (addOnId, delta) => {
    if (addOnId === 'addon-storage') return; // TBD / Not for sale
    const current = get().settings.activeAddOns[addOnId] ?? 0;
    const nextQty = Math.max(0, Math.min(10, current + delta));
    const nextAddOns = { ...get().settings.activeAddOns, [addOnId]: nextQty };
    const nextSettings = { ...get().settings, activeAddOns: nextAddOns };
    await db.settings.put(nextSettings);
    set({ settings: nextSettings });
  },

  updateRoutingSettings: async (patch) => {
    const nextSettings: WorkspaceSettingsRecord = {
      ...get().settings,
      ...patch,
    };
    await db.settings.put(nextSettings);
    set({ settings: nextSettings });
  },

  incrementUsage: async (delta) => {
    const cur = get().settings.usage;
    const nextSettings: WorkspaceSettingsRecord = {
      ...get().settings,
      usage: {
        standardRepliesUsed: cur.standardRepliesUsed + (delta.standardRepliesUsed ?? 0),
        voiceMinutesUsed: Number((cur.voiceMinutesUsed + (delta.voiceMinutesUsed ?? 0)).toFixed(1)),
        contentCreditsUsed: cur.contentCreditsUsed + (delta.contentCreditsUsed ?? 0),
        automationStepsUsed: cur.automationStepsUsed + (delta.automationStepsUsed ?? 0),
      },
    };
    await db.settings.put(nextSettings);
    set({ settings: nextSettings });
  },

  upsertThread: async (thread) => {
    await db.threads.put(thread);
    set((state) => {
      const rest = state.threads.filter((t) => t.id !== thread.id);
      return { threads: [thread, ...rest] };
    });
  },

  deleteThread: async (threadId) => {
    await db.threads.delete(threadId);
    set((state) => ({ threads: state.threads.filter((t) => t.id !== threadId) }));
  },

  addVoiceSession: async (session) => {
    await db.voiceSessions.put(session);
    set((state) => ({ voiceSessions: [session, ...state.voiceSessions] }));
  },

  updateVoiceSession: async (session) => {
    await db.voiceSessions.put(session);
    set((state) => ({
      voiceSessions: state.voiceSessions.map((v) => (v.id === session.id ? session : v)),
    }));
  },

  deleteVoiceSession: async (sessionId) => {
    await db.voiceSessions.delete(sessionId);
    set((state) => ({
      voiceSessions: state.voiceSessions.filter((v) => v.id !== sessionId),
    }));
  },

  upsertContentDraft: async (draft) => {
    await db.contentDrafts.put(draft);
    set((state) => {
      const rest = state.contentDrafts.filter((d) => d.id !== draft.id);
      return { contentDrafts: [draft, ...rest] };
    });
  },

  deleteContentDraft: async (draftId) => {
    await db.contentDrafts.delete(draftId);
    set((state) => ({
      contentDrafts: state.contentDrafts.filter((d) => d.id !== draftId),
    }));
  },

  addFile: async (file) => {
    await db.files.put(file);
    set((state) => ({ files: [file, ...state.files] }));
  },

  deleteFile: async (fileId) => {
    await db.files.delete(fileId);
    set((state) => ({ files: state.files.filter((f) => f.id !== fileId) }));
  },

  upsertNote: async (note) => {
    await db.notes.put(note);
    set((state) => {
      const rest = state.notes.filter((n) => n.id !== note.id);
      return { notes: [note, ...rest] };
    });
  },

  deleteNote: async (noteId) => {
    await db.notes.delete(noteId);
    set((state) => ({ notes: state.notes.filter((n) => n.id !== noteId) }));
  },

  upsertWorkflow: async (workflow) => {
    await db.workflows.put(workflow);
    set((state) => {
      const exists = state.workflows.some((w) => w.id === workflow.id);
      return {
        workflows: exists
          ? state.workflows.map((w) => (w.id === workflow.id ? workflow : w))
          : [workflow, ...state.workflows],
      };
    });
  },

  upsertWorkflowRun: async (run) => {
    await db.workflowRuns.put(run);
    set((state) => {
      const rest = state.workflowRuns.filter((r) => r.id !== run.id);
      return { workflowRuns: [run, ...rest] };
    });
  },

  appendLedgerEntry: async (entry) => {
    await db.ledger.put(entry);
    set((state) => ({ ledger: [entry, ...state.ledger] }));
  },

  setPendingHandoff: (intent) => set({ pendingHandoff: intent }),

  exportAllWorkspaceJson: () => {
    const state = get();
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        complianceStandard: 'PDPA 2026 · HAMOODI SI Workspace W12 Export',
        settings: state.settings,
        projects: state.projects,
        threads: state.threads,
        voiceSessions: state.voiceSessions,
        contentDrafts: state.contentDrafts,
        files: state.files,
        notes: state.notes,
        workflows: state.workflows,
        workflowRuns: state.workflowRuns,
        ledger: state.ledger,
      },
      null,
      2,
    );
  },

  eraseWorkspaceData: async (scope) => {
    if (scope === 'notes_and_voice') {
      await Promise.all([db.notes.clear(), db.voiceSessions.clear()]);
      set({ notes: [], voiceSessions: [] });
      return;
    }

    await db.delete();
    await db.open();
    await ensureSeededDatabase();
    await get().hydrate();
  },
}));
