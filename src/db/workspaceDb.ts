import Dexie, { type EntityTable } from 'dexie';
import type { AddOnId, PlanId } from '../domain/catalog';
import type { KnowledgeNote } from '../domain/brainGraph';
import type { LedgerEntry, RoutingNode } from '../domain/ledger';
import type { WorkflowDefinition, WorkflowRunState } from '../domain/workflowEngine';

export interface WorkspaceProject {
  id: string;
  name: string;
  banglaTag: string;
  description: string;
  instructions: string;
  milestones: Array<{
    id: string;
    title: string;
    ownerAgent: 'SI-AGENT-01' | 'SI-AGENT-02' | 'SI-AGENT-03' | 'AUTOMATION';
    status: 'done' | 'in_progress' | 'planned';
    dueLabel: string;
  }>;
  updatedAt: string;
}

export interface ChatMessageRecord {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: string[];
  modelUsed?: string;
  tokensSaved?: number;
  createdAt: string;
}

export interface ConversationThread {
  id: string;
  projectId: string;
  title: string;
  instructions: string;
  messages: ChatMessageRecord[];
  updatedAt: string;
}

export interface VoiceSessionRecord {
  id: string;
  projectId: string;
  title: string;
  language: 'bn-BD' | 'en-US';
  durationSec: number;
  transcript: string;
  retentionDays: 7 | 30 | 90;
  handoffBrief?: string;
  createdAt: string;
}

export interface ContentVersionRecord {
  id: string;
  label: string;
  body: string;
  createdAt: string;
}

export interface ContentDraftRecord {
  id: string;
  projectId: string;
  title: string;
  format: 'Blog Post' | 'Social Caption' | 'Video Script' | 'Newsletter' | 'Web Copy';
  targetLanguage: 'English' | 'Bangla' | 'Bilingual';
  brief: string;
  brandVoice: string;
  versions: ContentVersionRecord[];
  activeVersionId: string;
  updatedAt: string;
}

export interface WorkspaceFileRecord {
  id: string;
  projectId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  content: string;
  kind: 'uploaded' | 'artifact';
  createdAt: string;
}

export interface WorkspaceSettingsRecord {
  id: 'singleton';
  activeProjectId: string;
  activePlanId: PlanId;
  activeAddOns: Partial<Record<AddOnId, number>>;
  routingNode: RoutingNode;
  bilingualPivotEnabled: boolean;
  maxCreditsPerRun: number;
  pdpaTelemetryOptOut: boolean;
  voiceRetentionDays: 7 | 30 | 90;
  usage: {
    standardRepliesUsed: number;
    voiceMinutesUsed: number;
    contentCreditsUsed: number;
    automationStepsUsed: number;
  };
}

class HamoodiWorkspaceDB extends Dexie {
  projects!: EntityTable<WorkspaceProject, 'id'>;
  threads!: EntityTable<ConversationThread, 'id'>;
  voiceSessions!: EntityTable<VoiceSessionRecord, 'id'>;
  contentDrafts!: EntityTable<ContentDraftRecord, 'id'>;
  files!: EntityTable<WorkspaceFileRecord, 'id'>;
  notes!: EntityTable<KnowledgeNote, 'id'>;
  workflows!: EntityTable<WorkflowDefinition, 'id'>;
  workflowRuns!: EntityTable<WorkflowRunState, 'id'>;
  ledger!: EntityTable<LedgerEntry, 'id'>;
  settings!: EntityTable<WorkspaceSettingsRecord, 'id'>;

  constructor() {
    super('HamoodiSIWorkspaceDB_v3');
    this.version(1).stores({
      projects: 'id, updatedAt',
      threads: 'id, projectId, updatedAt',
      voiceSessions: 'id, projectId, createdAt',
      contentDrafts: 'id, projectId, updatedAt',
      files: 'id, projectId, kind, createdAt',
      notes: 'id, projectId, updatedAt',
      workflows: 'id, enabled, createdAt',
      workflowRuns: 'id, workflowId, status, startedAt',
      ledger: 'id, runId, agentCode, type, timestamp',
      settings: 'id',
    });
  }
}

