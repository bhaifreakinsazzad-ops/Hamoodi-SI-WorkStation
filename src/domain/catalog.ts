export type AgentCode = 'SI-AGENT-01' | 'SI-AGENT-02' | 'SI-AGENT-03';

export type PlanId =
  | 'si-conversation'
  | 'si-voice'
  | 'si-content'
  | 'si-complete'
  | 'si-complete-team';

export type AddOnId =
  | 'addon-conversation'
  | 'addon-voice'
  | 'addon-content'
  | 'addon-automation'
  | 'addon-seat'
  | 'addon-storage';

export type ReleaseTrack = 'Foundation' | 'Expansion' | 'Research';

export interface SpecialistAgentSpec {
  code: AgentCode;
  name: string;
  banglaTag: string;
  tagline: string;
  route: string;
  planId: PlanId;
  regularBdt: number;
  launchBdt: number;
  monthlyAllowanceLabel: string;
  includedCapabilities: string[];
  scopeBoundary: string[];
}

export interface MonthlyPlanSpec {
  id: PlanId;
  name: string;
  audience: string;
  regularBdt: number;
  launchBdt: number;
  seats: number;
  includedAgents: AgentCode[];
  quotas: {
    standardReplies: number;
    voiceMinutes: number;
    contentCredits: number;
    automationSteps: number;
    activeFlows: number;
  };
  highlight?: boolean;
}

export interface AddOnSpec {
  id: AddOnId;
  name: string;
  unitDescription: string;
  regularBdt: number | null;
  launchBdt: number | null;
  sellable: boolean;
  statusNote?: string;
  delta: {
    standardReplies?: number;
    voiceMinutes?: number;
    contentCredits?: number;
    automationSteps?: number;
    seats?: number;
  };
}

export interface WorkspaceCapabilitySpec {
  code: string;
  name: string;
  banglaLabel?: string;
  track: ReleaseTrack;
  summary: string;
  moduleRoute: string;
}

export interface FutureWorkbenchSpec {
  code: string;
  name: string;
  track: 'Expansion' | 'Research';
  category: string;
  summary: string;
}

export interface ApprovalGateSpec {
  id: string;
  gate: string;
  title: string;
  criteria: string;
  status: 'pending_owner_review' | 'ready_for_signoff';
}

export const BRAND_ASSETS = {
  heroDisplayBanner: '/assets/aistudio/00_OFFICIAL_DISPLAY_PICTURE_UNCHANGED_8ba2cbb4.png',
  wordmarkDark: '/assets/aistudio/02_WORDMARK_DARK_1d7dc2d8.png',
  portraitAppIcon: '/assets/aistudio/04_PORTRAIT_APP_ICON_1024_4db88729.png',
} as const;

export const PRICING_DISCLAIMER =
  'OWNER APPROVAL PENDING · Indicative BDT pricing only ("Launch at one-third") · No expiry date advertised · No live payment processing claim';

