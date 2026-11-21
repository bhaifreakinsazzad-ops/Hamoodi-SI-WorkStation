import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MONTHLY_PLANS,
  OPTIONAL_ADDONS,
  SPECIALIST_AGENTS,
  FUTURE_WORKBENCHES,
  WORKSPACE_CAPABILITIES,
  AUTOMATION_CAPABILITIES,
} from './catalog';
import {
  analyzeBilingualPivot,
  checkRunawayCircuitBreaker,
  computeBdtInvoice,
  computeLedgerSummary,
  type LedgerEntry,
} from './ledger';
import {
  checkAgentEntitlement,
  checkWorkflowEntitlement,
  computeEffectiveEntitlements,
} from './entitlements';
import {
  advanceWorkflowRun,
  createWorkflowRun,
  resolveApprovalGate,
  validateWorkflowDefinition,
  type WorkflowDefinition,
} from './workflowEngine';
import {
  buildBrainGraph,
  extractWikilinks,
  hybridSearchDocuments,
  type KnowledgeNote,
} from './brainGraph';

test('Catalog v3.0 preserves exact Launch-at-One-Third BDT pricing & counts', () => {
  assert.equal(SPECIALIST_AGENTS.length, 3);
  assert.equal(MONTHLY_PLANS.length, 5);
  assert.equal(OPTIONAL_ADDONS.length, 6);
  assert.equal(WORKSPACE_CAPABILITIES.length, 12);
  assert.equal(AUTOMATION_CAPABILITIES.length, 8);
  assert.equal(FUTURE_WORKBENCHES.length, 17);

  for (const plan of MONTHLY_PLANS) {
    assert.equal(plan.launchBdt * 3, plan.regularBdt, `Plan ${plan.id} must be exact 1/3 launch ratio`);
  }

  const storagePack = OPTIONAL_ADDONS.find((a) => a.id === 'addon-storage');
  assert.ok(storagePack);
  assert.equal(storagePack.sellable, false);
  assert.equal(storagePack.launchBdt, null);
  assert.equal(storagePack.statusNote, 'TBD / Not for sale');
});

test('Bilingual Pivot cuts Bangla token tax from 3.5x to 1.45x', () => {
  const banglaPrompt = 'ঢাকা থেকে গ্লোবাল মার্কেটের জন্য আমাদের কামের Flow এবং Synthetic ঘিলু রোডম্যাপ সাজিয়ে দাও।';
  const withPivot = analyzeBilingualPivot(banglaPrompt, true, 'standard');
  const withoutPivot = analyzeBilingualPivot(banglaPrompt, false, 'standard');

  assert.equal(withPivot.isBanglaHeavy, true);
  assert.ok(withPivot.tokensSaved > 0);
  assert.ok(withPivot.savingsPercent >= 50);
  assert.equal(withoutPivot.tokensSaved, 0);
  assert.ok(withPivot.pivotTokens < withoutPivot.pivotTokens);
});

test('Double-Entry Ledger tracks HOLD, SETTLE, RELEASE accurately & Circuit Breaker caps runaway spend', () => {
  const entries: LedgerEntry[] = [
    {
      id: '1',
      runId: 'run-a',
      timestamp: '2026-03-01T10:00:00Z',
      agentCode: 'SI-AGENT-01',
      type: 'HOLD',
      credits: 4,
      bucket: 'subscription',
      summary: 'Pre-flight hold',
      bilingualPivotApplied: true,
      tokensSaved: 0,
    },
    {
      id: '2',
      runId: 'run-a',
      timestamp: '2026-03-01T10:00:04Z',
      agentCode: 'SI-AGENT-01',
      type: 'SETTLE',
      credits: 3,
      bucket: 'subscription',
      summary: 'Finalized settlement',
      bilingualPivotApplied: true,
      tokensSaved: 42,
    },
    {
      id: '3',
      runId: 'run-b',
      timestamp: '2026-03-01T10:01:00Z',
      agentCode: 'SI-AGENT-03',
      type: 'HOLD',
      credits: 5,
      bucket: 'subscription',
      summary: 'Hold before failure',
      bilingualPivotApplied: false,
      tokensSaved: 0,
    },
    {
      id: '4',
      runId: 'run-b',
      timestamp: '2026-03-01T10:01:02Z',
      agentCode: 'SI-AGENT-03',
      type: 'RELEASE',
      credits: 5,
      bucket: 'subscription',
      summary: 'Released on stop',
      bilingualPivotApplied: false,
      tokensSaved: 0,
    },
    {
      id: '5',
      runId: 'run-c',
      timestamp: '2026-03-01T10:02:00Z',
      agentCode: 'AUTOMATION',
      type: 'HOLD',
      credits: 2,
      bucket: 'subscription',
      summary: 'In-flight run',
      bilingualPivotApplied: true,
      tokensSaved: 0,
    },
  ];

  const summary = computeLedgerSummary(entries);
  assert.equal(summary.activeHolds, 2);
  assert.equal(summary.totalSettled, 3);
  assert.equal(summary.totalReleased, 5);
  assert.equal(summary.totalTokensSaved, 42);
  assert.equal(summary.netCommittedCredits, 5);

  const breakerTripped = checkRunawayCircuitBreaker(25, 15);
  assert.equal(breakerTripped.allowed, false);
  assert.ok(breakerTripped.reason?.includes('Circuit Breaker'));

  const invoice = computeBdtInvoice(2000);
  assert.equal(invoice.itesVatBdt, 100);
  assert.equal(invoice.totalPayableBdt, 2100);
});

