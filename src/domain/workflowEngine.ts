import type { AgentCode } from './catalog';

export type WorkflowTrigger = 'manual' | 'weekly_schedule' | 'on_upload';
export type WorkflowStepStatus =
  | 'pending'
  | 'running'
  | 'waiting_approval'
  | 'completed'
  | 'rejected'
  | 'blocked';

export interface WorkflowStep {
  id: string;
  title: string;
  agentCode: AgentCode | 'WORKSPACE';
  instruction: string;
  requiresApproval: boolean;
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  banglaSubtitle: string;
  patternTag: string;
  description: string;
  trigger: WorkflowTrigger;
  enabled: boolean;
  steps: WorkflowStep[];
  createdAt: string;
}

export interface WorkflowRunStepLog {
  stepId: string;
  title: string;
  agentCode: AgentCode | 'WORKSPACE';
  status: WorkflowStepStatus;
  outputPreview?: string;
  completedAt?: string;
}

export interface WorkflowRunState {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'queued' | 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';
  currentStepIndex: number;
  startedAt: string;
  finishedAt?: string;
  stepLogs: WorkflowRunStepLog[];
  artifactSummary?: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  errors: string[];
  requiredAgents: AgentCode[];
}

export function validateWorkflowDefinition(
  workflow: WorkflowDefinition,
): WorkflowValidationResult {
  const errors: string[] = [];
  const requiredAgents = new Set<AgentCode>();
  const seenStepIds = new Set<string>();

  if (!workflow.name.trim()) {
    errors.push('Workflow name is required.');
  }
  if (workflow.steps.length === 0) {
    errors.push('Workflow must include at least one step.');
  }
  if (workflow.steps.length > 10) {
    errors.push('Safe limit exceeded: maximum 10 steps per workflow.');
  }

  for (const step of workflow.steps) {
    if (seenStepIds.has(step.id)) {
      errors.push(`Duplicate step ID detected (${step.id}): loop prevented.`);
    }
    seenStepIds.add(step.id);

    if (!step.title.trim()) {
      errors.push('Each workflow step requires a title.');
    }
    if (step.agentCode !== 'WORKSPACE') {
      requiredAgents.add(step.agentCode);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    requiredAgents: Array.from(requiredAgents),
  };
}

export function createWorkflowRun(
  workflow: WorkflowDefinition,
  runId: string,
  nowIso: string,
): WorkflowRunState {
  return {
    id: runId,
    workflowId: workflow.id,
    workflowName: workflow.name,
    status: 'queued',
    currentStepIndex: 0,
    startedAt: nowIso,
    stepLogs: workflow.steps.map((step) => ({
      stepId: step.id,
      title: step.title,
      agentCode: step.agentCode,
      status: 'pending',
    })),
  };
}

/**
 * Advances a workflow run deterministically until it hits a Human Approval Gate
 * (`requiresApproval === true`) or completes all steps.
 */
export function advanceWorkflowRun(
  run: WorkflowRunState,
  workflow: WorkflowDefinition,
  nowIso: string,
  stepOutputGenerator?: (step: WorkflowStep, index: number) => string,
): WorkflowRunState {
  const nextLogs = run.stepLogs.map((log) => ({ ...log }));
  let idx = run.currentStepIndex;

  while (idx < workflow.steps.length) {
    const step = workflow.steps[idx];
    const log = nextLogs[idx];

    if (step.requiresApproval && log.status !== 'completed') {
      nextLogs[idx] = {
        ...log,
        status: 'waiting_approval',
        outputPreview:
          log.outputPreview ??
          `Paused at Human Approval Gate (W09/A07) before executing "${step.title}".`,
      };
      return {
        ...run,
        status: 'waiting_approval',
        currentStepIndex: idx,
        stepLogs: nextLogs,
      };
    }

    const preview = stepOutputGenerator
      ? stepOutputGenerator(step, idx)
      : `Executed "${step.title}" via ${step.agentCode}.`;

    nextLogs[idx] = {
      ...log,
      status: 'completed',
      outputPreview: preview,
      completedAt: nowIso,
    };
    idx += 1;
  }

  return {
    ...run,
    status: 'completed',
    currentStepIndex: workflow.steps.length,
    finishedAt: nowIso,
    stepLogs: nextLogs,
    artifactSummary: `Completed ${workflow.steps.length} steps for "${workflow.name}" with human governance intact.`,
  };
}

/**
 * Resolves a paused Human Approval Gate (approve continues execution; reject halts safely).
 */
export function resolveApprovalGate(
  run: WorkflowRunState,
  workflow: WorkflowDefinition,
  approved: boolean,
  nowIso: string,
  stepOutputGenerator?: (step: WorkflowStep, index: number) => string,
): WorkflowRunState {
  if (run.status !== 'waiting_approval') {
    return run;
  }

  const idx = run.currentStepIndex;
  const step = workflow.steps[idx];
  const nextLogs = run.stepLogs.map((log) => ({ ...log }));

  if (!approved) {
    nextLogs[idx] = {
      ...nextLogs[idx],
      status: 'rejected',
      outputPreview: `Rejected by human reviewer at "${step.title}". No downstream side-effects executed.`,
      completedAt: nowIso,
    };
    return {
      ...run,
      status: 'rejected',
      finishedAt: nowIso,
      stepLogs: nextLogs,
    };
  }

  const preview = stepOutputGenerator
    ? stepOutputGenerator(step, idx)
    : `Approved & executed "${step.title}" via ${step.agentCode}.`;

  nextLogs[idx] = {
    ...nextLogs[idx],
    status: 'completed',
    outputPreview: preview,
    completedAt: nowIso,
  };

  const continuedRun: WorkflowRunState = {
    ...run,
    status: 'running',
    currentStepIndex: idx + 1,
    stepLogs: nextLogs,
  };

  return advanceWorkflowRun(continuedRun, workflow, nowIso, stepOutputGenerator);
}
