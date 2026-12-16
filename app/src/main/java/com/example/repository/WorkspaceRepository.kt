package com.example.repository

import com.example.data.local.AppDatabase
import com.example.data.local.ChatMessage
import com.example.data.local.ContentDraftEntity
import com.example.data.local.ContentVersion
import com.example.data.local.DatabaseSeeder
import com.example.data.local.JsonConverters
import com.example.data.local.KnowledgeNoteEntity
import com.example.data.local.LedgerEntryEntity
import com.example.data.local.ProjectEntity
import com.example.data.local.ProjectMilestone
import com.example.data.local.SettingsEntity
import com.example.data.local.ThreadEntity
import com.example.data.local.VoiceSessionEntity
import com.example.data.local.WorkspaceFileEntity
import com.example.data.local.WorkflowEntity
import com.example.data.local.WorkflowRunEntity
import com.example.domain.AddOnId
import com.example.domain.KnowledgeNote
import com.example.domain.LedgerBucket
import com.example.domain.LedgerEntry
import com.example.domain.LedgerPostingType
import com.example.domain.PlanId
import com.example.domain.RoutingNode
import com.example.domain.UsageCounters
import com.example.domain.WorkflowDefinition
import com.example.domain.WorkflowRunState
import com.example.domain.WorkflowRunStatus
import com.example.domain.WorkflowStep
import com.example.domain.WorkflowTrigger
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import kotlin.math.max
import kotlin.math.min

class WorkspaceRepository(private val database: AppDatabase) {
    private val dao = database.workspaceDao()

    suspend fun initialize() {
        DatabaseSeeder.seedIfEmpty(dao)
    }

    val projects: Flow<List<ProjectEntity>> = dao.getAllProjects()
    val threads: Flow<List<ThreadEntity>> = dao.getAllThreads()
    val voiceSessions: Flow<List<VoiceSessionEntity>> = dao.getAllVoiceSessions()
    val contentDrafts: Flow<List<ContentDraftEntity>> = dao.getAllContentDrafts()
    val files: Flow<List<WorkspaceFileEntity>> = dao.getAllFiles()
    val notes: Flow<List<KnowledgeNote>> = dao.getAllNotes().map { list ->
        list.map {
            KnowledgeNote(
                id = it.id,
                projectId = it.projectId,
                title = it.title,
                body = it.body,
                tags = it.tagsCsv.split(",").map { t -> t.trim() }.filter { t -> t.isNotEmpty() },
                updatedAt = it.updatedAt
            )
        }
    }
    val workflows: Flow<List<WorkflowDefinition>> = dao.getAllWorkflows().map { list ->
        list.map {
            WorkflowDefinition(
                id = it.id,
                name = it.name,
                banglaSubtitle = it.banglaSubtitle,
                patternTag = it.patternTag,
                description = it.description,
                trigger = WorkflowTrigger.fromString(it.trigger),
                enabled = it.enabled,
                steps = JsonConverters.parseSteps(it.stepsJson),
                createdAt = it.createdAt
            )
        }
    }
    val workflowRuns: Flow<List<WorkflowRunState>> = dao.getAllWorkflowRuns().map { list ->
        list.map {
            WorkflowRunState(
                id = it.id,
                workflowId = it.workflowId,
                workflowName = it.workflowName,
                status = runCatching { WorkflowRunStatus.valueOf(it.status) }.getOrDefault(WorkflowRunStatus.QUEUED),
                currentStepIndex = it.currentStepIndex,
                startedAt = it.startedAt,
                finishedAt = it.finishedAt,
                stepLogs = JsonConverters.parseStepLogs(it.stepLogsJson),
                artifactSummary = it.artifactSummary
            )
        }
    }
    val ledger: Flow<List<LedgerEntry>> = dao.getAllLedgerEntries().map { list ->
        list.map {
            LedgerEntry(
                id = it.id,
                runId = it.runId,
                timestamp = it.timestamp,
                agentCode = it.agentCode,
                type = runCatching { LedgerPostingType.valueOf(it.type) }.getOrDefault(LedgerPostingType.HOLD),
                credits = it.credits,
                bucket = runCatching { LedgerBucket.valueOf(it.bucket) }.getOrDefault(LedgerBucket.SUBSCRIPTION),
                summary = it.summary,
                bilingualPivotApplied = it.bilingualPivotApplied,
                tokensSaved = it.tokensSaved
            )
        }
    }
    val settings: Flow<SettingsEntity?> = dao.getSettings()