export const SPECIALIST_AGENTS: SpecialistAgentSpec[] = [
  {
    code: 'SI-AGENT-01',
    name: 'SI Conversation Agent',
    banglaTag: 'কথোপকথন এজেন্ট',
    tagline: 'Contextual conversations, file-grounded Q&A with citations, and structured synthesis.',
    route: '/conversation',
    planId: 'si-conversation',
    regularBdt: 2400,
    launchBdt: 800,
    monthlyAllowanceLabel: '750 standard replies · 100 automation steps · 2 flows',
    includedCapabilities: [
      'Contextual multi-turn conversations with reusable instructions',
      'File-grounded Q&A with explicit source citations',
      'Summarize, compare, extract, explain, and organize',
      'Saved threads, project context, draft outputs & exports',
      'Run history, stop/retry controls & source transparency',
    ],
    scopeBoundary: [
      'No lead scoring or CRM pipeline management',
      'No embeddable customer-facing web chat deployment',
      'No autonomous external messaging or bulk broadcasts',
    ],
  },
  {
    code: 'SI-AGENT-02',
    name: 'SI Voice Agent',
    banglaTag: 'ভয়েস এজেন্ট',
    tagline: 'Mic-enabled browser sessions, Bangla/English transcripts, spoken playback & brief handoffs.',
    route: '/voice',
    planId: 'si-voice',
    regularBdt: 3600,
    launchBdt: 1200,
    monthlyAllowanceLabel: '45 voice minutes · 100 automation steps · 2 flows',
    includedCapabilities: [
      'Mic-enabled browser and app voice sessions',
      'Speech-to-text & searchable transcript archive',
      'Optional spoken playback where browser supports synthesis',
      'Voice-to-brief and voice-to-content handoffs',
      'Bangla (bn-BD) and English (en-US) language selection & retention controls',
    ],
    scopeBoundary: [
      'No inbound or outbound phone calls (PSTN/VoIP)',
      'No business phone numbers or IVR call routing',
      'No unattended voice telemarketing',
    ],
  },
  {
    code: 'SI-AGENT-03',
    name: 'SI Content Agent',
    banglaTag: 'কনটেন্ট এজেন্ট',
    tagline: 'Brief-to-outline-to-draft studio governed by brand voice rules, versions & bilingual translation.',
    route: '/content',
    planId: 'si-content',
    regularBdt: 2400,
    launchBdt: 800,
    monthlyAllowanceLabel: '120 content credits · 100 automation steps · 2 flows',
    includedCapabilities: [
      'Brief-to-outline-to-draft structured writing flows',
      'Brand voice, tone rules & style guidance enforcement',
      'Blogs, captions, scripts, newsletters & web copy',
      'Rewrite, shorten, expand, translate (Bangla/English) & repurpose',
      'Draft versions, side-by-side comparison & clean export',
    ],
    scopeBoundary: [
      'No direct publishing to third-party social channels',
      'No guaranteed SEO ranking claims',
      'No full image or video production under this agent',
    ],
  },
];

export const MONTHLY_PLANS: MonthlyPlanSpec[] = [
  {
    id: 'si-conversation',
    name: 'SI Conversation',
    audience: 'For solo analysts & researchers',
    regularBdt: 2400,
    launchBdt: 800,
    seats: 1,
    includedAgents: ['SI-AGENT-01'],
    quotas: {
      standardReplies: 750,
      voiceMinutes: 0,
      contentCredits: 0,
      automationSteps: 100,
      activeFlows: 2,
    },
  },
  {
    id: 'si-voice',
    name: 'SI Voice',
    audience: 'For voice thinkers & bilingual briefs',
    regularBdt: 3600,
    launchBdt: 1200,
    seats: 1,
    includedAgents: ['SI-AGENT-02'],
    quotas: {
      standardReplies: 0,
      voiceMinutes: 45,
      contentCredits: 0,
      automationSteps: 100,
      activeFlows: 2,
    },
  },
  {
    id: 'si-content',
    name: 'SI Content',
    audience: 'For writers & brand communicators',
    regularBdt: 2400,
    launchBdt: 800,
    seats: 1,
    includedAgents: ['SI-AGENT-03'],
    quotas: {
      standardReplies: 0,
      voiceMinutes: 0,
      contentCredits: 120,
      automationSteps: 100,
      activeFlows: 2,
    },
  },
  {
    id: 'si-complete',
    name: 'SI Complete',
    audience: 'For founders & full-stack builders',
    regularBdt: 6000,
    launchBdt: 2000,
    seats: 2,
    includedAgents: ['SI-AGENT-01', 'SI-AGENT-02', 'SI-AGENT-03'],
    quotas: {
      standardReplies: 750,
      voiceMinutes: 45,
      contentCredits: 120,
      automationSteps: 500,
      activeFlows: 10,
    },
    highlight: true,
  },
  {
    id: 'si-complete-team',
    name: 'SI Complete Team',
    audience: 'For scaling operations & studios',
    regularBdt: 12000,
    launchBdt: 4000,
    seats: 5,
    includedAgents: ['SI-AGENT-01', 'SI-AGENT-02', 'SI-AGENT-03'],
    quotas: {
      standardReplies: 2000,
      voiceMinutes: 120,
      contentCredits: 300,
      automationSteps: 1500,
      activeFlows: 25,
    },
  },
];