export const db = new HamoodiWorkspaceDB();

export const SEED_PROJECTS: WorkspaceProject[] = [
  {
    id: 'proj-dhaka-launch',
    name: 'HAMOODI SI v3.0 Launch',
    banglaTag: 'ঢাকা ও গ্লোবাল লঞ্চ',
    description:
      'Commercial launch preparation for the 03 Specialist AI Agents, 20 shared workspace capabilities, and BDT Launch-at-One-Third review.',
    instructions:
      'Cite attached catalog and pricing specs accurately. Keep tone authoritative, grounded, and bilingual-ready (Bangla + English). Never promise excluded telephony or CRM features.',
    milestones: [
      {
        id: 'm1',
        title: 'Lock 03 Specialist Agent Boundaries (SI-AGENT-01/02/03)',
        ownerAgent: 'SI-AGENT-01',
        status: 'done',
        dueLabel: 'Gate 03 · Verified',
      },
      {
        id: 'm2',
        title: 'Approve BDT v3.0 Launch-at-One-Third Pricing Schedule',
        ownerAgent: 'SI-AGENT-01',
        status: 'in_progress',
        dueLabel: 'Gate 02 · Owner Review',
      },
      {
        id: 'm3',
        title: 'Record Bangla + English Founder Voice Brief',
        ownerAgent: 'SI-AGENT-02',
        status: 'done',
        dueLabel: '45 min quota active',
      },
      {
        id: 'm4',
        title: 'Publish Bilingual Announcement Kit & Brand Copy',
        ownerAgent: 'SI-AGENT-03',
        status: 'in_progress',
        dueLabel: 'Version 2 in review',
      },
      {
        id: 'm5',
        title: 'Verify Human Approval Gates across 5 Official Workflows',
        ownerAgent: 'AUTOMATION',
        status: 'in_progress',
        dueLabel: 'কামের Flow · A07',
      },
    ],
    updatedAt: '2026-03-14T09:00:00.000Z',
  },
  {
    id: 'proj-enterprise-dhaka',
    name: 'Dhaka FinTech Operations',
    banglaTag: 'এন্টারপ্রাইজ রিসার্চ',
    description:
      'Internal policy synthesis, Bangla/English client communications, and PDPA 2026 governance memos for Bangladesh operations.',
    instructions:
      'Prioritize Bangladesh ITES 5% VAT clarity, PDPA 2026 retention transparency, and concise executive summaries.',
    milestones: [
      {
        id: 'm6',
        title: 'Audit PDPA 2026 Data Export & Right to Erasure Checklist',
        ownerAgent: 'SI-AGENT-01',
        status: 'done',
        dueLabel: 'W12 Ready',
      },
      {
        id: 'm7',
        title: 'Translate Merchant Onboarding Guide to Natural Bangla',
        ownerAgent: 'SI-AGENT-03',
        status: 'planned',
        dueLabel: 'Pending Brief',
      },
    ],
    updatedAt: '2026-03-12T14:30:00.000Z',
  },
];