test('Entitlement engine locks single-agent plans & adds add-on quotas accurately', () => {
  const convOnly = computeEffectiveEntitlements('si-conversation', {
    'addon-conversation': 1,
    'addon-storage': 2, // Not sellable, must be ignored
  });

  assert.equal(convOnly.launchMonthlyBdt, 800 + 400);
  assert.equal(convOnly.limits.standardReplies, 750 + 500);
  assert.equal(convOnly.limits.voiceMinutes, 0);

  const voiceCheck = checkAgentEntitlement(convOnly, 'SI-AGENT-02', {
    standardRepliesUsed: 10,
    voiceMinutesUsed: 0,
    contentCreditsUsed: 0,
    automationStepsUsed: 5,
    activeFlowsCount: 1,
  });
  assert.equal(voiceCheck.allowed, false);

  const workflowCheck = checkWorkflowEntitlement(
    convOnly,
    ['SI-AGENT-02', 'SI-AGENT-03'],
    3,
    {
      standardRepliesUsed: 10,
      voiceMinutesUsed: 0,
      contentCreditsUsed: 0,
      automationStepsUsed: 5,
      activeFlowsCount: 1,
    },
  );
  assert.equal(workflowCheck.allowed, false);
});

test('Workflow engine validates DAG, pauses at Human Approval Gate, and completes on approval', () => {
  const wf: WorkflowDefinition = {
    id: 'wf-voice-article',
    name: 'Voice → Article',
    banglaSubtitle: 'ভয়েস থেকে আর্টিকেল',
    patternTag: 'Official Pattern',
    description: 'Convert a bilingual voice memo into a brand-checked article.',
    trigger: 'manual',
    enabled: true,
    createdAt: '2026-03-01T00:00:00Z',
    steps: [
      {
        id: 's1',
        title: 'Clean Voice Transcript',
        agentCode: 'SI-AGENT-02',
        instruction: 'Clean Bangla/English transcript',
        requiresApproval: false,
      },
      {
        id: 's2',
        title: 'Human Review of Outline',
        agentCode: 'SI-AGENT-03',
        instruction: 'Draft article outline for sign-off',
        requiresApproval: true,
      },
      {
        id: 's3',
        title: 'Save Artifact to Library',
        agentCode: 'WORKSPACE',
        instruction: 'Persist approved draft',
        requiresApproval: false,
      },
    ],
  };

  const validation = validateWorkflowDefinition(wf);
  assert.equal(validation.valid, true);
  assert.deepEqual(validation.requiredAgents, ['SI-AGENT-02', 'SI-AGENT-03']);

  const run0 = createWorkflowRun(wf, 'run-1', '2026-03-01T12:00:00Z');
  const paused = advanceWorkflowRun(run0, wf, '2026-03-01T12:00:01Z');
  assert.equal(paused.status, 'waiting_approval');
  assert.equal(paused.currentStepIndex, 1);
  assert.equal(paused.stepLogs[0].status, 'completed');
  assert.equal(paused.stepLogs[1].status, 'waiting_approval');

  const completed = resolveApprovalGate(paused, wf, true, '2026-03-01T12:00:05Z');
  assert.equal(completed.status, 'completed');
  assert.equal(completed.stepLogs.every((s) => s.status === 'completed'), true);

  const rejected = resolveApprovalGate(paused, wf, false, '2026-03-01T12:00:05Z');
  assert.equal(rejected.status, 'rejected');
  assert.equal(rejected.stepLogs[1].status, 'rejected');
});

test('Second Brain extracts [[wikilinks]], builds graph edges, and ranks hybrid search hits', () => {
  const notes: KnowledgeNote[] = [
    {
      id: 'n1',
      projectId: 'p1',
      title: 'Bilingual Pivot',
      body: 'Links to [[Dhaka Launch Plan]] and [[PDPA 2026]].',
      tags: ['architecture'],
      updatedAt: '2026-03-01T00:00:00Z',
    },
    {
      id: 'n2',
      projectId: 'p1',
      title: 'Dhaka Launch Plan',
      body: 'Launch at one-third BDT pricing with [[Bilingual Pivot]].',
      tags: ['pricing'],
      updatedAt: '2026-03-01T00:00:00Z',
    },
  ];

  assert.deepEqual(extractWikilinks(notes[0].body), ['Dhaka Launch Plan', 'PDPA 2026']);
  const graph = buildBrainGraph(notes);
  assert.equal(graph.nodes.length, 3); // 2 notes + 1 ghost node (PDPA 2026)
  assert.equal(graph.edges.length, 3);

  const hits = hybridSearchDocuments(
    notes.map((n) => ({
      id: n.id,
      kind: 'note',
      title: n.title,
      content: n.body,
      projectId: n.projectId,
      updatedAt: n.updatedAt,
    })),
    'one-third BDT pricing',
  );
  assert.equal(hits.length, 1);
  assert.equal(hits[0].doc.id, 'n2');
});
