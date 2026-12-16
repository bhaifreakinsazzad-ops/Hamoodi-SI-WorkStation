package com.example.domain

import kotlin.math.max

data class UsageCounters(
    val standardRepliesUsed: Int = 0,
    val voiceMinutesUsed: Double = 0.0,
    val contentCreditsUsed: Int = 0,
    val automationStepsUsed: Int = 0,
    val activeFlowsCount: Int = 0
)

data class EffectiveEntitlements(
    val planId: PlanId,
    val planName: String,
    val seats: Int,
    val regularMonthlyBdt: Int,
    val launchMonthlyBdt: Int,
    val includedAgents: List<AgentCode>,
    val limits: PlanQuotas
)

data class EntitlementCheckResult(
    val allowed: Boolean,
    val reason: String? = null,
    val recommendedPlanId: PlanId? = null
)

object EntitlementsLogic {
    fun computeEffectiveEntitlements(
        planId: PlanId,
        activeAddOns: Map<AddOnId, Int>
    ): EffectiveEntitlements {
        val plan = CatalogData.getPlan(planId)
        var seats = plan.seats
        var regularBdt = plan.regularBdt
        var launchBdt = plan.launchBdt
        var standardReplies = plan.quotas.standardReplies
        var voiceMinutes = plan.quotas.voiceMinutes
        var contentCredits = plan.quotas.contentCredits
        var automationSteps = plan.quotas.automationSteps
        val activeFlows = plan.quotas.activeFlows

        for (addon in CatalogData.OPTIONAL_ADDONS) {
            if (!addon.sellable) continue
            val qty = max(0, activeAddOns[addon.id] ?: 0)
            if (qty == 0) continue

            regularBdt += (addon.regularBdt ?: 0) * qty
            launchBdt += (addon.launchBdt ?: 0) * qty
            seats += addon.seatsDelta * qty
            standardReplies += addon.standardRepliesDelta * qty
            voiceMinutes += addon.voiceMinutesDelta * qty
            contentCredits += addon.contentCreditsDelta * qty
            automationSteps += addon.automationStepsDelta * qty
        }

        return EffectiveEntitlements(
            planId = plan.id,
            planName = plan.name,
            seats = seats,
            regularMonthlyBdt = regularBdt,
            launchMonthlyBdt = launchBdt,
            includedAgents = plan.includedAgents,
            limits = PlanQuotas(
                standardReplies = standardReplies,
                voiceMinutes = voiceMinutes,
                contentCredits = contentCredits,
                automationSteps = automationSteps,
                activeFlows = activeFlows
            )
        )
    }

    fun checkAgentEntitlement(
        entitlements: EffectiveEntitlements,
        agentCode: AgentCode,
        usage: UsageCounters
    ): EntitlementCheckResult {
        if (!entitlements.includedAgents.contains(agentCode)) {
            val planLabel = when (agentCode) {
                AgentCode.SI_AGENT_01 -> "SI Conversation or SI Complete"
                AgentCode.SI_AGENT_02 -> "SI Voice or SI Complete"
                AgentCode.SI_AGENT_03 -> "SI Content or SI Complete"
            }
            return EntitlementCheckResult(
                allowed = false,
                reason = "${agentCode.code} is locked on the ${entitlements.planName} plan. Switch to $planLabel in Plans & Ledger to unlock.",
                recommendedPlanId = PlanId.SI_COMPLETE
            )
        }

        if (agentCode == AgentCode.SI_AGENT_01 && usage.standardRepliesUsed >= entitlements.limits.standardReplies) {
            return EntitlementCheckResult(
                allowed = false,
                reason = "Monthly standard reply quota reached (${usage.standardRepliesUsed}/${entitlements.limits.standardReplies}). Add a Conversation Pack (+500 replies).",
                recommendedPlanId = PlanId.SI_COMPLETE_TEAM
            )
        }

        if (agentCode == AgentCode.SI_AGENT_02 && usage.voiceMinutesUsed >= entitlements.limits.voiceMinutes) {
            return EntitlementCheckResult(
                allowed = false,
                reason = "Monthly voice allowance reached (${usage.voiceMinutesUsed}/${entitlements.limits.voiceMinutes} min). Add a Voice Pack (+30 min).",
                recommendedPlanId = PlanId.SI_COMPLETE_TEAM
            )
        }

        if (agentCode == AgentCode.SI_AGENT_03 && usage.contentCreditsUsed >= entitlements.limits.contentCredits) {
            return EntitlementCheckResult(
                allowed = false,
                reason = "Monthly content credit quota reached (${usage.contentCreditsUsed}/${entitlements.limits.contentCredits}). Add a Content Pack (+100 credits).",
                recommendedPlanId = PlanId.SI_COMPLETE_TEAM
            )
        }

        return EntitlementCheckResult(allowed = true)
    }

    fun checkWorkflowEntitlement(
        entitlements: EffectiveEntitlements,
        requiredAgents: List<AgentCode>,
        stepCount: number,
        usage: UsageCounters
    ): EntitlementCheckResult {
        for (agent in requiredAgents) {
            if (!entitlements.includedAgents.contains(agent)) {
                return EntitlementCheckResult(
                    allowed = false,
                    reason = "Workflow requires ${agent.code}, which is locked on ${entitlements.planName}. Switch to SI Complete to run multi-agent flows.",
                    recommendedPlanId = PlanId.SI_COMPLETE
                )
            }
        }

        if (usage.automationStepsUsed + stepCount > entitlements.limits.automationSteps) {
            return EntitlementCheckResult(
                allowed = false,
                reason = "Running $stepCount steps would exceed monthly automation allowance (${usage.automationStepsUsed}/${entitlements.limits.automationSteps}).",
                recommendedPlanId = PlanId.SI_COMPLETE
            )
        }

        return EntitlementCheckResult(allowed = true)
    }
}
typealias number = Int