export const SEED_FILES: WorkspaceFileRecord[] = [
  {
    id: 'file-catalog-v3',
    projectId: 'proj-dhaka-launch',
    name: 'HAMOODI_SI_Official_Catalog_v3.md',
    mimeType: 'text/markdown',
    sizeBytes: 1840,
    kind: 'uploaded',
    createdAt: '2026-03-10T08:00:00.000Z',
    content: `# HAMOODI SI Official Catalog Review v3.0
- 03 Sellable Specialist Agents: SI Conversation (SI-AGENT-01), SI Voice (SI-AGENT-02), SI Content (SI-AGENT-03).
- 12 Shared Workspace Capabilities (W01-W12): Command Composer, Projects, Work Graph, Files, Second Brain (Synthetic ঘিলু), Run Timeline, Handoffs, Search, Human Approvals, Team Spaces, Usage Transparency, Privacy Controls.
- 08 Automation Studio Capabilities (A01-A08): Shared কামের Flow platform capability (not a 4th agent).
- 17 Future Workbenches (T01-T17): Explicitly labeled Expansion or Research Roadmap.
- Scope Exclusions: No telephony/VoIP, no CRM pipelines, no unified social inbox, no live payment processing claims.`,
  },
  {
    id: 'file-pricing-v3',
    projectId: 'proj-dhaka-launch',
    name: 'HAMOODI_SI_BDT_Pricing_v3.csv',
    mimeType: 'text/csv',
    sizeBytes: 960,
    kind: 'uploaded',
    createdAt: '2026-03-10T08:15:00.000Z',
    content: `Plan,Regular_BDT,Launch_BDT,Seats,Replies,Voice_Min,Content_Credits,Automation_Steps,Flows
SI Conversation,2400,800,1,750,0,0,100,2
SI Voice,3600,1200,1,0,45,0,100,2
SI Content,2400,800,1,0,0,120,100,2
SI Complete,6000,2000,2,750,45,120,500,10
SI Complete Team,12000,4000,5,2000,120,300,1500,25`,
  },
  {
    id: 'file-pdpa-brief',
    projectId: 'proj-enterprise-dhaka',
    name: 'PDPA_2026_Governance_Notes.md',
    mimeType: 'text/markdown',
    sizeBytes: 720,
    kind: 'artifact',
    createdAt: '2026-03-12T11:00:00.000Z',
    content: `# PDPA 2026 & Double-Entry Ledger Governance
- Explicit user consent before voice retention or Second Brain memory ingestion.
- Full workspace JSON export and immediate Right to Erasure controls.
- Double-Entry Credit Ledger records HOLD before execution and SETTLE or RELEASE upon completion.
- Bangladesh ITES 5% VAT itemized clearly for Mushak 6.3 review.`,
  },
];

export const SEED_NOTES: KnowledgeNote[] = [
  {
    id: 'note-bilingual-pivot',
    projectId: 'proj-dhaka-launch',
    title: 'Bilingual Pivot',
    body: 'Naive Bangla UTF-8 prompts incur a ~3.5x token tax. Our Bilingual Pivot Pattern normalizes reasoning in compact English before rendering natural Bangla output, lowering overhead to ~1.45x. Connected to [[Dhaka Launch Plan]] and [[Double-Entry Ledger]].',
    tags: ['architecture', 'bangla-ai'],
    updatedAt: '2026-03-13T10:15:00.000Z',
  },
  {
    id: 'note-dhaka-launch',
    projectId: 'proj-dhaka-launch',
    title: 'Dhaka Launch Plan',
    body: 'Launch at one-third BDT pricing across 5 tiers (SI Conversation ৳800, SI Voice ৳1,200, SI Content ৳800, SI Complete ৳2,000, SI Complete Team ৳4,000). Governed by [[Owner Approval Gates]] and [[Bilingual Pivot]].',
    tags: ['pricing', 'v3.0'],
    updatedAt: '2026-03-13T11:00:00.000Z',
  },
  {
    id: 'note-ledger',
    projectId: 'proj-dhaka-launch',
    title: 'Double-Entry Ledger',
    body: 'Every agent run posts an immutable HOLD before calling inference, then SETTLE for exact usage or RELEASE on abort/error. Enforces Runaway Circuit Breaker cap alongside [[PDPA 2026]].',
    tags: ['finance', 'governance'],
    updatedAt: '2026-03-13T12:20:00.000Z',
  },
  {
    id: 'note-approval-gates',
    projectId: 'proj-dhaka-launch',
    title: 'Owner Approval Gates',
    body: 'Four commercial sign-off gates: Identity, Pricing (BDT v3.0), Product Scope (03 Agents + 20 Capabilities), and Readiness. Links to [[PDPA 2026]] and [[Dhaka Launch Plan]].',
    tags: ['governance', 'catalog'],
    updatedAt: '2026-03-13T13:05:00.000Z',
  },
  {
    id: 'note-pdpa',
    projectId: 'proj-enterprise-dhaka',
    title: 'PDPA 2026',
    body: 'User-controlled Second Brain memory (Synthetic ঘিলু) with transparent edit/delete controls, 1-click JSON export, and Right to Erasure purge. References [[Double-Entry Ledger]].',
    tags: ['privacy', 'compliance'],
    updatedAt: '2026-03-13T14:00:00.000Z',
  },
];

