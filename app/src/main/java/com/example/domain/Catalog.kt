package com.example.domain

enum class AgentCode(val code: String) {
    SI_AGENT_01("SI-AGENT-01"),
    SI_AGENT_02("SI-AGENT-02"),
    SI_AGENT_03("SI-AGENT-03");

    companion object {
        fun fromString(s: String): AgentCode? = entries.find { it.code == s || it.name == s }
    }
}

enum class PlanId(val id: String) {
    SI_CONVERSATION("si-conversation"),
    SI_VOICE("si-voice"),
    SI_CONTENT("si-content"),
    SI_COMPLETE("si-complete"),
    SI_COMPLETE_TEAM("si-complete-team");

    companion object {
        fun fromString(s: String): PlanId = entries.find { it.id == s } ?: SI_COMPLETE
    }
}

enum class AddOnId(val id: String) {
    ADDON_CONVERSATION("addon-conversation"),
    ADDON_VOICE("addon-voice"),
    ADDON_CONTENT("addon-content"),
    ADDON_AUTOMATION("addon-automation"),
    ADDON_SEAT("addon-seat"),
    ADDON_STORAGE("addon-storage");

    companion object {
        fun fromString(s: String): AddOnId? = entries.find { it.id == s }
    }
}

data class SpecialistAgentSpec(
    val code: AgentCode,
    val name: String,
    val banglaTag: String,
    val tagline: String,
    val route: String,
    val planId: PlanId,
    val regularBdt: Int,
    val launchBdt: Int,
    val monthlyAllowanceLabel: String,
    val includedCapabilities: List<String>,
    val scopeBoundary: List<String>
)

data class PlanQuotas(
    val standardReplies: Int,
    val voiceMinutes: Int,
    val contentCredits: Int,
    val automationSteps: Int,
    val activeFlows: Int
)

data class MonthlyPlanSpec(
    val id: PlanId,
    val name: String,
    val audience: String,
    val regularBdt: Int,
    val launchBdt: Int,
    val seats: Int,
    val includedAgents: List<AgentCode>,
    val quotas: PlanQuotas,
    val highlight: Boolean = false
)

data class AddOnSpec(
    val id: AddOnId,
    val name: String,
    val unitDescription: String,
    val regularBdt: Int?,
    val launchBdt: Int?,
    val sellable: Boolean,
    val statusNote: String? = null,
    val standardRepliesDelta: Int = 0,
    val voiceMinutesDelta: Int = 0,
    val contentCreditsDelta: Int = 0,
    val automationStepsDelta: Int = 0,
    val seatsDelta: Int = 0
)

data class WorkspaceCapabilitySpec(
    val code: String,
    val name: String,
    val banglaLabel: String? = null,
    val track: String,
    val summary: String,
    val moduleRoute: String
)

data class FutureWorkbenchSpec(
    val code: String,
    val name: String,
    val track: String,
    val category: String,
    val summary: String
)

data class ApprovalGateSpec(
    val id: String,
    val gate: String,
    val title: String,
    val criteria: String,
    val status: String
)

object CatalogData {
    const val PRICING_DISCLAIMER =
        "OWNER APPROVAL PENDING · Indicative BDT pricing only (\"Launch at one-third\") · No expiry date advertised · No live payment processing claim"