    fun getUsageCounters(s: SettingsEntity?): UsageCounters {
        if (s == null) return UsageCounters()
        return UsageCounters(
            standardRepliesUsed = s.standardRepliesUsed,
            voiceMinutesUsed = s.voiceMinutesUsed,
            contentCreditsUsed = s.contentCreditsUsed,
            automationStepsUsed = s.automationStepsUsed
        )
    }

    private fun nowIso(): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.format(Date())
    }

    suspend fun setActiveProject(projectId: String) {
        val cur = dao.getSettingsSync() ?: return
        dao.insertSettings(cur.copy(activeProjectId = projectId))
    }

    suspend fun createProject(name: String, banglaTag: String, description: String, instructions: String): ProjectEntity {
        val p = ProjectEntity(
            id = "proj-${System.currentTimeMillis()}",
            name = name.trim(),
            banglaTag = banglaTag.ifBlank { "নতুন প্রজেক্ট" },
            description = description.trim(),
            instructions = instructions.trim(),
            milestonesJson = JsonConverters.serializeMilestones(
                listOf(
                    ProjectMilestone(
                        id = "ms-${System.currentTimeMillis()}",
                        title = "Define initial project brief & attach source files",
                        ownerAgent = "SI-AGENT-01",
                        status = "in_progress",
                        dueLabel = "Milestone 01"
                    )
                )
            ),
            updatedAt = nowIso()
        )
        dao.insertProject(p)
        setActiveProject(p.id)
        return p
    }

    suspend fun toggleMilestoneStatus(projectId: String, milestoneId: String, currentProjects: List<ProjectEntity>) {
        val proj = currentProjects.find { it.id == projectId } ?: return
        val milestones = JsonConverters.parseMilestones(proj.milestonesJson)
        val order = listOf("planned", "in_progress", "done")
        val updatedList = milestones.map { m ->
            if (m.id != milestoneId) m
            else {
                val nextIdx = (order.indexOf(m.status) + 1) % order.size
                m.copy(status = order[nextIdx])
            }
        }
        dao.insertProject(
            proj.copy(
                milestonesJson = JsonConverters.serializeMilestones(updatedList),
                updatedAt = nowIso()
            )
        )
    }

    suspend fun setActivePlan(planId: PlanId) {
        val cur = dao.getSettingsSync() ?: return
        dao.insertSettings(cur.copy(activePlanId = planId.id))
    }

    suspend fun updateAddOnQuantity(addOnId: AddOnId, delta: Int) {
        if (addOnId == AddOnId.ADDON_STORAGE) return
        val cur = dao.getSettingsSync() ?: return
        val map = JsonConverters.parseAddOns(cur.activeAddOnsJson).toMutableMap()
        val currentQty = map[addOnId] ?: 0
        val newQty = max(0, min(10, currentQty + delta))
        map[addOnId] = newQty
        dao.insertSettings(cur.copy(activeAddOnsJson = JsonConverters.serializeAddOns(map)))
    }

    suspend fun updateRoutingSettings(
        routingNode: RoutingNode? = null,
        bilingualPivotEnabled: Boolean? = null,
        maxCreditsPerRun: Int? = null,
        pdpaTelemetryOptOut: Boolean? = null,
        voiceRetentionDays: Int? = null
    ) {
        val cur = dao.getSettingsSync() ?: return
        dao.insertSettings(
            cur.copy(
                routingNode = routingNode?.name ?: cur.routingNode,
                bilingualPivotEnabled = bilingualPivotEnabled ?: cur.bilingualPivotEnabled,
                maxCreditsPerRun = maxCreditsPerRun ?: cur.maxCreditsPerRun,
                pdpaTelemetryOptOut = pdpaTelemetryOptOut ?: cur.pdpaTelemetryOptOut,
                voiceRetentionDays = voiceRetentionDays ?: cur.voiceRetentionDays
            )
        )
    }

    suspend fun incrementUsage(
        standardReplies: Int = 0,
        voiceMinutes: Double = 0.0,
        contentCredits: Int = 0,
        automationSteps: Int = 0
    ) {
        val cur = dao.getSettingsSync() ?: return
        dao.insertSettings(
            cur.copy(
                standardRepliesUsed = cur.standardRepliesUsed + standardReplies,
                voiceMinutesUsed = ((cur.voiceMinutesUsed + voiceMinutes) * 10.0).toInt() / 10.0,
                contentCreditsUsed = cur.contentCreditsUsed + contentCredits,
                automationStepsUsed = cur.automationStepsUsed + automationSteps
            )
        )
    }

    // Threads
    suspend fun upsertThread(thread: ThreadEntity) = dao.insertThread(thread)
    suspend fun deleteThread(id: String) = dao.deleteThreadById(id)

    // Voice
    suspend fun addVoiceSession(session: VoiceSessionEntity) = dao.insertVoiceSession(session)
    suspend fun updateVoiceSession(session: VoiceSessionEntity) = dao.insertVoiceSession(session)
    suspend fun deleteVoiceSession(id: String) = dao.deleteVoiceSessionById(id)

    // Content Drafts
    suspend fun upsertContentDraft(draft: ContentDraftEntity) = dao.insertContentDraft(draft)
    suspend fun deleteContentDraft(id: String) = dao.deleteContentDraftById(id)

    // Files
    suspend fun addFile(file: WorkspaceFileEntity) = dao.insertFile(file)
    suspend fun deleteFile(id: String) = dao.deleteFileById(id)

    // Notes
    suspend fun upsertNote(note: KnowledgeNote) {
        dao.insertNote(
            KnowledgeNoteEntity(
                id = note.id,
                projectId = note.projectId,
                title = note.title,
                body = note.body,
                tagsCsv = note.tags.joinToString(", "),
                updatedAt = note.updatedAt
            )
        )
    }
    suspend fun deleteNote(id: String) = dao.deleteNoteById(id)

    // Workflows
    suspend fun upsertWorkflow(wf: WorkflowDefinition) {
        dao.insertWorkflow(
            WorkflowEntity(
                id = wf.id,
                name = wf.name,
                banglaSubtitle = wf.banglaSubtitle,
                patternTag = wf.patternTag,
                description = wf.description,
                trigger = wf.trigger.label,
                enabled = wf.enabled,
                stepsJson = JsonConverters.serializeSteps(wf.steps),
                createdAt = wf.createdAt
            )
        )
    }

    suspend fun upsertWorkflowRun(run: WorkflowRunState) {
        dao.insertWorkflowRun(
            WorkflowRunEntity(
                id = run.id,
                workflowId = run.workflowId,
                workflowName = run.workflowName,
                status = run.status.name,
                currentStepIndex = run.currentStepIndex,
                startedAt = run.startedAt,
                finishedAt = run.finishedAt,
                stepLogsJson = JsonConverters.serializeStepLogs(run.stepLogs),
                artifactSummary = run.artifactSummary
            )
        )
    }

    // Ledger
    suspend fun appendLedgerEntry(entry: LedgerEntry) {
        dao.insertLedgerEntry(
            LedgerEntryEntity(
                id = entry.id,
                runId = entry.runId,
                timestamp = entry.timestamp,
                agentCode = entry.agentCode,
                type = entry.type.name,
                credits = entry.credits,
                bucket = entry.bucket.name,
                summary = entry.summary,
                bilingualPivotApplied = entry.bilingualPivotApplied,
                tokensSaved = entry.tokensSaved
            )
        )
    }

    // Export PDPA 2026 JSON
    suspend fun exportAllWorkspaceJson(
        projectsList: List<ProjectEntity>,
        threadsList: List<ThreadEntity>,
        voiceList: List<VoiceSessionEntity>,
        draftsList: List<ContentDraftEntity>,
        filesList: List<WorkspaceFileEntity>,
        notesList: List<KnowledgeNote>,
        workflowsList: List<WorkflowDefinition>,
        runsList: List<WorkflowRunState>,
        ledgerList: List<LedgerEntry>,
        curSettings: SettingsEntity?
    ): String {
        val root = JSONObject()
        root.put("exportedAt", nowIso())
        root.put("complianceStandard", "PDPA 2026 · HAMOODI SI Workspace W12 Export")
        root.put("projectCount", projectsList.size)
        root.put("threadCount", threadsList.size)
        root.put("voiceSessionCount", voiceList.size)
        root.put("contentDraftCount", draftsList.size)
        root.put("fileCount", filesList.size)
        root.put("notesCount", notesList.size)
        root.put("ledgerEntryCount", ledgerList.size)
        return root.toString(2)
    }

    // Right to Erasure / Reset
    suspend fun eraseWorkspaceData(scope: String) {
        if (scope == "notes_and_voice") {
            dao.clearNotes()
            dao.clearVoiceSessions()
            return
        }
        // Full Reset
        dao.clearProjects()
        dao.clearThreads()
        dao.clearVoiceSessions()
        dao.clearContentDrafts()
        dao.clearFiles()
        dao.clearNotes()
        dao.clearWorkflows()
        dao.clearWorkflowRuns()
        dao.clearLedger()
        dao.clearSettings()
        DatabaseSeeder.seedIfEmpty(dao)
    }
}