export const SEED_THREADS: ConversationThread[] = [
  {
    id: 'thread-v3-architecture',
    projectId: 'proj-dhaka-launch',
    title: 'v3.0 Launch Scope & BDT Pricing Summary',
    instructions: 'Ground answers in HAMOODI_SI_Official_Catalog_v3.md and HAMOODI_SI_BDT_Pricing_v3.csv.',
    updatedAt: '2026-03-14T08:45:00.000Z',
    messages: [
      {
        id: 'msg-1',
        role: 'user',
        content:
          'Summarize the exact boundaries between our 3 launch specialist agents and the Automation Studio so stakeholders do not confuse কামের Flow with a 4th paid agent.',
        createdAt: '2026-03-14T08:40:00.000Z',
      },
      {
        id: 'msg-2',
        role: 'assistant',
        content: `### HAMOODI SI v3.0 Specialist Boundaries

Based on **[Source: HAMOODI_SI_Official_Catalog_v3.md]** and **[Source: HAMOODI_SI_BDT_Pricing_v3.csv]**:

1. **SI Conversation Agent (\`SI-AGENT-01\`)** — Launch **৳800/mo** (Regular ৳2,400): Contextual multi-turn reasoning, file-grounded Q&A with citations, and exportable briefs. *Excludes CRM pipelines, lead scoring, and external customer web chat.*
2. **SI Voice Agent (\`SI-AGENT-02\`)** — Launch **৳1,200/mo** (Regular ৳3,600): Browser/app mic sessions, Bangla/English transcripts, spoken playback, and structured brief handoffs. *Excludes PSTN phone calls, business phone numbers, and VoIP routing.*
3. **SI Content Agent (\`SI-AGENT-03\`)** — Launch **৳800/mo** (Regular ৳2,400): Brief-to-outline-to-draft studio governed by Brand Voice rules, version comparison, and bilingual translation. *Excludes direct third-party social publishing or guaranteed SEO claims.*

> **কামের Flow (SI Automation Studio, A01–A08)** is a **shared workspace capability** included in every plan (100–1,500 steps/month), never sold as a 4th agent. It orchestrates only the specialist agents unlocked by the active plan and enforces Human Approval Gates (\`W09\`).`,
        citations: ['HAMOODI_SI_Official_Catalog_v3.md', 'HAMOODI_SI_BDT_Pricing_v3.csv'],
        modelUsed: 'gemini-4-hydrogen',
        tokensSaved: 68,
        createdAt: '2026-03-14T08:41:00.000Z',
      },
    ],
  },
];

export const SEED_VOICE_SESSIONS: VoiceSessionRecord[] = [
  {
    id: 'voice-founder-brief',
    projectId: 'proj-dhaka-launch',
    title: 'Founder Bilingual Launch Memo (Dhaka)',
    language: 'bn-BD',
    durationSec: 84,
    retentionDays: 30,
    transcript:
      'আমরা বাংলাদেশে তৈরি প্রথম Synthetic Agentic Intelligence Workspace বানাচ্ছি। Launch at one-third pricing model দিয়ে SI Complete ৳2,000 এবং single agents ৳800 থেকে শুরু হচ্ছে। প্রতিটি workflow-এ Human Approval Gate থাকবে যাতে কোনো unapproved action না যায়।',
    handoffBrief:
      'Executive Brief: Position HAMOODI SI as the first Bangladesh-built Synthetic Agentic Intelligence Workspace featuring Launch-at-One-Third BDT pricing (৳800–৳4,000) and mandatory Human Approval Gates.',
    createdAt: '2026-03-13T16:20:00.000Z',
  },
];