    val SPECIALIST_AGENTS = listOf(
        SpecialistAgentSpec(
            code = AgentCode.SI_AGENT_01,
            name = "SI Conversation Agent",
            banglaTag = "কথোপকথন এজেন্ট",
            tagline = "Contextual conversations, file-grounded Q&A with citations, and structured synthesis.",
            route = "conversation",
            planId = PlanId.SI_CONVERSATION,
            regularBdt = 2400,
            launchBdt = 800,
            monthlyAllowanceLabel = "750 standard replies · 100 automation steps · 2 flows",
            includedCapabilities = listOf(
                "Contextual multi-turn conversations with reusable instructions",
                "File-grounded Q&A with explicit source citations",
                "Summarize, compare, extract, explain, and organize",
                "Saved threads, project context, draft outputs & exports",
                "Run history, stop/retry controls & source transparency"
            ),
            scopeBoundary = listOf(
                "No lead scoring or CRM pipeline management",
                "No embeddable customer-facing web chat deployment",
                "No autonomous external messaging or bulk broadcasts"
            )
        ),
        SpecialistAgentSpec(
            code = AgentCode.SI_AGENT_02,
            name = "SI Voice Agent",
            banglaTag = "ভয়েস এজেন্ট",
            tagline = "Mic sessions, Bangla/English transcripts, spoken playback & brief handoffs.",
            route = "voice",
            planId = PlanId.SI_VOICE,
            regularBdt = 3600,
            launchBdt = 1200,
            monthlyAllowanceLabel = "45 voice minutes · 100 automation steps · 2 flows",
            includedCapabilities = listOf(
                "Mic-enabled voice recording sessions",
                "Speech-to-text & searchable transcript archive",
                "Spoken playback via system text-to-speech",
                "Voice-to-brief and voice-to-content handoffs",
                "Bangla (bn-BD) and English (en-US) language selection & retention controls"
            ),
            scopeBoundary = listOf(
                "No inbound or outbound phone calls (PSTN/VoIP)",
                "No business phone numbers or IVR call routing",
                "No unattended voice telemarketing"
            )
        ),
        SpecialistAgentSpec(
            code = AgentCode.SI_AGENT_03,
            name = "SI Content Agent",
            banglaTag = "কনটেন্ট এজেন্ট",
            tagline = "Brief-to-outline-to-draft studio governed by brand voice rules, versions & bilingual translation.",
            route = "content",
            planId = PlanId.SI_CONTENT,
            regularBdt = 2400,
            launchBdt = 800,
            monthlyAllowanceLabel = "120 content credits · 100 automation steps · 2 flows",
            includedCapabilities = listOf(
                "Brief-to-outline-to-draft structured writing flows",
                "Brand voice, tone rules & style guidance enforcement",
                "Blogs, captions, scripts, newsletters & web copy",
                "Rewrite, shorten, expand, translate (Bangla/English) & repurpose",
                "Draft versions, side-by-side comparison & clean export"
            ),
            scopeBoundary = listOf(
                "No direct publishing to third-party social channels",
                "No guaranteed SEO ranking claims",
                "No full image or video production under this agent"
            )
        )
    )

    val MONTHLY_PLANS = listOf(
        MonthlyPlanSpec(
            id = PlanId.SI_CONVERSATION,
            name = "SI Conversation",
            audience = "For solo analysts & researchers",
            regularBdt = 2400,
            launchBdt = 800,
            seats = 1,
            includedAgents = listOf(AgentCode.SI_AGENT_01),
            quotas = PlanQuotas(750, 0, 0, 100, 2)
        ),
        MonthlyPlanSpec(
            id = PlanId.SI_VOICE,
            name = "SI Voice",
            audience = "For voice thinkers & bilingual briefs",
            regularBdt = 3600,
            launchBdt = 1200,
            seats = 1,
            includedAgents = listOf(AgentCode.SI_AGENT_02),
            quotas = PlanQuotas(0, 45, 0, 100, 2)
        ),
        MonthlyPlanSpec(
            id = PlanId.SI_CONTENT,
            name = "SI Content",
            audience = "For writers & brand communicators",
            regularBdt = 2400,
            launchBdt = 800,
            seats = 1,
            includedAgents = listOf(AgentCode.SI_AGENT_03),
            quotas = PlanQuotas(0, 0, 120, 100, 2)
        ),
        MonthlyPlanSpec(
            id = PlanId.SI_COMPLETE,
            name = "SI Complete",
            audience = "For founders & full-stack builders",
            regularBdt = 6000,
            launchBdt = 2000,
            seats = 2,
            includedAgents = listOf(AgentCode.SI_AGENT_01, AgentCode.SI_AGENT_02, AgentCode.SI_AGENT_03),
            quotas = PlanQuotas(750, 45, 120, 500, 10),
            highlight = true
        ),
        MonthlyPlanSpec(
            id = PlanId.SI_COMPLETE_TEAM,
            name = "SI Complete Team",
            audience = "For scaling operations & studios",
            regularBdt = 12000,
            launchBdt = 4000,
            seats = 5,
            includedAgents = listOf(AgentCode.SI_AGENT_01, AgentCode.SI_AGENT_02, AgentCode.SI_AGENT_03),
            quotas = PlanQuotas(2000, 120, 300, 1500, 25)
        )
    )