export const OPTIONAL_ADDONS: AddOnSpec[] = [
  {
    id: 'addon-conversation',
    name: 'Conversation Pack',
    unitDescription: '+500 standard replies',
    regularBdt: 1200,
    launchBdt: 400,
    sellable: true,
    delta: { standardReplies: 500 },
  },
  {
    id: 'addon-voice',
    name: 'Voice Pack',
    unitDescription: '+30 voice minutes',
    regularBdt: 2400,
    launchBdt: 800,
    sellable: true,
    delta: { voiceMinutes: 30 },
  },
  {
    id: 'addon-content',
    name: 'Content Pack',
    unitDescription: '+100 content credits',
    regularBdt: 1500,
    launchBdt: 500,
    sellable: true,
    delta: { contentCredits: 100 },
  },
  {
    id: 'addon-automation',
    name: 'Automation Pack',
    unitDescription: '+500 internal action steps',
    regularBdt: 1200,
    launchBdt: 400,
    sellable: true,
    delta: { automationSteps: 500 },
  },
  {
    id: 'addon-seat',
    name: 'Extra Team Seat',
    unitDescription: '+1 user / month',
    regularBdt: 900,
    launchBdt: 300,
    sellable: true,
    delta: { seats: 1 },
  },
  {
    id: 'addon-storage',
    name: 'Knowledge Storage Pack',
    unitDescription: 'Additional storage allowance',
    regularBdt: null,
    launchBdt: null,
    sellable: false,
    statusNote: 'TBD / Not for sale',
    delta: {},
  },
];

export const WORKSPACE_CAPABILITIES: WorkspaceCapabilitySpec[] = [
  { code: 'W01', name: 'SI Command Composer', track: 'Foundation', summary: 'Unified omnibar with Standard/Ultra advisor routing, Bilingual Pivot, files & skills.', moduleRoute: '/' },
  { code: 'W02', name: 'Projects & Workspaces', track: 'Foundation', summary: 'Isolated project contexts scoping files, threads, brand guides & runs.', moduleRoute: '/brain' },
  { code: 'W03', name: 'Work Graph & Milestones', track: 'Foundation', summary: 'Structured deliverables and milestone checkpoints tied to workspace artifacts.', moduleRoute: '/' },
  { code: 'W04', name: 'Files & Artifact Library', track: 'Foundation', summary: 'Local file ingestion, artifact versioning, citation grounding & downloads.', moduleRoute: '/brain' },
  { code: 'W05', name: 'Knowledge & Second Brain', banglaLabel: 'Synthetic ঘিলু', track: 'Foundation', summary: 'Interactive [[wikilink]] memory graph with user correction & erasure controls.', moduleRoute: '/brain' },
  { code: 'W06', name: 'Run Timeline & Progress', track: 'Foundation', summary: 'Transparent step-by-step execution trace with stop, retry & latency logs.', moduleRoute: '/conversation' },
  { code: 'W07', name: 'Agent-to-Agent Handoff', track: 'Foundation', summary: 'One-click structured transfer across Conversation, Voice, Content & Automations.', moduleRoute: '/conversation' },
  { code: 'W08', name: 'Search & History', track: 'Foundation', summary: 'Hybrid RRF search across notes, uploaded files, conversation threads & transcripts.', moduleRoute: '/brain' },
  { code: 'W09', name: 'Human Approvals', track: 'Foundation', summary: 'Mandatory human-in-the-loop gate pausing risky or multi-step outputs.', moduleRoute: '/automations' },
  { code: 'W10', name: 'Team Spaces & Sharing', track: 'Expansion', summary: 'Role-scoped collaborative workspaces for SI Complete Team seats.', moduleRoute: '/catalog' },
  { code: 'W11', name: 'Usage & Credit Transparency', track: 'Foundation', summary: 'Double-entry credit ledger (HOLD/SETTLE/RELEASE) & Runaway Circuit Breaker.', moduleRoute: '/catalog' },
  { code: 'W12', name: 'Privacy, Export & Controls', track: 'Foundation', summary: 'PDPA 2026 JSON export, retention settings & Right to Erasure controls.', moduleRoute: '/catalog' },
];