export const SEED_CONTENT_DRAFTS: ContentDraftRecord[] = [
  {
    id: 'draft-launch-announcement',
    projectId: 'proj-dhaka-launch',
    title: 'HAMOODI SI v3.0 Launch Note (Bilingual)',
    format: 'Blog Post',
    targetLanguage: 'Bilingual',
    brief:
      'Introduce HAMOODI SI Workspace made in Bangladesh, built for the world. Highlight the 3 specialist agents, কামের Flow automation with Human Approval Gates, Synthetic ঘিলু Second Brain, and indicative Launch-at-One-Third BDT pricing.',
    brandVoice:
      'Confident, engineering-led, zero hype. Grounded in concrete capabilities and transparent governance. Blend crisp English precision with natural Bangla cultural idioms where appropriate.',
    activeVersionId: 'ver-2',
    updatedAt: '2026-03-14T07:30:00.000Z',
    versions: [
      {
        id: 'ver-1',
        label: 'v1 · Initial Outline',
        createdAt: '2026-03-13T18:00:00.000Z',
        body: `# HAMOODI SI Workspace — Draft Outline\n\n1. Why Bangladesh deserves a sovereign, disciplined AI workspace\n2. Three Specialist Agents: SI Conversation, SI Voice, SI Content\n3. Shared কামের Flow Automations with Human Approval Gates\n4. Transparent BDT Pricing (Indicative Launch at One-Third)`,
      },
      {
        id: 'ver-2',
        label: 'v2 · Brand-Reviewed Draft',
        createdAt: '2026-03-14T07:30:00.000Z',
        body: `# Built in Bangladesh. Engineered for the World.\n\n**HAMOODI SI Workspace** brings three focused specialist agents—**SI Conversation**, **SI Voice**, and **SI Content**—into a single governed workspace powered by **Synthetic ঘিলু** (Second Brain) and **কামের Flow** (SI Automation Studio).\n\n### Why Governance Matters\n- **Bilingual Pivot Architecture**: Cuts Bangla token overhead so local teams work naturally in বাংলা and English without paying a 3.5× penalty.\n- **Human Approval Gates (W09)**: Every multi-step automation pauses cleanly for human sign-off before finalizing deliverables.\n- **Double-Entry Credit Ledger (W11)**: Clear pre-flight holds, exact settlement, and automatic release on abort.\n\n*Indicative launch pricing starts at ৳800/month per specialist or ৳2,000/month for SI Complete (Owner Approval Pending).*`,
      },
    ],
  },
];