    val OPTIONAL_ADDONS = listOf(
        AddOnSpec(AddOnId.ADDON_CONVERSATION, "Conversation Pack", "+500 standard replies", 1200, 400, true, standardRepliesDelta = 500),
        AddOnSpec(AddOnId.ADDON_VOICE, "Voice Pack", "+30 voice minutes", 2400, 800, true, voiceMinutesDelta = 30),
        AddOnSpec(AddOnId.ADDON_CONTENT, "Content Pack", "+100 content credits", 1500, 500, true, contentCreditsDelta = 100),
        AddOnSpec(AddOnId.ADDON_AUTOMATION, "Automation Pack", "+500 internal action steps", 1200, 400, true, automationStepsDelta = 500),
        AddOnSpec(AddOnId.ADDON_SEAT, "Extra Team Seat", "+1 user / month", 900, 300, true, seatsDelta = 1),
        AddOnSpec(AddOnId.ADDON_STORAGE, "Knowledge Storage Pack", "Additional storage allowance", null, null, false, statusNote = "TBD / Not for sale")
    )

    val WORKSPACE_CAPABILITIES = listOf(
        WorkspaceCapabilitySpec("W01", "SI Command Composer", null, "Foundation", "Unified omnibar with Standard/Ultra advisor routing, Bilingual Pivot, files & skills.", "home"),
        WorkspaceCapabilitySpec("W02", "Projects & Workspaces", null, "Foundation", "Isolated project contexts scoping files, threads, brand guides & runs.", "brain"),
        WorkspaceCapabilitySpec("W03", "Work Graph & Milestones", null, "Foundation", "Structured deliverables and milestone checkpoints tied to workspace artifacts.", "home"),
        WorkspaceCapabilitySpec("W04", "Files & Artifact Library", null, "Foundation", "Local file ingestion, artifact versioning, citation grounding & exports.", "brain"),
        WorkspaceCapabilitySpec("W05", "Knowledge & Second Brain", "Synthetic ঘিলু", "Foundation", "Interactive [[wikilink]] memory graph with user correction & erasure controls.", "brain"),
        WorkspaceCapabilitySpec("W06", "Run Timeline & Progress", null, "Foundation", "Transparent step-by-step execution trace with stop, retry & latency logs.", "conversation"),
        WorkspaceCapabilitySpec("W07", "Agent-to-Agent Handoff", null, "Foundation", "One-click structured transfer across Conversation, Voice, Content & Automations.", "conversation"),
        WorkspaceCapabilitySpec("W08", "Search & History", null, "Foundation", "Hybrid RRF search across notes, uploaded files, conversation threads & transcripts.", "brain"),
        WorkspaceCapabilitySpec("W09", "Human Approvals", null, "Foundation", "Mandatory human-in-the-loop gate pausing risky or multi-step outputs.", "automations"),
        WorkspaceCapabilitySpec("W10", "Team Spaces & Sharing", null, "Expansion", "Role-scoped collaborative workspaces for SI Complete Team seats.", "catalog"),
        WorkspaceCapabilitySpec("W11", "Usage & Credit Transparency", null, "Foundation", "Double-entry credit ledger (HOLD/SETTLE/RELEASE) & Runaway Circuit Breaker.", "catalog"),
        WorkspaceCapabilitySpec("W12", "Privacy, Export & Controls", null, "Foundation", "PDPA 2026 JSON export, retention settings & Right to Erasure controls.", "catalog")
    )

    val AUTOMATION_CAPABILITIES = listOf(
        WorkspaceCapabilitySpec("A01", "SI Automations Home", "কামের Flow", "Foundation", "Shared automation hub orchestrating the 3 entitled specialist agents.", "automations"),
        WorkspaceCapabilitySpec("A02", "Prompt-to-Workflow Draft", null, "Foundation", "Generate structured multi-step workflow drafts from natural-language goals.", "automations"),
        WorkspaceCapabilitySpec("A03", "Visual Workflow Builder", null, "Foundation", "Inspect, reorder, edit steps and configure human approval checkpoints.", "automations"),
        WorkspaceCapabilitySpec("A04", "Manual & Scheduled Triggers", null, "Foundation", "On-demand execution or cadence-labeled workspace workflow runs.", "automations"),
        WorkspaceCapabilitySpec("A05", "Specialist Agent Steps", null, "Foundation", "Composable specialist steps respecting active plan entitlements.", "automations"),
        WorkspaceCapabilitySpec("A06", "Validation, Replay & Logs", null, "Foundation", "Pre-flight DAG loop checks, deterministic replay & step artifact audit logs.", "automations"),
        WorkspaceCapabilitySpec("A07", "Approvals & Safe Limits", null, "Foundation", "Enforced step caps, active flow quotas & interactive human approval pauses.", "automations"),
        WorkspaceCapabilitySpec("A08", "Connector Actions (Approved)", null, "Expansion", "Reviewed external connectors gated behind approval policy.", "automations")
    )

