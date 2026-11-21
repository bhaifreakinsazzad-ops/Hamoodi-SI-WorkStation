import {
  getPlanById,
  OPTIONAL_ADDONS,
  type AddOnId,
  type AgentCode,
  type PlanId,
} from './catalog';

export interface UsageCounters {
  standardRepliesUsed: number;
  voiceMinutesUsed: number;
  contentCreditsUsed: number;
  automationStepsUsed: number;
  activeFlowsCount: number;
}

export interface EffectiveEntitlements {
  planId: PlanId;
  planName: string;
  seats: number;
  regularMonthlyBdt: number;
  launchMonthlyBdt: number;
  includedAgents: AgentCode[];
  limits: {
    standardReplies: number;
    voiceMinutes: number;
    contentCredits: number;
    automationSteps: number;
    activeFlows: number;
  };
}

export interface EntitlementCheckResult {
  allowed: boolean;
  reason?: string;
  recommendedPlanId?: PlanId;
}

export function computeEffectiveEntitlements(
  planId: PlanId,
  activeAddOns: Partial<Record<AddOnId, number>>,
): EffectiveEntitlements {
  const plan = getPlanById(planId);
  let seats = plan.seats;
  let regularMonthlyBdt = plan.regularBdt;
  let launchMonthlyBdt = plan.launchBdt;
  const limits = { ...plan.quotas };

  for (const addOn of OPTIONAL_ADDONS) {
    if (!addOn.sellable) continue;
    const qty = Math.max(0, Math.floor(activeAddOns[addOn.id] ?? 0));
    if (qty === 0) continue;

    regularMonthlyBdt += (addOn.regularBdt ?? 0) * qty;
    launchMonthlyBdt += (addOn.launchBdt ?? 0) * qty;
    seats += (addOn.delta.seats ?? 0) * qty;
    limits.standardReplies += (addOn.delta.standardReplies ?? 0) * qty;
    limits.voiceMinutes += (addOn.delta.voiceMinutes ?? 0) * qty;
    limits.contentCredits += (addOn.delta.contentCredits ?? 0) * qty;
    limits.automationSteps += (addOn.delta.automationSteps ?? 0) * qty;
  }

  return {
    planId: plan.id,
    planName: plan.name,
    seats,
    regularMonthlyBdt,
    launchMonthlyBdt,
    includedAgents: [...plan.includedAgents],
    limits,
  };
}

export function checkAgentEntitlement(
  entitlements: EffectiveEntitlements,
  agentCode: AgentCode,
  usage: UsageCounters,
): EntitlementCheckResult {
  if (!entitlements.includedAgents.includes(agentCode)) {
    const planLabel =
      agentCode === 'SI-AGENT-01'
        ? 'SI Conversation or SI Complete'
        : agentCode === 'SI-AGENT-02'
          ? 'SI Voice or SI Complete'
          : 'SI Content or SI Complete';
    return {
      allowed: false,
      reason: `${agentCode} is locked on the ${entitlements.planName} plan. Switch to ${planLabel} in Pricing & Plans to unlock.`,
      recommendedPlanId: 'si-complete',
    };
  }

  if (
    agentCode === 'SI-AGENT-01' &&
    usage.standardRepliesUsed >= entitlements.limits.standardReplies
  ) {
    return {
      allowed: false,
      reason: `Monthly standard reply quota reached (${usage.standardRepliesUsed}/${entitlements.limits.standardReplies}). Add a Conversation Pack (+500 replies).`,
      recommendedPlanId: 'si-complete-team',
    };
  }

  if (
    agentCode === 'SI-AGENT-02' &&
    usage.voiceMinutesUsed >= entitlements.limits.voiceMinutes
  ) {
    return {
      allowed: false,
      reason: `Monthly voice allowance reached (${usage.voiceMinutesUsed}/${entitlements.limits.voiceMinutes} min). Add a Voice Pack (+30 min).`,
      recommendedPlanId: 'si-complete-team',
    };
  }

  if (
    agentCode === 'SI-AGENT-03' &&
    usage.contentCreditsUsed >= entitlements.limits.contentCredits
  ) {
    return {
      allowed: false,
      reason: `Monthly content credit quota reached (${usage.contentCreditsUsed}/${entitlements.limits.contentCredits}). Add a Content Pack (+100 credits).`,
      recommendedPlanId: 'si-complete-team',
    };
  }

  return { allowed: true };
}

export function checkWorkflowEntitlement(
  entitlements: EffectiveEntitlements,
  requiredAgents: AgentCode[],
  stepCount: number,
  usage: UsageCounters,
): EntitlementCheckResult {
  for (const agentCode of requiredAgents) {
    if (!entitlements.includedAgents.includes(agentCode)) {
      return {
        allowed: false,
        reason: `Workflow requires ${agentCode}, which is locked on ${entitlements.planName}. Switch to SI Complete to run multi-agent flows.`,
        recommendedPlanId: 'si-complete',
      };
    }
  }

  if (usage.automationStepsUsed + stepCount > entitlements.limits.automationSteps) {
    return {
      allowed: false,
      reason: `Running ${stepCount} steps would exceed monthly automation allowance (${usage.automationStepsUsed}/${entitlements.limits.automationSteps}).`,
      recommendedPlanId: 'si-complete',
    };
  }

  return { allowed: true };
}