export const AUTOMATION_CAPABILITIES: WorkspaceCapabilitySpec[] = [
  { code: 'A01', name: 'SI Automations Home', banglaLabel: 'কামের Flow', track: 'Foundation', summary: 'Shared automation hub orchestrating the 3 entitled specialist agents.', moduleRoute: '/automations' },
  { code: 'A02', name: 'Prompt-to-Workflow Draft', track: 'Foundation', summary: 'Generate structured multi-step workflow drafts from natural-language goals.', moduleRoute: '/automations' },
  { code: 'A03', name: 'Visual Workflow Builder', track: 'Foundation', summary: 'Inspect, reorder, edit steps and configure human approval checkpoints.', moduleRoute: '/automations' },
  { code: 'A04', name: 'Manual & Scheduled Triggers', track: 'Foundation', summary: 'On-demand execution or cadence-labeled workspace workflow runs.', moduleRoute: '/automations' },
  { code: 'A05', name: 'Conversation / Voice / Content Steps', track: 'Foundation', summary: 'Composable specialist steps respecting active plan entitlements.', moduleRoute: '/automations' },
  { code: 'A06', name: 'Validation, Replay & Logs', track: 'Foundation', summary: 'Pre-flight DAG loop checks, deterministic replay & step artifact audit logs.', moduleRoute: '/automations' },
  { code: 'A07', name: 'Approvals & Safe Limits', track: 'Foundation', summary: 'Enforced step caps, active flow quotas & interactive human approval pauses.', moduleRoute: '/automations' },
  { code: 'A08', name: 'Connector Actions (Approved)', track: 'Expansion', summary: 'Reviewed external connectors gated behind approval policy; no unapproved side-effects.', moduleRoute: '/automations' },
];