    val FUTURE_WORKBENCHES = listOf(
        FutureWorkbenchSpec("T01", "Deep Research", "Expansion", "Research & Synthesis", "Multi-source citation-dense research memos with contradiction detection."),
        FutureWorkbenchSpec("T02", "AI Docs", "Expansion", "Office Suite", "Long-form collaborative documents with structured formatting & export."),
        FutureWorkbenchSpec("T03", "AI Sheets", "Expansion", "Office Suite", "Formula-aware analytical tables and financial modeling workbooks."),
        FutureWorkbenchSpec("T04", "AI Slides", "Expansion", "Office Suite", "Executive deck composition from workspace briefs and datasets."),
        FutureWorkbenchSpec("T05", "AI Image", "Expansion", "Creative Studio", "Campaign and brand-consistent visual generation workspace."),
        FutureWorkbenchSpec("T06", "AI Video", "Research", "Creative Studio", "Storyboarded motion & video synthesis studio."),
        FutureWorkbenchSpec("T07", "Audio & Music", "Research", "Creative Studio", "Original soundbeds, jingles & audio post-production."),
        FutureWorkbenchSpec("T08", "Code Workbench", "Expansion", "Engineering", "Sandboxed code review, scaffolding & verification workspace."),
        FutureWorkbenchSpec("T09", "Design Workbench", "Expansion", "Creative Studio", "Layout exploration and UI token composition studio."),
        FutureWorkbenchSpec("T10", "Browser / Computer Task Mode", "Research", "Autonomous Runtime", "Guarded browser-assisted task execution with explicit confirmation."),
        FutureWorkbenchSpec("T11", "Skills & Templates Library", "Expansion", "Ecosystem", "Shareable workspace prompt templates, rubrics & domain packs."),
        FutureWorkbenchSpec("T12", "Integrations / MCP Hub", "Expansion", "Ecosystem", "Model Context Protocol connector registry with least-privilege scopes."),
        FutureWorkbenchSpec("T13", "Persistent Task Runner", "Research", "Autonomous Runtime", "Background asynchronous job execution with resumable checkpoints."),
        FutureWorkbenchSpec("T14", "Meeting Notes Studio", "Expansion", "Voice & Collaboration", "Action-item extraction and speaker-attributed meeting summaries."),
        FutureWorkbenchSpec("T15", "Podcast & Narrative Audio Studio", "Research", "Voice & Collaboration", "Multi-speaker Bangla/English narrative audio production."),
        FutureWorkbenchSpec("T16", "Short-Clip Studio", "Research", "Creative Studio", "Vertical highlight cutting and bilingual caption packaging."),
        FutureWorkbenchSpec("T17", "Structured Data Apps", "Research", "Engineering", "Schema-driven internal calculators and review apps.")
    )

    val SCOPE_EXCLUSIONS = listOf(
        "No inbound/outbound telephony, business phone numbers, VoIP, or call routing",
        "No CRM pipelines, lead scoring, or autonomous sales outreach",
        "No unified social media inbox or automated third-party publishing",
        "No bulk marketing email/SMS broadcasts",
        "No customer-operated checkout or live payment processing claim in v3.0",
        "No unapproved external side-effects without explicit Human Approval Gate"
    )

    val OWNER_APPROVAL_GATES = listOf(
        ApprovalGateSpec("gate-identity", "Gate 01 · Identity", "Official Brand Identity & Wordmark Lock", "Display Picture, Dark Wordmark, and 1024px Portrait Icon verified across light/dark surfaces.", "ready_for_signoff"),
        ApprovalGateSpec("gate-pricing", "Gate 02 · Pricing", "BDT v3.0 Launch-at-One-Third Schedule", "All 5 monthly tiers & 5 sellable add-ons verified at exact 1/3 launch ratio; Storage Pack held at TBD.", "pending_owner_review"),
        ApprovalGateSpec("gate-product", "Gate 03 · Product", "03 Specialist Agents & 20 Shared Capabilities", "Strict boundary separation from T01–T17 Future Workbenches and excluded telephony/CRM domains.", "ready_for_signoff"),
        ApprovalGateSpec("gate-readiness", "Gate 04 · Readiness", "PDPA 2026, Double-Entry Ledger & Circuit Breaker", "HOLD/SETTLE/RELEASE credit accuracy, Bangla Bilingual Pivot token optimization & data erasure verified.", "ready_for_signoff")
    )

    fun getPlan(id: PlanId): MonthlyPlanSpec =
        MONTHLY_PLANS.find { it.id == id } ?: MONTHLY_PLANS[3]

    fun formatBdt(amount: Int?): String =
        if (amount == null) "TBD" else "৳%,d".format(amount)
}
