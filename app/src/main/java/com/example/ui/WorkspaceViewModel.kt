package com.example.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.local.ChatMessage
import com.example.data.local.ContentDraftEntity
import com.example.data.local.ContentVersion
import com.example.data.local.JsonConverters
import com.example.data.local.ProjectEntity
import com.example.data.local.SettingsEntity
import com.example.data.local.ThreadEntity
import com.example.data.local.VoiceSessionEntity
import com.example.data.local.WorkspaceFileEntity
import com.example.domain.AddOnId
import com.example.domain.AgentCode
import com.example.domain.CatalogData
import com.example.domain.EntitlementsLogic
import com.example.domain.KnowledgeNote
import com.example.domain.LedgerBucket
import com.example.domain.LedgerEntry
import com.example.domain.LedgerLogic
import com.example.domain.LedgerPostingType
import com.example.domain.PlanId
import com.example.domain.RoutingNode
import com.example.domain.UsageCounters
import com.example.domain.WorkflowDefinition
import com.example.domain.WorkflowEngineLogic
import com.example.domain.WorkflowRunState
import com.example.domain.WorkflowRunStatus
import com.example.domain.WorkflowStep
import com.example.domain.WorkflowTrigger
import com.example.repository.AiRepository
import kotlin.math.max
import com.example.repository.WorkspaceRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

data class HandoffIntent(
    val sourceAgent: String,
    val targetRoute: String,
    val title: String? = null,
    val text: String,
    val autoSubmit: Boolean = false
)

