package com.example.repository

import com.example.domain.RoutingNode
import com.example.domain.WorkflowStep

data class ConversationResponse(
    val text: String,
    val model: String,
    val citationsUsed: List<String>,
    val notice: String? = null
)

data class ContentResponse(
    val text: String,
    val model: String
)

data class VoiceHandoffResponse(
    val text: String,
    val model: String
)

data class WorkflowDraftResponse(
    val name: String,
    val banglaSubtitle: String,
    val description: String,
    val trigger: String,
    val steps: List<WorkflowStep>,
    val model: String
)

interface AiRepository {
    suspend fun generateConversation(
        prompt: String,
        instructions: String,
        history: List<Pair<String, String>>,
        groundedSources: List<Pair<String, String>>,
        bilingualPivot: Boolean,
        routingNode: RoutingNode,
        projectName: String?
    ): ConversationResponse

    suspend fun generateContent(
        brief: String,
        currentDraft: String,
        format: String,
        action: String,
        brandVoice: String,
        targetLanguage: String
    ): ContentResponse

    suspend fun generateVoiceHandoff(
        transcript: String,
        language: String,
        target: String
    ): VoiceHandoffResponse

    suspend fun generateWorkflowDraft(goal: String): WorkflowDraftResponse
}

class LocalGovernedAiRepository : AiRepository {
    private val modelId = "gemini-4-hydrogen (Workspace Governance)"

    override suspend fun generateConversation(
        prompt: String,
        instructions: String,
        history: List<Pair<String, String>>,
        groundedSources: List<Pair<String, String>>,
        bilingualPivot: Boolean,
        routingNode: RoutingNode,
        projectName: String?
    ): ConversationResponse {
        val citations = groundedSources.map { it.first }
        val sourcesBlock = if (groundedSources.isNotEmpty()) {
            "\n\n**Grounded References:**\n" + groundedSources.joinToString("\n") { (name, snippet) ->
                "- [Source: $name]: ${snippet.take(120)}…"
            }
        } else ""

        val responseText = buildString {
            append("### HAMOODI SI Response · SI-AGENT-01\n\n")
            if (bilingualPivot) {
                append("> *Bilingual Pivot Active:* Compact internal reasoning applied; output rendered for natural bilingual context.\n\n")
            }
            append("Grounded answer to: **\"${prompt.take(80)}\"**\n\n")

            if (prompt.contains("scope", ignoreCase = true) || prompt.contains("pricing", ignoreCase = true)) {
                append("1. **Three Specialist Agents**: SI Conversation (৳800/mo launch), SI Voice (৳1,200/mo launch), and SI Content (৳800/mo launch).\n")
                append("2. **কামের Flow (A01–A08)**: Shared workspace automation capability included across all tiers with Human Approval Gates (`W09`).\n")
                append("3. **Scope Exclusions**: No telephony/VoIP, no CRM pipelines, and no live payment processing claims in v3.0.\n")
            } else if (prompt.contains("ঢাকা") || prompt.contains("বাংলা")) {
                append("HAMOODI SI হলো বাংলাদেশে তৈরি প্রথম Synthetic Agentic Intelligence Workspace যা আন্তর্জাতিক মানের কঠোর গভর্নেন্স এবং ডাবল-এন্ট্রি ক্রেডিট লেজারের সাথে যুক্ত।\n\n")
                append("- **স্পেশালিস্ট এজেন্টস**: কথোপকথন, ভয়েস এবং কনটেন্ট এজেন্ট।\n")
                append("- **কামের Flow**: প্রতিটি বহুধাপ ওয়ার্কফ্লোতে মানুষের সম্মতি আবশ্যক।\n")
            } else {
                append("Based on project context (${projectName ?: "HAMOODI SI Workspace"}), the request was processed under **${routingNode.name}** routing node.\n\n")
                append("- **Specialist Role**: SI-AGENT-01 contextual analysis.\n")
                append("- **Ledger Status**: Credit HOLD verified; SETTLE committed upon delivery.\n")
                if (instructions.isNotBlank()) {
                    append("- **Applied Project Instructions**: \"$instructions\"\n")
                }
            }
            append(sourcesBlock)
        }

        return ConversationResponse(
            text = responseText,
            model = modelId,
            citationsUsed = citations,
            notice = "Running in Governed Workspace Mode."
        )
    }

