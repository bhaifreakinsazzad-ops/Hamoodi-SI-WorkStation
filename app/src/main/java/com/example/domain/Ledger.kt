package com.example.domain

import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.roundToInt

enum class LedgerPostingType { HOLD, SETTLE, RELEASE }
enum class LedgerBucket { SUBSCRIPTION, ADDON, TOPUP }
enum class RoutingNode { STANDARD, ULTRA }

data class LedgerEntry(
    val id: String,
    val runId: String,
    val timestamp: String,
    val agentCode: String,
    val type: LedgerPostingType,
    val credits: Int,
    val bucket: LedgerBucket,
    val summary: String,
    val bilingualPivotApplied: Boolean,
    val tokensSaved: Int
)

data class TokenCostAnalysis(
    val rawInputChars: Int,
    val isBanglaHeavy: Boolean,
    val naiveTokens: Int,
    val pivotTokens: Int,
    val tokensSaved: Int,
    val savingsPercent: Int,
    val estimatedCredits: Int,
    val routingNode: RoutingNode
)

data class BdtInvoiceBreakdown(
    val subtotalBdt: Int,
    val itesVatPercent: Int,
    val itesVatBdt: Int,
    val totalPayableBdt: Int
)

data class CircuitBreakerResult(
    val allowed: Boolean,
    val reason: String?,
    val estimatedCredits: Int,
    val maxCreditsPerRun: Int
)

data class LedgerSummary(
    val activeHolds: Int,
    val totalSettled: Int,
    val totalReleased: Int,
    val totalTokensSaved: Int,
    val netCommittedCredits: Int
)

object LedgerLogic {
    private val BANGLA_REGEX = Regex("[\u0980-\u09FF]")

    fun analyzeBilingualPivot(
        text: String,
        bilingualPivotEnabled: Boolean,
        routingNode: RoutingNode
    ): TokenCostAnalysis {
        val trimmed = text.trim()
        val rawChars = trimmed.length
        val banglaMatches = BANGLA_REGEX.findAll(trimmed).count()
        val banglaRatio = if (rawChars > 0) banglaMatches.toDouble() / rawChars else 0.0
        val isBanglaHeavy = banglaRatio >= 0.15

        val baseTokens = max(12, ceil(rawChars / 4.0).toInt())
        val naiveMultiplier = if (isBanglaHeavy) 3.5 else 1.15
        val pivotMultiplier = if (isBanglaHeavy) {
            if (bilingualPivotEnabled) 1.45 else 3.5
        } else {
            1.05
        }

        val naiveTokens = ceil(baseTokens * naiveMultiplier).toInt()
        val pivotTokens = ceil(baseTokens * pivotMultiplier).toInt()
        val tokensSaved = max(0, naiveTokens - pivotTokens)
        val savingsPercent = if (naiveTokens > 0) ((tokensSaved.toDouble() / naiveTokens) * 100).roundToInt() else 0

        val nodeWeight = if (routingNode == RoutingNode.ULTRA) 2.4 else 1.0
        val estimatedCredits = max(1, ceil((pivotTokens / 120.0) * nodeWeight).toInt())

        return TokenCostAnalysis(
            rawInputChars = rawChars,
            isBanglaHeavy = isBanglaHeavy,
            naiveTokens = naiveTokens,
            pivotTokens = pivotTokens,
            tokensSaved = tokensSaved,
            savingsPercent = savingsPercent,
            estimatedCredits = estimatedCredits,
            routingNode = routingNode
        )
    }

    fun checkRunawayCircuitBreaker(
        estimatedCredits: Int,
        maxCreditsPerRun: Int
    ): CircuitBreakerResult {
        val safeCap = max(1, maxCreditsPerRun)
        if (estimatedCredits > safeCap) {
            return CircuitBreakerResult(
                allowed = false,
                reason = "Runaway Circuit Breaker tripped: estimated $estimatedCredits credits exceeds per-run cap of $safeCap.",
                estimatedCredits = estimatedCredits,
                maxCreditsPerRun = safeCap
            )
        }
        return CircuitBreakerResult(
            allowed = true,
            reason = null,
            estimatedCredits = estimatedCredits,
            maxCreditsPerRun = safeCap
        )
    }

    fun computeLedgerSummary(entries: List<LedgerEntry>): LedgerSummary {
        val byRun = mutableMapOf<String, Triple<Int, Int, Int>>() // held, settled, released
        var totalTokensSaved = 0

        for (entry in entries) {
            val cur = byRun[entry.runId] ?: Triple(0, 0, 0)
            when (entry.type) {
                LedgerPostingType.HOLD -> {
                    byRun[entry.runId] = Triple(cur.first + entry.credits, cur.second, cur.third)
                }
                LedgerPostingType.SETTLE -> {
                    byRun[entry.runId] = Triple(cur.first, cur.second + entry.credits, cur.third)
                    totalTokensSaved += entry.tokensSaved
                }
                LedgerPostingType.RELEASE -> {
                    byRun[entry.runId] = Triple(cur.first, cur.second, cur.third + entry.credits)
                }
            }
        }

        var activeHolds = 0
        var totalSettled = 0
        var totalReleased = 0

        for ((_, stats) in byRun) {
            val (held, settled, released) = stats
            totalSettled += settled
            totalReleased += released
            if (settled == 0 && released == 0) {
                activeHolds += held
            }
        }

        return LedgerSummary(
            activeHolds = activeHolds,
            totalSettled = totalSettled,
            totalReleased = totalReleased,
            totalTokensSaved = totalTokensSaved,
            netCommittedCredits = activeHolds + totalSettled
        )
    }

    fun computeBdtInvoice(subtotalBdt: Int): BdtInvoiceBreakdown {
        val cleanSubtotal = max(0, subtotalBdt)
        val vatPercent = 5
        val vatBdt = ((cleanSubtotal * vatPercent) / 100.0).roundToInt()
        return BdtInvoiceBreakdown(
            subtotalBdt = cleanSubtotal,
            itesVatPercent = vatPercent,
            itesVatBdt = vatBdt,
            totalPayableBdt = cleanSubtotal + vatBdt
        )
    }
}