class WorkspaceViewModel(
    private val repository: WorkspaceRepository,
    private val aiRepository: AiRepository
) : ViewModel() {

    init {
        viewModelScope.launch {
            repository.initialize()
        }
    }

    val projects = repository.projects.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val threads = repository.threads.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val voiceSessions = repository.voiceSessions.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val contentDrafts = repository.contentDrafts.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val files = repository.files.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val notes = repository.notes.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val workflows = repository.workflows.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val workflowRuns = repository.workflowRuns.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val ledger = repository.ledger.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val settings = repository.settings.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)

    private val _pendingHandoff = MutableStateFlow<HandoffIntent?>(null)
    val pendingHandoff: StateFlow<HandoffIntent?> = _pendingHandoff.asStateFlow()

    private val _isGenerating = MutableStateFlow(false)
    val isGenerating: StateFlow<Boolean> = _isGenerating.asStateFlow()

    private val _statusMessage = MutableStateFlow<String?>(null)
    val statusMessage: StateFlow<String?> = _statusMessage.asStateFlow()

    private val _errorMessage = MutableStateFlow<String?>(null)
    val errorMessage: StateFlow<String?> = _errorMessage.asStateFlow()

    private fun nowIso(): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.format(Date())
    }

    fun setPendingHandoff(intent: HandoffIntent?) {
        _pendingHandoff.value = intent
    }

    fun clearMessages() {
        _statusMessage.value = null
        _errorMessage.value = null
    }

    fun setActiveProject(id: String) {
        viewModelScope.launch {
            repository.setActiveProject(id)
        }
    }

    fun createProject(name: String, banglaTag: String, description: String, instructions: String) {
        viewModelScope.launch {
            val p = repository.createProject(name, banglaTag, description, instructions)
            _statusMessage.value = "Created project \"${p.name}\"."
        }
    }

    fun toggleMilestone(projectId: String, milestoneId: String) {
        viewModelScope.launch {
            repository.toggleMilestoneStatus(projectId, milestoneId, projects.value)
        }
    }

    fun setActivePlan(planId: PlanId) {
        viewModelScope.launch {
            repository.setActivePlan(planId)
            _statusMessage.value = "Switched to ${planId.id} plan."
        }
    }

    fun updateAddOnQty(addOnId: AddOnId, delta: Int) {
        viewModelScope.launch {
            repository.updateAddOnQuantity(addOnId, delta)
        }
    }

    fun updateRoutingSettings(
        routingNode: RoutingNode? = null,
        bilingualPivotEnabled: Boolean? = null,
        maxCreditsPerRun: Int? = null,
        pdpaTelemetryOptOut: Boolean? = null,
        voiceRetentionDays: Int? = null
    ) {
        viewModelScope.launch {
            repository.updateRoutingSettings(
                routingNode,
                bilingualPivotEnabled,
                maxCreditsPerRun,
                pdpaTelemetryOptOut,
                voiceRetentionDays
            )
        }
    }

    // SI-AGENT-01 Conversation
    fun sendConversationPrompt(
        threadId: String?,
        prompt: String,
        selectedFileIds: List<String>
    ) {
        val curSettings = settings.value ?: return
        val planId = PlanId.fromString(curSettings.activePlanId)
        val addOns = JsonConverters.parseAddOns(curSettings.activeAddOnsJson)
        val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

        val check = EntitlementsLogic.checkAgentEntitlement(
            entitlements,
            AgentCode.SI_AGENT_01,
            repository.getUsageCounters(curSettings)
        )
        if (!check.allowed) {
            _errorMessage.value = check.reason
            return
        }

        val routingNode = runCatching { RoutingNode.valueOf(curSettings.routingNode) }.getOrDefault(RoutingNode.STANDARD)
        val analysis = LedgerLogic.analyzeBilingualPivot(prompt, curSettings.bilingualPivotEnabled, routingNode)
        val breaker = LedgerLogic.checkRunawayCircuitBreaker(analysis.estimatedCredits, curSettings.maxCreditsPerRun)
        if (!breaker.allowed) {
            _errorMessage.value = breaker.reason
            return
        }

        viewModelScope.launch {
            _isGenerating.value = true
            _errorMessage.value = null
            val now = nowIso()
            val runId = "run-conv-${System.currentTimeMillis()}"

            // 1. Post HOLD in Ledger
            repository.appendLedgerEntry(
                LedgerEntry(
                    id = "led-hold-${System.currentTimeMillis()}",
                    runId = runId,
                    timestamp = now,
                    agentCode = "SI-AGENT-01",
                    type = LedgerPostingType.HOLD,
                    credits = analysis.estimatedCredits,
                    bucket = LedgerBucket.SUBSCRIPTION,
                    summary = "Pre-flight hold · ${prompt.take(48)}",
                    bilingualPivotApplied = curSettings.bilingualPivotEnabled,
                    tokensSaved = 0
                )
            )

            val activeProj = projects.value.find { it.id == curSettings.activeProjectId } ?: projects.value.firstOrNull()
            var thread = threads.value.find { it.id == threadId }
            if (thread == null) {
                thread = ThreadEntity(
                    id = "thread-${System.currentTimeMillis()}",
                    projectId = curSettings.activeProjectId,
                    title = prompt.take(50),
                    instructions = activeProj?.instructions ?: "",
                    messagesJson = "[]",
                    updatedAt = now
                )
            }

            val userMsg = ChatMessage(
                id = "msg-u-${System.currentTimeMillis()}",
                role = "user",
                content = prompt,
                createdAt = now
            )
            val currentMsgs = JsonConverters.parseMessages(thread.messagesJson).toMutableList()
            currentMsgs.add(userMsg)

            repository.upsertThread(
                thread.copy(
                    messagesJson = JsonConverters.serializeMessages(currentMsgs),
                    updatedAt = now
                )
            )

            // Grounded sources
            val grounded = files.value
                .filter { selectedFileIds.contains(it.id) }
                .map { Pair(it.name, it.content) }

            try {
                val response = aiRepository.generateConversation(
                    prompt = prompt,
                    instructions = thread.instructions,
                    history = currentMsgs.takeLast(6).map { Pair(it.role, it.content) },
                    groundedSources = grounded,
                    bilingualPivot = curSettings.bilingualPivotEnabled,
                    routingNode = routingNode,
                    projectName = activeProj?.name
                )

                val finishNow = nowIso()
                val assistantMsg = ChatMessage(
                    id = "msg-a-${System.currentTimeMillis()}",
                    role = "assistant",
                    content = response.text,
                    citations = response.citationsUsed,
                    modelUsed = response.model,
                    tokensSaved = analysis.tokensSaved,
                    createdAt = finishNow
                )
                currentMsgs.add(assistantMsg)

                repository.upsertThread(
                    thread.copy(
                        messagesJson = JsonConverters.serializeMessages(currentMsgs),
                        updatedAt = finishNow
                    )
                )

                // 2. Post SETTLE in Ledger
                repository.appendLedgerEntry(
                    LedgerEntry(
                        id = "led-settle-${System.currentTimeMillis()}",
                        runId = runId,
                        timestamp = finishNow,
                        agentCode = "SI-AGENT-01",
                        type = LedgerPostingType.SETTLE,
                        credits = analysis.estimatedCredits,
                        bucket = LedgerBucket.SUBSCRIPTION,
                        summary = "Settled · ${response.model} (${response.citationsUsed.size} sources)",
                        bilingualPivotApplied = curSettings.bilingualPivotEnabled,
                        tokensSaved = analysis.tokensSaved
                    )
                )

                repository.incrementUsage(standardReplies = 1)
            } catch (e: Exception) {
                // Post RELEASE
                val errNow = nowIso()
                repository.appendLedgerEntry(
                    LedgerEntry(
                        id = "led-rel-${System.currentTimeMillis()}",
                        runId = runId,
                        timestamp = errNow,
                        agentCode = "SI-AGENT-01",
                        type = LedgerPostingType.RELEASE,
                        credits = analysis.estimatedCredits,
                        bucket = LedgerBucket.SUBSCRIPTION,
                        summary = "Released hold · ${e.message?.take(50)}",
                        bilingualPivotApplied = false,
                        tokensSaved = 0
                    )
                )
                _errorMessage.value = e.message
            } finally {
                _isGenerating.value = false
            }
        }
    }

    fun deleteThread(id: String) {
        viewModelScope.launch {
            repository.deleteThread(id)
        }
    }

    // SI-AGENT-02 Voice
    fun saveVoiceSession(title: String, transcript: String, language: String, durationSec: Int) {
        val curSettings = settings.value ?: return
        val planId = PlanId.fromString(curSettings.activePlanId)
        val addOns = JsonConverters.parseAddOns(curSettings.activeAddOnsJson)
        val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

        val check = EntitlementsLogic.checkAgentEntitlement(
            entitlements,
            AgentCode.SI_AGENT_02,
            repository.getUsageCounters(curSettings)
        )
        if (!check.allowed) {
            _errorMessage.value = check.reason
            return
        }

        viewModelScope.launch {
            val now = nowIso()
            val runId = "run-voice-${System.currentTimeMillis()}"
            val duration = max(15, durationSec)
            val minutes = ((duration / 60.0) * 10.0).toInt() / 10.0

            val session = VoiceSessionEntity(
                id = "voice-${System.currentTimeMillis()}",
                projectId = curSettings.activeProjectId,
                title = title.ifBlank { "Voice Session ($language)" },
                language = language,
                durationSec = duration,
                transcript = transcript.trim(),
                retentionDays = curSettings.voiceRetentionDays,
                createdAt = now
            )
            repository.addVoiceSession(session)
            repository.incrementUsage(voiceMinutes = max(0.5, minutes))

            repository.appendLedgerEntry(
                LedgerEntry(
                    id = "led-v-${System.currentTimeMillis()}",
                    runId = runId,
                    timestamp = now,
                    agentCode = "SI-AGENT-02",
                    type = LedgerPostingType.SETTLE,
                    credits = max(1, (minutes + 0.5).toInt()),
                    bucket = LedgerBucket.SUBSCRIPTION,
                    summary = "Voice transcript saved · ${session.title} (${duration}s)",
                    bilingualPivotApplied = language.startsWith("bn") && curSettings.bilingualPivotEnabled,
                    tokensSaved = if (language.startsWith("bn")) 48 else 0
                )
            )
            _statusMessage.value = "Saved voice session to archive."
        }
    }

    fun deleteVoiceSession(id: String) {
        viewModelScope.launch {
            repository.deleteVoiceSession(id)
        }
    }

    fun synthesizeVoiceHandoff(session: VoiceSessionEntity, target: String) {
        viewModelScope.launch {
            _isGenerating.value = true
            try {
                val res = aiRepository.generateVoiceHandoff(session.transcript, session.language, target)
                val updated = session.copy(handoffBrief = res.text)
                repository.updateVoiceSession(updated)
                _statusMessage.value = "Generated structured brief for \"${session.title}\"."
            } catch (e: Exception) {
                _errorMessage.value = e.message
            } finally {
                _isGenerating.value = false
            }
        }
    }

    // SI-AGENT-03 Content Studio
    fun createContentDraft(title: String, format: String, targetLang: String, brief: String, brandVoice: String) {
        val curSettings = settings.value ?: return
        viewModelScope.launch {
            val now = nowIso()
            val verId = "ver-${System.currentTimeMillis()}"
            val draft = ContentDraftEntity(
                id = "draft-${System.currentTimeMillis()}",
                projectId = curSettings.activeProjectId,
                title = title.ifBlank { "Untitled Content Draft" },
                format = format,
                targetLanguage = targetLang,
                brief = brief,
                brandVoice = brandVoice,
                activeVersionId = verId,
                updatedAt = now,
                versionsJson = JsonConverters.serializeVersions(
                    listOf(
                        ContentVersion(verId, "v1 · Initial Draft", "# ${title.ifBlank { "New Draft" }}\n\nStart writing or generate from brief.", now)
                    )
                )
            )
            repository.upsertContentDraft(draft)
            _statusMessage.value = "Created draft \"${draft.title}\"."
        }
    }

    fun saveContentVersion(draft: ContentDraftEntity, body: String, label: String? = null) {
        viewModelScope.launch {
            val now = nowIso()
            val versions = JsonConverters.parseVersions(draft.versionsJson).toMutableList()
            val nextNum = versions.size + 1
            val newVer = ContentVersion(
                id = "ver-${System.currentTimeMillis()}",
                label = label ?: "v$nextNum · Snapshot",
                body = body,
                createdAt = now
            )
            versions.add(newVer)
            repository.upsertContentDraft(
                draft.copy(
                    versionsJson = JsonConverters.serializeVersions(versions),
                    activeVersionId = newVer.id,
                    updatedAt = now
                )
            )
            _statusMessage.value = "Saved ${newVer.label}."
        }
    }

    fun deleteContentDraft(id: String) {
        viewModelScope.launch {
            repository.deleteContentDraft(id)
        }
    }

    fun transformContent(
        draft: ContentDraftEntity,
        action: String,
        currentText: String
    ) {
        val curSettings = settings.value ?: return
        val planId = PlanId.fromString(curSettings.activePlanId)
        val addOns = JsonConverters.parseAddOns(curSettings.activeAddOnsJson)
        val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

        val check = EntitlementsLogic.checkAgentEntitlement(
            entitlements,
            AgentCode.SI_AGENT_03,
            repository.getUsageCounters(curSettings)
        )
        if (!check.allowed) {
            _errorMessage.value = check.reason
            return
        }

        viewModelScope.launch {
            _isGenerating.value = true
            val now = nowIso()
            val runId = "run-content-${System.currentTimeMillis()}"

            repository.appendLedgerEntry(
                LedgerEntry(
                    id = "led-chold-${System.currentTimeMillis()}",
                    runId = runId,
                    timestamp = now,
                    agentCode = "SI-AGENT-03",
                    type = LedgerPostingType.HOLD,
                    credits = 2,
                    bucket = LedgerBucket.SUBSCRIPTION,
                    summary = "Pre-flight hold · Content $action",
                    bilingualPivotApplied = curSettings.bilingualPivotEnabled,
                    tokensSaved = 0
                )
            )

            try {
                val res = aiRepository.generateContent(
                    brief = draft.brief,
                    currentDraft = currentText,
                    format = draft.format,
                    action = action,
                    brandVoice = draft.brandVoice,
                    targetLanguage = draft.targetLanguage
                )

                val finishNow = nowIso()
                val versions = JsonConverters.parseVersions(draft.versionsJson).toMutableList()
                val nextNum = versions.size + 1
                val newVer = ContentVersion(
                    id = "ver-${System.currentTimeMillis()}",
                    label = "v$nextNum · AI $action",
                    body = res.text,
                    createdAt = finishNow
                )
                versions.add(newVer)

                repository.upsertContentDraft(
                    draft.copy(
                        versionsJson = JsonConverters.serializeVersions(versions),
                        activeVersionId = newVer.id,
                        updatedAt = finishNow
                    )
                )

                repository.appendLedgerEntry(
                    LedgerEntry(
                        id = "led-csettle-${System.currentTimeMillis()}",
                        runId = runId,
                        timestamp = finishNow,
                        agentCode = "SI-AGENT-03",
                        type = LedgerPostingType.SETTLE,
                        credits = 2,
                        bucket = LedgerBucket.SUBSCRIPTION,
                        summary = "Settled · Content $action (${res.model})",
                        bilingualPivotApplied = curSettings.bilingualPivotEnabled,
                        tokensSaved = if (draft.targetLanguage != "English") 54 else 0
                    )
                )

                repository.incrementUsage(contentCredits = 1)
                _statusMessage.value = "Generated $action version."
            } catch (e: Exception) {
                repository.appendLedgerEntry(
                    LedgerEntry(
                        id = "led-crel-${System.currentTimeMillis()}",
                        runId = runId,
                        timestamp = nowIso(),
                        agentCode = "SI-AGENT-03",
                        type = LedgerPostingType.RELEASE,
                        credits = 2,
                        bucket = LedgerBucket.SUBSCRIPTION,
                        summary = "Released hold · ${e.message?.take(50)}",
                        bilingualPivotApplied = false,
                        tokensSaved = 0
                    )
                )
                _errorMessage.value = e.message
            } finally {
                _isGenerating.value = false
            }
        }
    }

    // Automations (কামের Flow)
    fun runWorkflow(workflow: WorkflowDefinition) {
        val curSettings = settings.value ?: return
        val planId = PlanId.fromString(curSettings.activePlanId)
        val addOns = JsonConverters.parseAddOns(curSettings.activeAddOnsJson)
        val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

        val validation = WorkflowEngineLogic.validateWorkflowDefinition(workflow)
        if (!validation.valid) {
            _errorMessage.value = validation.errors.joinToString(" ")
            return
        }

        val entCheck = EntitlementsLogic.checkWorkflowEntitlement(
            entitlements,
            validation.requiredAgents,
            workflow.steps.size,
            repository.getUsageCounters(curSettings)
        )
        if (!entCheck.allowed) {
            _errorMessage.value = entCheck.reason
            return
        }

        viewModelScope.launch {
            val now = nowIso()
            val runId = "wfrun-${System.currentTimeMillis()}"
            val initial = WorkflowEngineLogic.createWorkflowRun(workflow, runId, now)
            val advanced = WorkflowEngineLogic.advanceWorkflowRun(
                initial,
                workflow,
                now,
                stepOutputGenerator = { step, idx ->
                    "Step ${idx + 1} (${step.agentCode}) executed: ${step.instruction}"
                }
            )

            repository.upsertWorkflowRun(advanced)

            repository.appendLedgerEntry(
                LedgerEntry(
                    id = "led-wf-${System.currentTimeMillis()}",
                    runId = runId,
                    timestamp = now,
                    agentCode = "AUTOMATION",
                    type = if (advanced.status == WorkflowRunStatus.COMPLETED) LedgerPostingType.SETTLE else LedgerPostingType.HOLD,
                    credits = workflow.steps.size,
                    bucket = LedgerBucket.SUBSCRIPTION,
                    summary = "${workflow.name} · ${if (advanced.status == WorkflowRunStatus.WAITING_APPROVAL) "Paused at Human Approval Gate" else "Completed"}",
                    bilingualPivotApplied = curSettings.bilingualPivotEnabled,
                    tokensSaved = if (curSettings.bilingualPivotEnabled) 35 else 0
                )
            )

            if (advanced.status == WorkflowRunStatus.COMPLETED) {
                repository.incrementUsage(automationSteps = workflow.steps.size)
                _statusMessage.value = "Workflow \"${workflow.name}\" completed."
            } else {
                _statusMessage.value = "Paused at Human Approval Gate (W09)."
            }
        }
    }

    fun resolveApprovalGate(run: WorkflowRunState, workflow: WorkflowDefinition, approved: Boolean) {
        viewModelScope.launch {
            val now = nowIso()
            val resolved = WorkflowEngineLogic.resolveApprovalGate(
                run,
                workflow,
                approved,
                now,
                stepOutputGenerator = { step, idx ->
                    "Step ${idx + 1} (${step.agentCode}) approved & executed: ${step.instruction}"
                }
            )
            repository.upsertWorkflowRun(resolved)

            if (!approved) {
                repository.appendLedgerEntry(
                    LedgerEntry(
                        id = "led-wrel-${System.currentTimeMillis()}",
                        runId = resolved.id,
                        timestamp = now,
                        agentCode = "AUTOMATION",
                        type = LedgerPostingType.RELEASE,
                        credits = workflow.steps.size,
                        bucket = LedgerBucket.SUBSCRIPTION,
                        summary = "Released · Reviewer rejected \"${workflow.name}\"",
                        bilingualPivotApplied = false,
                        tokensSaved = 0
                    )
                )
                _statusMessage.value = "Workflow \"${workflow.name}\" halted. Held credits released."
            } else if (resolved.status == WorkflowRunStatus.COMPLETED) {
                repository.incrementUsage(automationSteps = workflow.steps.size)
                _statusMessage.value = "Approved and completed \"${workflow.name}\"."
            } else {
                _statusMessage.value = "Step approved. Next gate ready."
            }
        }
    }

    fun draftWorkflowWithAi(goal: String) {
        viewModelScope.launch {
            _isGenerating.value = true
            try {
                val res = aiRepository.generateWorkflowDraft(goal)
                val wf = WorkflowDefinition(
                    id = "wf-ai-${System.currentTimeMillis()}",
                    name = res.name,
                    banglaSubtitle = res.banglaSubtitle,
                    patternTag = "AI Draft (A02)",
                    description = res.description,
                    trigger = WorkflowTrigger.fromString(res.trigger),
                    enabled = true,
                    steps = res.steps,
                    createdAt = nowIso()
                )
                repository.upsertWorkflow(wf)
                _statusMessage.value = "Drafted \"${wf.name}\" via AI."
            } catch (e: Exception) {
                _errorMessage.value = e.message
            } finally {
                _isGenerating.value = false
            }
        }
    }

    fun addManualStepToWorkflow(workflow: WorkflowDefinition, title: String, agentCode: String, requiresApproval: Boolean) {
        val newStep = WorkflowStep(
            id = "st-${System.currentTimeMillis()}",
            title = title.trim(),
            agentCode = agentCode,
            instruction = "Execute $title via $agentCode.",
            requiresApproval = requiresApproval
        )
        val updated = workflow.copy(steps = workflow.steps + newStep)
        viewModelScope.launch {
            repository.upsertWorkflow(updated)
            _statusMessage.value = "Added step \"$title\"."
        }
    }

    // Second Brain (Synthetic ঘিলু)
    fun saveNote(id: String?, title: String, body: String, tags: List<String>) {
        val curSettings = settings.value ?: return
        viewModelScope.launch {
            val note = KnowledgeNote(
                id = id ?: "note-${System.currentTimeMillis()}",
                projectId = curSettings.activeProjectId,
                title = title.trim(),
                body = body.trim(),
                tags = tags,
                updatedAt = nowIso()
            )
            repository.upsertNote(note)
            _statusMessage.value = "Saved note \"${note.title}\"."
        }
    }

    fun deleteNote(id: String) {
        viewModelScope.launch {
            repository.deleteNote(id)
        }
    }

    fun addFile(name: String, content: String, mimeType: String) {
        val curSettings = settings.value ?: return
        viewModelScope.launch {
            val f = WorkspaceFileEntity(
                id = "file-${System.currentTimeMillis()}",
                projectId = curSettings.activeProjectId,
                name = name,
                mimeType = mimeType,
                sizeBytes = content.length.toLong(),
                content = content,
                kind = "uploaded",
                createdAt = nowIso()
            )
            repository.addFile(f)
            _statusMessage.value = "Uploaded \"$name\"."
        }
    }

    fun deleteFile(id: String) {
        viewModelScope.launch {
            repository.deleteFile(id)
        }
    }

    // Export & Erase
    fun exportJson(onResult: (String) -> Unit) {
        viewModelScope.launch {
            val json = repository.exportAllWorkspaceJson(
                projects.value,
                threads.value,
                voiceSessions.value,
                contentDrafts.value,
                files.value,
                notes.value,
                workflows.value,
                workflowRuns.value,
                ledger.value,
                settings.value
            )
            onResult(json)
        }
    }

    fun eraseData(scope: String) {
        viewModelScope.launch {
            repository.eraseWorkspaceData(scope)
            _statusMessage.value = if (scope == "notes_and_voice") {
                "Erased all notes and voice transcripts (Right to Erasure)."
            } else {
                "Reset workspace to initial seed state."
            }
        }
    }
}