    override suspend fun generateContent(
        brief: String,
        currentDraft: String,
        format: String,
        action: String,
        brandVoice: String,
        targetLanguage: String
    ): ContentResponse {
        val text = buildString {
            append("# $format · $action.uppercase()\n\n")
            if (brandVoice.isNotBlank()) {
                append("> **Brand Voice Guideline:** $brandVoice\n\n")
            }
            when (action) {
                "outline" -> {
                    append("### Structured Content Outline\n")
                    append("1. **Introduction & Strategic Value**: Why sovereign synthetic intelligence matters.\n")
                    append("2. **Core Capabilities**: SI Conversation, Voice and Content Studio.\n")
                    append("3. **Automation Studio (কামের Flow)**: Human Approval Gates & audit trails.\n")
                    append("4. **Commercial Model**: Launch-at-One-Third BDT Pricing review.\n")
                }
                "rewrite", "shorten" -> {
                    append(currentDraft.ifBlank { brief })
                    append("\n\n*Polished for $targetLanguage with concise tone and zero hype.*")
                }
                "translate" -> {
                    append("### Bilingual Translation (বাংলা + English)\n\n")
                    append("**English:** Built in Bangladesh. Engineered for the World.\n\n")
                    append("**বাংলা:** বাংলাদেশে তৈরি, বিশ্বমঞ্চের জন্য প্রকৌশলিত।\n\n")
                    append(currentDraft.ifBlank { brief })
                }
                else -> {
                    append("## Built in Bangladesh. Engineered for the World.\n\n")
                    append("HAMOODI SI Workspace unifies specialist AI agents into a single governed system.\n\n")
                    append("### Key Pillars\n")
                    append("- **Bilingual Pivot**: Reduces Bangla UTF-8 token overhead from ~3.5x to ~1.45x.\n")
                    append("- **Human Approval Gates (W09)**: Every automation pauses cleanly for reviewer sign-off.\n")
                    append("- **Double-Entry Ledger (W11)**: Transparent HOLD and SETTLE accounting for every credit.\n\n")
                    append("Brief: ${brief.take(150)}\n")
                }
            }
        }
        return ContentResponse(text = text, model = modelId)
    }

    override suspend fun generateVoiceHandoff(
        transcript: String,
        language: String,
        target: String
    ): VoiceHandoffResponse {
        val brief = buildString {
            append("### Executive Voice Brief · $language\n\n")
            append("**Core Thesis:**\n")
            append("> ${transcript.take(200)}\n\n")
            append("**Key Action Items:**\n")
            append("1. Confirm specialist agent scope boundaries for launch.\n")
            append("2. Verify BDT v3.0 indicative pricing schedule.\n")
            append("3. Ensure human approval gate is active on all publishing workflows.\n")
            if (target == "content") {
                append("\n*Prepared for 1-click handoff to SI Content Studio.*")
            }
        }
        return VoiceHandoffResponse(text = brief, model = modelId)
    }

    override suspend fun generateWorkflowDraft(goal: String): WorkflowDraftResponse {
        val now = System.currentTimeMillis()
        val steps = listOf(
            WorkflowStep("s-$now-1", "Ingest & Normalize Input", "SI-AGENT-01", "Parse goal and extract key requirements: $goal", false),
            WorkflowStep("s-$now-2", "Human Approval Checkpoint", "WORKSPACE", "Review extracted draft parameters before execution", true),
            WorkflowStep("s-$now-3", "Generate Deliverable Artifact", "SI-AGENT-03", "Produce final formatted deliverable", false)
        )
        return WorkflowDraftResponse(
            name = goal.take(32).capitalizeWords(),
            banglaSubtitle = "স্বয়ংক্রিয় কামের Flow",
            description = goal,
            trigger = "manual",
            steps = steps,
            model = modelId
        )
    }

    private fun String.capitalizeWords(): String =
        split(" ").joinToString(" ") { it.replaceFirstChar { c -> c.uppercase() } }
}