export const FUTURE_WORKBENCHES: FutureWorkbenchSpec[] = [
  { code: 'T01', name: 'Deep Research', track: 'Expansion', category: 'Research & Synthesis', summary: 'Multi-source citation-dense research memos with contradiction detection.' },
  { code: 'T02', name: 'AI Docs', track: 'Expansion', category: 'Office Suite', summary: 'Long-form collaborative documents with structured formatting & export.' },
  { code: 'T03', name: 'AI Sheets', track: 'Expansion', category: 'Office Suite', summary: 'Formula-aware analytical tables and financial modeling workbooks.' },
  { code: 'T04', name: 'AI Slides', track: 'Expansion', category: 'Office Suite', summary: 'Executive deck composition from workspace briefs and datasets.' },
  { code: 'T05', name: 'AI Image', track: 'Expansion', category: 'Creative Studio', summary: 'Campaign and brand-consistent visual generation workspace.' },
  { code: 'T06', name: 'AI Video', track: 'Research', category: 'Creative Studio', summary: 'Storyboarded motion & video synthesis studio.' },
  { code: 'T07', name: 'Audio & Music', track: 'Research', category: 'Creative Studio', summary: 'Original soundbeds, jingles & audio post-production.' },
  { code: 'T08', name: 'Code Workbench', track: 'Expansion', category: 'Engineering', summary: 'Sandboxed code review, scaffolding & verification workspace.' },
  { code: 'T09', name: 'Design Workbench', track: 'Expansion', category: 'Creative Studio', summary: 'Layout exploration and UI token composition studio.' },
  { code: 'T10', name: 'Browser / Computer Task Mode', track: 'Research', category: 'Autonomous Runtime', summary: 'Guarded browser-assisted task execution with explicit confirmation.' },
  { code: 'T11', name: 'Skills & Templates Library', track: 'Expansion', category: 'Ecosystem', summary: 'Shareable workspace prompt templates, rubrics & domain packs.' },
  { code: 'T12', name: 'Integrations / MCP Hub', track: 'Expansion', category: 'Ecosystem', summary: 'Model Context Protocol connector registry with least-privilege scopes.' },
  { code: 'T13', name: 'Persistent Task Runner', track: 'Research', category: 'Autonomous Runtime', summary: 'Background asynchronous job execution with resumable checkpoints.' },
  { code: 'T14', name: 'Meeting Notes Studio', track: 'Expansion', category: 'Voice & Collaboration', summary: 'Action-item extraction and speaker-attributed meeting summaries.' },
  { code: 'T15', name: 'Podcast & Narrative Audio Studio', track: 'Research', category: 'Voice & Collaboration', summary: 'Multi-speaker Bangla/English narrative audio production.' },
  { code: 'T16', name: 'Short-Clip Studio', track: 'Research', category: 'Creative Studio', summary: 'Vertical highlight cutting and bilingual caption packaging.' },
  { code: 'T17', name: 'Structured Data Apps', track: 'Research', category: 'Engineering', summary: 'Schema-driven internal calculators and review apps.' },
];

export const SCOPE_EXCLUSIONS: string[] = [
  'No inbound/outbound telephony, business phone numbers, VoIP, or call routing',
  'No CRM pipelines, lead scoring, or autonomous sales outreach',
  'No unified social media inbox or automated third-party publishing',
  'No bulk marketing email/SMS broadcasts',
  'No customer-operated checkout or live payment processing claim in v3.0',
  'No unapproved external side-effects without explicit Human Approval Gate',
];

export const OWNER_APPROVAL_GATES: ApprovalGateSpec[] = [
  {
    id: 'gate-identity',
    gate: 'Gate 01 · Identity',
    title: 'Official Brand Identity & Wordmark Lock',
    criteria: 'Display Picture, Dark Wordmark, and 1024px Portrait Icon verified across light/dark surfaces.',
    status: 'ready_for_signoff',
  },
  {
    id: 'gate-pricing',
    gate: 'Gate 02 · Pricing',
    title: 'BDT v3.0 Launch-at-One-Third Schedule',
    criteria: 'All 5 monthly tiers & 5 sellable add-ons verified at exact 1/3 launch ratio; Storage Pack held at TBD.',
    status: 'pending_owner_review',
  },
  {
    id: 'gate-product',
    gate: 'Gate 03 · Product',
    title: '03 Specialist Agents & 20 Shared Capabilities',
    criteria: 'Strict boundary separation from T01–T17 Future Workbenches and excluded telephony/CRM domains.',
    status: 'ready_for_signoff',
  },
  {
    id: 'gate-readiness',
    gate: 'Gate 04 · Readiness',
    title: 'PDPA 2026, Double-Entry Ledger & Circuit Breaker',
    criteria: 'HOLD/SETTLE/RELEASE credit accuracy, Bangla Bilingual Pivot token optimization & data erasure verified.',
    status: 'ready_for_signoff',
  },
];

export function getPlanById(planId: PlanId): MonthlyPlanSpec {
  const found = MONTHLY_PLANS.find((plan) => plan.id === planId);
  return found ?? MONTHLY_PLANS[3];
}

export function formatBdt(amount: number | null): string {
  if (amount === null) return 'TBD';
  return `৳${amount.toLocaleString('en-BD')}`;
}