export const SEED_WORKFLOWS: WorkflowDefinition[] = [
  {
    id: 'wf-doc-clarity',
    name: 'Document → Clarity',
    banglaSubtitle: 'ডকুমেন্ট থেকে স্পষ্ট সিদ্ধান্ত',
    patternTag: 'Official Pattern 01',
    description: 'Ingest an uploaded workspace file, extract risks & citations via SI Conversation, pause for human check, and file an executive memo.',
    trigger: 'on_upload',
    enabled: true,
    createdAt: '2026-03-10T09:00:00.000Z',
    steps: [
      {
        id: 'dc-1',
        title: 'Ground & Extract Key Clauses',
        agentCode: 'SI-AGENT-01',
        instruction: 'Parse active project files and list structured findings with citations.',
        requiresApproval: false,
      },
      {
        id: 'dc-2',
        title: 'Human Review of Findings',
        agentCode: 'WORKSPACE',
        instruction: 'Verify extracted figures and confirm scope boundaries before publishing to Artifact Library.',
        requiresApproval: true,
      },
      {
        id: 'dc-3',
        title: 'Archive Clarity Memo',
        agentCode: 'WORKSPACE',
        instruction: 'Store approved Markdown memo in Files & Artifact Library (W04).',
        requiresApproval: false,
      },
    ],
  },
  {
    id: 'wf-voice-article',
    name: 'Voice → Article',
    banglaSubtitle: 'ভয়েস নোট থেকে ব্র্যান্ড আর্টিকেল',
    patternTag: 'Official Pattern 02',
    description: 'Turn a Bangla/English voice session transcript into a structured brief, pause for editorial approval, and generate a brand-aligned draft.',
    trigger: 'manual',
    enabled: true,
    createdAt: '2026-03-10T09:05:00.000Z',
    steps: [
      {
        id: 'va-1',
        title: 'Normalize Bilingual Voice Transcript',
        agentCode: 'SI-AGENT-02',
        instruction: 'Clean speech transcript and extract core thesis & key points.',
        requiresApproval: false,
      },
      {
        id: 'va-2',
        title: 'Human Editorial Approval Gate',
        agentCode: 'SI-AGENT-03',
        instruction: 'Confirm article outline and brand voice tone rules before full draft generation.',
        requiresApproval: true,
      },
      {
        id: 'va-3',
        title: 'Save Versioned Draft Artifact',
        agentCode: 'WORKSPACE',
        instruction: 'Commit final article artifact to project workspace.',
        requiresApproval: false,
      },
    ],
  },
  {
    id: 'wf-conversation-content',
    name: 'Conversation → Content',
    banglaSubtitle: 'আলোচনা থেকে কনটেন্ট প্যাকেজ',
    patternTag: 'Official Pattern 03',
    description: 'Promote a high-signal SI Conversation thread into a formatted newsletter or web copy draft inside SI Content Studio.',
    trigger: 'manual',
    enabled: true,
    createdAt: '2026-03-10T09:10:00.000Z',
    steps: [
      {
        id: 'cc-1',
        title: 'Distill Thread Takeaways',
        agentCode: 'SI-AGENT-01',
        instruction: 'Extract cited answers and executive bullets from active thread.',
        requiresApproval: false,
      },
      {
        id: 'cc-2',
        title: 'Approve Content Angle',
        agentCode: 'SI-AGENT-03',
        instruction: 'Pause for human approval on target audience and language.',
        requiresApproval: true,
      },
      {
        id: 'cc-3',
        title: 'Generate Multi-Format Copy',
        agentCode: 'SI-AGENT-03',
        instruction: 'Produce newsletter and social caption derivatives.',
        requiresApproval: false,
      },
    ],
  },
  {
    id: 'wf-weekly-recap',
    name: 'Weekly Project Recap',
    banglaSubtitle: 'সাপ্তাহিক প্রজেক্ট রিক্যাপ',
    patternTag: 'Official Pattern 04',
    description: 'Compile milestone progress, recent Second Brain notes, and ledger spend into a weekly stakeholder update.',
    trigger: 'weekly_schedule',
    enabled: true,
    createdAt: '2026-03-10T09:15:00.000Z',
    steps: [
      {
        id: 'wr-1',
        title: 'Collect Milestones & Brain Notes',
        agentCode: 'WORKSPACE',
        instruction: 'Aggregate project milestones (W03) and updated Synthetic ঘিলু notes.',
        requiresApproval: false,
      },
      {
        id: 'wr-2',
        title: 'Synthesize Weekly Brief',
        agentCode: 'SI-AGENT-01',
        instruction: 'Draft concise weekly progress & blockers summary.',
        requiresApproval: false,
      },
      {
        id: 'wr-3',
        title: 'Human Sign-Off Before Export',
        agentCode: 'WORKSPACE',
        instruction: 'Review weekly recap artifact prior to saving.',
        requiresApproval: true,
      },
    ],
  },
  {
    id: 'wf-brand-rewrite',
    name: 'Brand Rewrite',
    banglaSubtitle: 'ব্র্যান্ড ভয়েস রি-রাইট',
    patternTag: 'Official Pattern 05',
    description: 'Audit an existing draft against HAMOODI SI Brand Voice rules, remove hype, and produce a bilingual-ready revision.',
    trigger: 'manual',
    enabled: true,
    createdAt: '2026-03-10T09:20:00.000Z',
    steps: [
      {
        id: 'br-1',
        title: 'Inspect Tone & Scope Compliance',
        agentCode: 'SI-AGENT-03',
        instruction: 'Check copy against brand voice rules and v3.0 catalog boundaries.',
        requiresApproval: false,
      },
      {
        id: 'br-2',
        title: 'Approve Rewritten Copy',
        agentCode: 'SI-AGENT-03',
        instruction: 'Confirm revised version before committing to Artifact Library.',
        requiresApproval: true,
      },
    ],
  },
];

