package com.example.data.local

import com.example.domain.LedgerPostingType
import com.example.domain.WorkflowStep

object DatabaseSeeder {

    suspend fun seedIfEmpty(dao: WorkspaceDao) {
        val existing = dao.getSettingsSync()
        if (existing != null) return

        val now = "2026-03-14T09:00:00.000Z"

        // 1. Projects
        val projects = listOf(
            ProjectEntity(
                id = "proj-dhaka-launch",
                name = "HAMOODI SI v3.0 Launch",
                banglaTag = "ঢাকা ও গ্লোবাল লঞ্চ",
                description = "Commercial launch preparation for the 03 Specialist AI Agents, 20 shared workspace capabilities, and BDT Launch-at-One-Third review.",
                instructions = "Cite attached catalog and pricing specs accurately. Keep tone authoritative, grounded, and bilingual-ready (Bangla + English). Never promise excluded telephony or CRM features.",
                milestonesJson = JsonConverters.serializeMilestones(
                    listOf(
                        ProjectMilestone("m1", "Lock 03 Specialist Agent Boundaries (SI-AGENT-01/02/03)", "SI-AGENT-01", "done", "Gate 03 · Verified"),
                        ProjectMilestone("m2", "Approve BDT v3.0 Launch-at-One-Third Pricing Schedule", "SI-AGENT-01", "in_progress", "Gate 02 · Owner Review"),
                        ProjectMilestone("m3", "Record Bangla + English Founder Voice Brief", "SI-AGENT-02", "done", "45 min quota active"),
                        ProjectMilestone("m4", "Publish Bilingual Announcement Kit & Brand Copy", "SI-AGENT-03", "in_progress", "Version 2 in review"),
                        ProjectMilestone("m5", "Verify Human Approval Gates across 5 Official Workflows", "AUTOMATION", "in_progress", "কামের Flow · A07")
                    )
                ),
                updatedAt = now
            ),
            ProjectEntity(
                id = "proj-enterprise-dhaka",
                name = "Dhaka FinTech Operations",
                banglaTag = "এন্টারপ্রাইজ রিসার্চ",
                description = "Internal policy synthesis, Bangla/English client communications, and PDPA 2026 governance memos for Bangladesh operations.",
                instructions = "Prioritize Bangladesh ITES 5% VAT clarity, PDPA 2026 retention transparency, and concise executive summaries.",
                milestonesJson = JsonConverters.serializeMilestones(
                    listOf(
                        ProjectMilestone("m6", "Audit PDPA 2026 Data Export & Right to Erasure Checklist", "SI-AGENT-01", "done", "W12 Ready"),
                        ProjectMilestone("m7", "Translate Merchant Onboarding Guide to Natural Bangla", "SI-AGENT-03", "planned", "Pending Brief")
                    )
                ),
                updatedAt = "2026-03-12T14:30:00.000Z"
            )
        )
        dao.insertProjects(projects)

        // 2. Files
        val files = listOf(
            WorkspaceFileEntity(
                id = "file-catalog-v3",
                projectId = "proj-dhaka-launch",
                name = "HAMOODI_SI_Official_Catalog_v3.md",
                mimeType = "text/markdown",
                sizeBytes = 1840L,
                kind = "uploaded",
                createdAt = "2026-03-10T08:00:00.000Z",
                content = """
# HAMOODI SI Official Catalog Review v3.0
- 03 Sellable Specialist Agents: SI Conversation (SI-AGENT-01), SI Voice (SI-AGENT-02), SI Content (SI-AGENT-03).
- 12 Shared Workspace Capabilities (W01-W12): Command Composer, Projects, Work Graph, Files, Second Brain (Synthetic ঘিলু), Run Timeline, Handoffs, Search, Human Approvals, Team Spaces, Usage Transparency, Privacy Controls.
- 08 Automation Studio Capabilities (A01-A08): Shared কামের Flow platform capability (not a 4th agent).
- 17 Future Workbenches (T01-T17): Explicitly labeled Expansion or Research Roadmap.
- Scope Exclusions: No telephony/VoIP, no CRM pipelines, no unified social inbox, no live payment processing claims.
                """.trimIndent()
            ),
            WorkspaceFileEntity(
                id = "file-pricing-v3",
                projectId = "proj-dhaka-launch",
                name = "HAMOODI_SI_BDT_Pricing_v3.csv",
                mimeType = "text/csv",
                sizeBytes = 960L,
                kind = "uploaded",
                createdAt = "2026-03-10T08:15:00.000Z",
                content = """
Plan,Regular_BDT,Launch_BDT,Seats,Replies,Voice_Min,Content_Credits,Automation_Steps,Flows
SI Conversation,2400,800,1,750,0,0,100,2
SI Voice,3600,1200,1,0,45,0,100,2
SI Content,2400,800,1,0,0,120,100,2
SI Complete,6000,2000,2,750,45,120,500,10
SI Complete Team,12000,4000,5,2000,120,300,1500,25
                """.trimIndent()
            ),
            WorkspaceFileEntity(
                id = "file-pdpa-brief",
                projectId = "proj-enterprise-dhaka",
                name = "PDPA_2026_Governance_Notes.md",
                mimeType = "text/markdown",
                sizeBytes = 720L,
                kind = "artifact",
                createdAt = "2026-03-12T11:00:00.000Z",
                content = """
# PDPA 2026 & Double-Entry Ledger Governance
- Explicit user consent before voice retention or Second Brain memory ingestion.
- Full workspace JSON export and immediate Right to Erasure controls.
- Double-Entry Credit Ledger records HOLD before execution and SETTLE or RELEASE upon completion.
- Bangladesh ITES 5% VAT itemized clearly for Mushak 6.3 review.
                """.trimIndent()
            )
        )
        dao.insertFiles(files)

        // 3. Notes (Synthetic ঘিলু)
        val notes = listOf(
            KnowledgeNoteEntity(
                id = "note-bilingual-pivot",
                projectId = "proj-dhaka-launch",
                title = "Bilingual Pivot",
                body = "Naive Bangla UTF-8 prompts incur a ~3.5x token tax. Our Bilingual Pivot Pattern normalizes reasoning in compact English before rendering natural Bangla output, lowering overhead to ~1.45x. Connected to [[Dhaka Launch Plan]] and [[Double-Entry Ledger]].",
                tagsCsv = "architecture, bangla-ai",
                updatedAt = "2026-03-13T10:15:00.000Z"
            ),
            KnowledgeNoteEntity(
                id = "note-dhaka-launch",
                projectId = "proj-dhaka-launch",
                title = "Dhaka Launch Plan",
                body = "Launch at one-third BDT pricing across 5 tiers (SI Conversation ৳800, SI Voice ৳1,200, SI Content ৳800, SI Complete ৳2,000, SI Complete Team ৳4,000). Governed by [[Owner Approval Gates]] and [[Bilingual Pivot]].",
                tagsCsv = "pricing, v3.0",
                updatedAt = "2026-03-13T11:00:00.000Z"
            ),
            KnowledgeNoteEntity(
                id = "note-ledger",
                projectId = "proj-dhaka-launch",
                title = "Double-Entry Ledger",
                body = "Every agent run posts an immutable HOLD before calling inference, then SETTLE for exact usage or RELEASE on abort/error. Enforces Runaway Circuit Breaker cap alongside [[PDPA 2026]].",
                tagsCsv = "finance, governance",
                updatedAt = "2026-03-13T12:20:00.000Z"
            ),
            KnowledgeNoteEntity(
                id = "note-approval-gates",
                projectId = "proj-dhaka-launch",
                title = "Owner Approval Gates",
                body = "Four commercial sign-off gates: Identity, Pricing (BDT v3.0), Product Scope (03 Agents + 20 Capabilities), and Readiness. Links to [[PDPA 2026]] and [[Dhaka Launch Plan]].",
                tagsCsv = "governance, catalog",
                updatedAt = "2026-03-13T13:05:00.000Z"
            ),
            KnowledgeNoteEntity(
                id = "note-pdpa",
                projectId = "proj-enterprise-dhaka",
                title = "PDPA 2026",
                body = "User-controlled Second Brain memory (Synthetic ঘিলু) with transparent edit/delete controls, 1-click JSON export, and Right to Erasure purge. References [[Double-Entry Ledger]].",
                tagsCsv = "privacy, compliance",
                updatedAt = "2026-03-13T14:00:00.000Z"
            )
        )
        dao.insertNotes(notes)

        // 4. Threads
        val threads = listOf(
            ThreadEntity(
                id = "thread-v3-architecture",
                projectId = "proj-dhaka-launch",
                title = "v3.0 Launch Scope & BDT Pricing Summary",
                instructions = "Ground answers in HAMOODI_SI_Official_Catalog_v3.md and HAMOODI_SI_BDT_Pricing_v3.csv.",
                updatedAt = "2026-03-14T08:45:00.000Z",
                messagesJson = JsonConverters.serializeMessages(
                    listOf(
                        ChatMessage(
                            id = "msg-1",
                            role = "user",
                            content = "Summarize the exact boundaries between our 3 launch specialist agents and the Automation Studio so stakeholders do not confuse কামের Flow with a 4th paid agent.",
                            createdAt = "2026-03-14T08:40:00.000Z"
                        ),
                        ChatMessage(
                            id = "msg-2",
                            role = "assistant",
                            content = """
### HAMOODI SI v3.0 Specialist Boundaries

Based on **[Source: HAMOODI_SI_Official_Catalog_v3.md]** and **[Source: HAMOODI_SI_BDT_Pricing_v3.csv]**:

1. **SI Conversation Agent (`SI-AGENT-01`)** — Launch **৳800/mo** (Regular ৳2,400): Contextual multi-turn reasoning, file-grounded Q&A with citations, and exportable briefs. *Excludes CRM pipelines, lead scoring, and external customer web chat.*
2. **SI Voice Agent (`SI-AGENT-02`)** — Launch **৳1,200/mo** (Regular ৳3,600): Mic sessions, Bangla/English transcripts, spoken playback, and structured brief handoffs. *Excludes PSTN phone calls, business phone numbers, and VoIP routing.*
3. **SI Content Agent (`SI-AGENT-03`)** — Launch **৳800/mo** (Regular ৳2,400): Brief-to-outline-to-draft studio governed by Brand Voice rules, version comparison, and bilingual translation. *Excludes direct third-party social publishing or guaranteed SEO claims.*

> **কামের Flow (SI Automation Studio, A01–A08)** is a **shared workspace capability** included in every plan (100–1,500 steps/month), never sold as a 4th agent. It orchestrates only the specialist agents unlocked by the active plan and enforces Human Approval Gates (`W09`).
                            """.trimIndent(),
                            citations = listOf("HAMOODI_SI_Official_Catalog_v3.md", "HAMOODI_SI_BDT_Pricing_v3.csv"),
                            modelUsed = "gemini-4-hydrogen",
                            tokensSaved = 68,
                            createdAt = "2026-03-14T08:41:00.000Z"
                        )
                    )
                )
            )
        )
        dao.insertThreads(threads)

        // 5. Voice Sessions
        val voiceSessions = listOf(
            VoiceSessionEntity(
                id = "voice-founder-brief",
                projectId = "proj-dhaka-launch",
                title = "Founder Bilingual Launch Memo (Dhaka)",
                language = "bn-BD",
                durationSec = 84,
                retentionDays = 30,
                transcript = "আমরা বাংলাদেশে তৈরি প্রথম Synthetic Agentic Intelligence Workspace বানাচ্ছি। Launch at one-third pricing model দিয়ে SI Complete ৳2,000 এবং single agents ৳800 থেকে শুরু হচ্ছে। প্রতিটি workflow-এ Human Approval Gate থাকবে যাতে কোনো unapproved action না যায়।",
                handoffBrief = "Executive Brief: Position HAMOODI SI as the first Bangladesh-built Synthetic Agentic Intelligence Workspace featuring Launch-at-One-Third BDT pricing (৳800–৳4,000) and mandatory Human Approval Gates.",
                createdAt = "2026-03-13T16:20:00.000Z"
            )
        )
        dao.insertVoiceSessions(voiceSessions)

        // 6. Content Drafts
        val contentDrafts = listOf(
            ContentDraftEntity(
                id = "draft-launch-announcement",
                projectId = "proj-dhaka-launch",
                title = "HAMOODI SI v3.0 Launch Note (Bilingual)",
                format = "Blog Post",
                targetLanguage = "Bilingual",
                brief = "Introduce HAMOODI SI Workspace made in Bangladesh, built for the world. Highlight the 3 specialist agents, কামের Flow automation with Human Approval Gates, Synthetic ঘিলু Second Brain, and indicative Launch-at-One-Third BDT pricing.",
                brandVoice = "Confident, engineering-led, zero hype. Grounded in concrete capabilities and transparent governance. Blend crisp English precision with natural Bangla cultural idioms where appropriate.",
                activeVersionId = "ver-2",
                updatedAt = "2026-03-14T07:30:00.000Z",
                versionsJson = JsonConverters.serializeVersions(
                    listOf(
                        ContentVersion(
                            id = "ver-1",
                            label = "v1 · Initial Outline",
                            body = """
# HAMOODI SI Workspace — Draft Outline

1. Why Bangladesh deserves a sovereign, disciplined AI workspace
2. Three Specialist Agents: SI Conversation, SI Voice, SI Content
3. Shared কামের Flow Automations with Human Approval Gates
4. Transparent BDT Pricing (Indicative Launch at One-Third)
                            """.trimIndent(),
                            createdAt = "2026-03-13T18:00:00.000Z"
                        ),
                        ContentVersion(
                            id = "ver-2",
                            label = "v2 · Brand-Reviewed Draft",
                            body = """
# Built in Bangladesh. Engineered for the World.

**HAMOODI SI Workspace** brings three focused specialist agents—**SI Conversation**, **SI Voice**, and **SI Content**—into a single governed workspace powered by **Synthetic ঘিলু** (Second Brain) and **কামের Flow** (SI Automation Studio).

### Why Governance Matters
- **Bilingual Pivot Architecture**: Cuts Bangla token overhead so local teams work naturally in বাংলা and English without paying a 3.5× penalty.
- **Human Approval Gates (W09)**: Every multi-step automation pauses cleanly for human sign-off before finalizing deliverables.
- **Double-Entry Credit Ledger (W11)**: Clear pre-flight holds, exact settlement, and automatic release on abort.

*Indicative launch pricing starts at ৳800/month per specialist or ৳2,000/month for SI Complete (Owner Approval Pending).*
                            """.trimIndent(),
                            createdAt = "2026-03-14T07:30:00.000Z"
                        )
                    )
                )
            )
        )
        dao.insertContentDrafts(contentDrafts)

        // 7. Workflows
        val workflows = listOf(
            WorkflowEntity(
                id = "wf-doc-clarity",
                name = "Document → Clarity",
                banglaSubtitle = "ডকুমেন্ট থেকে স্পষ্ট সিদ্ধান্ত",
                patternTag = "Official Pattern 01",
                description = "Ingest an uploaded workspace file, extract risks & citations via SI Conversation, pause for human check, and file an executive memo.",
                trigger = "on_upload",
                enabled = true,
                createdAt = "2026-03-10T09:00:00.000Z",
                stepsJson = JsonConverters.serializeSteps(
                    listOf(
                        WorkflowStep("dc-1", "Ground & Extract Key Clauses", "SI-AGENT-01", "Parse active project files and list structured findings with citations.", false),
                        WorkflowStep("dc-2", "Human Review of Findings", "WORKSPACE", "Verify extracted figures and confirm scope boundaries before publishing to Artifact Library.", true),
                        WorkflowStep("dc-3", "Archive Clarity Memo", "WORKSPACE", "Store approved Markdown memo in Files & Artifact Library (W04).", false)
                    )
                )
            ),
            WorkflowEntity(
                id = "wf-voice-article",
                name = "Voice → Article",
                banglaSubtitle = "ভয়েস নোট থেকে ব্র্যান্ড আর্টিকেল",
                patternTag = "Official Pattern 02",
                description = "Turn a Bangla/English voice session transcript into a structured brief, pause for editorial approval, and generate a brand-aligned draft.",
                trigger = "manual",
                enabled = true,
                createdAt = "2026-03-10T09:05:00.000Z",
                stepsJson = JsonConverters.serializeSteps(
                    listOf(
                        WorkflowStep("va-1", "Normalize Bilingual Voice Transcript", "SI-AGENT-02", "Clean speech transcript and extract core thesis & key points.", false),
                        WorkflowStep("va-2", "Human Editorial Approval Gate", "SI-AGENT-03", "Confirm article outline and brand voice tone rules before full draft generation.", true),
                        WorkflowStep("va-3", "Save Versioned Draft Artifact", "WORKSPACE", "Commit final article artifact to project workspace.", false)
                    )
                )
            ),
            WorkflowEntity(
                id = "wf-conversation-content",
                name = "Conversation → Content",
                banglaSubtitle = "আলোচনা থেকে কনটেন্ট প্যাকেজ",
                patternTag = "Official Pattern 03",
                description = "Promote a high-signal SI Conversation thread into a formatted newsletter or web copy draft inside SI Content Studio.",
                trigger = "manual",
                enabled = true,
                createdAt = "2026-03-10T09:10:00.000Z",
                stepsJson = JsonConverters.serializeSteps(
                    listOf(
                        WorkflowStep("cc-1", "Distill Thread Takeaways", "SI-AGENT-01", "Extract cited answers and executive bullets from active thread.", false),
                        WorkflowStep("cc-2", "Approve Content Angle", "SI-AGENT-03", "Pause for human approval on target audience and language.", true),
                        WorkflowStep("cc-3", "Generate Multi-Format Copy", "SI-AGENT-03", "Produce newsletter and social caption derivatives.", false)
                    )
                )
            ),
            WorkflowEntity(
                id = "wf-weekly-recap",
                name = "Weekly Project Recap",
                banglaSubtitle = "সাপ্তাহিক প্রজেক্ট রিক্যাপ",
                patternTag = "Official Pattern 04",
                description = "Compile milestone progress, recent Second Brain notes, and ledger spend into a weekly stakeholder update.",
                trigger = "weekly_schedule",
                enabled = true,
                createdAt = "2026-03-10T09:15:00.000Z",
                stepsJson = JsonConverters.serializeSteps(
                    listOf(
                        WorkflowStep("wr-1", "Collect Milestones & Brain Notes", "WORKSPACE", "Aggregate project milestones (W03) and updated Synthetic ঘিলু notes.", false),
                        WorkflowStep("wr-2", "Synthesize Weekly Brief", "SI-AGENT-01", "Draft concise weekly progress & blockers summary.", false),
                        WorkflowStep("wr-3", "Human Sign-Off Before Export", "WORKSPACE", "Review weekly recap artifact prior to saving.", true)
                    )
                )
            ),
            WorkflowEntity(
                id = "wf-brand-rewrite",
                name = "Brand Rewrite",
                banglaSubtitle = "ব্র্যান্ড ভয়েস রি-রাইট",
                patternTag = "Official Pattern 05",
                description = "Audit an existing draft against HAMOODI SI Brand Voice rules, remove hype, and produce a bilingual-ready revision.",
                trigger = "manual",
                enabled = true,
                createdAt = "2026-03-10T09:20:00.000Z",
                stepsJson = JsonConverters.serializeSteps(
                    listOf(
                        WorkflowStep("br-1", "Inspect Tone & Scope Compliance", "SI-AGENT-03", "Check copy against brand voice rules and v3.0 catalog boundaries.", false),
                        WorkflowStep("br-2", "Approve Rewritten Copy", "SI-AGENT-03", "Confirm revised version before committing to Artifact Library.", true)
                    )
                )
            )
        )
        dao.insertWorkflows(workflows)

        // 8. Initial Ledger Entries
        val ledgerEntries = listOf(
            LedgerEntryEntity(
                id = "led-1",
                runId = "run-seed-01",
                timestamp = "2026-03-14T08:40:00.000Z",
                agentCode = "SI-AGENT-01",
                type = "HOLD",
                credits = 3,
                bucket = "SUBSCRIPTION",
                summary = "Pre-flight hold · v3.0 Launch Scope Q&A",
                bilingualPivotApplied = true,
                tokensSaved = 0
            ),
            LedgerEntryEntity(
                id = "led-2",
                runId = "run-seed-01",
                timestamp = "2026-03-14T08:40:03.000Z",
                agentCode = "SI-AGENT-01",
                type = "SETTLE",
                credits = 2,
                bucket = "SUBSCRIPTION",
                summary = "Settled · Grounded synthesis with 2 file citations",
                bilingualPivotApplied = true,
                tokensSaved = 68
            ),
            LedgerEntryEntity(
                id = "led-3",
                runId = "run-seed-02",
                timestamp = "2026-03-13T16:20:00.000Z",
                agentCode = "SI-AGENT-02",
                type = "HOLD",
                credits = 2,
                bucket = "SUBSCRIPTION",
                summary = "Pre-flight hold · Founder Bangla Voice Brief",
                bilingualPivotApplied = true,
                tokensSaved = 0
            ),
            LedgerEntryEntity(
                id = "led-4",
                runId = "run-seed-02",
                timestamp = "2026-03-13T16:21:24.000Z",
                agentCode = "SI-AGENT-02",
                type = "SETTLE",
                credits = 2,
                bucket = "SUBSCRIPTION",
                summary = "Settled · 84s bn-BD transcript + handoff brief",
                bilingualPivotApplied = true,
                tokensSaved = 114
            )
        )
        dao.insertLedgerEntries(ledgerEntries)

        // 9. Settings
        val settings = SettingsEntity(
            id = "singleton",
            activeProjectId = "proj-dhaka-launch",
            activePlanId = "si-complete",
            activeAddOnsJson = "{}",
            routingNode = "STANDARD",
            bilingualPivotEnabled = true,
            maxCreditsPerRun = 15,
            pdpaTelemetryOptOut = true,
            voiceRetentionDays = 30,
            standardRepliesUsed = 14,
            voiceMinutesUsed = 3.0,
            contentCreditsUsed = 6,
            automationStepsUsed = 8
        )
        dao.insertSettings(settings)
    }
}