export const SEED_LEDGER: LedgerEntry[] = [
  {
    id: 'led-1',
    runId: 'run-seed-01',
    timestamp: '2026-03-14T08:40:00.000Z',
    agentCode: 'SI-AGENT-01',
    type: 'HOLD',
    credits: 3,
    bucket: 'subscription',
    summary: 'Pre-flight hold · v3.0 Launch Scope Q&A',
    bilingualPivotApplied: true,
    tokensSaved: 0,
  },
  {
    id: 'led-2',
    runId: 'run-seed-01',
    timestamp: '2026-03-14T08:40:03.000Z',
    agentCode: 'SI-AGENT-01',
    type: 'SETTLE',
    credits: 2,
    bucket: 'subscription',
    summary: 'Settled · Grounded synthesis with 2 file citations',
    bilingualPivotApplied: true,
    tokensSaved: 68,
  },
  {
    id: 'led-3',
    runId: 'run-seed-02',
    timestamp: '2026-03-13T16:20:00.000Z',
    agentCode: 'SI-AGENT-02',
    type: 'HOLD',
    credits: 2,
    bucket: 'subscription',
    summary: 'Pre-flight hold · Founder Bangla Voice Brief',
    bilingualPivotApplied: true,
    tokensSaved: 0,
  },
  {
    id: 'led-4',
    runId: 'run-seed-02',
    timestamp: '2026-03-13T16:21:24.000Z',
    agentCode: 'SI-AGENT-02',
    type: 'SETTLE',
    credits: 2,
    bucket: 'subscription',
    summary: 'Settled · 84s bn-BD transcript + handoff brief',
    bilingualPivotApplied: true,
    tokensSaved: 114,
  },
];

export const DEFAULT_SETTINGS: WorkspaceSettingsRecord = {
  id: 'singleton',
  activeProjectId: 'proj-dhaka-launch',
  activePlanId: 'si-complete',
  activeAddOns: {},
  routingNode: 'standard',
  bilingualPivotEnabled: true,
  maxCreditsPerRun: 15,
  pdpaTelemetryOptOut: true,
  voiceRetentionDays: 30,
  usage: {
    standardRepliesUsed: 14,
    voiceMinutesUsed: 3,
    contentCreditsUsed: 6,
    automationStepsUsed: 8,
  },
};

export async function ensureSeededDatabase(): Promise<void> {
  const existingSettings = await db.settings.get('singleton');
  if (existingSettings) return;

  await db.transaction(
    'rw',
    [
      db.projects,
      db.files,
      db.notes,
      db.threads,
      db.voiceSessions,
      db.contentDrafts,
      db.workflows,
      db.ledger,
      db.settings,
    ],
    async () => {
      await db.projects.bulkPut(SEED_PROJECTS);
      await db.files.bulkPut(SEED_FILES);
      await db.notes.bulkPut(SEED_NOTES);
      await db.threads.bulkPut(SEED_THREADS);
      await db.voiceSessions.bulkPut(SEED_VOICE_SESSIONS);
      await db.contentDrafts.bulkPut(SEED_CONTENT_DRAFTS);
      await db.workflows.bulkPut(SEED_WORKFLOWS);
      await db.ledger.bulkPut(SEED_LEDGER);
      await db.settings.put(DEFAULT_SETTINGS);
    },
  );
}
