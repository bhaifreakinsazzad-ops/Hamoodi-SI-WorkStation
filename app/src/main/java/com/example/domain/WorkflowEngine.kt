package com.example.domain

enum class WorkflowTrigger(val label: String) {
    MANUAL("manual"),
    WEEKLY_SCHEDULE("weekly_schedule"),
    ON_UPLOAD("on_upload");

    companion object {
        fun fromString(s: String): WorkflowTrigger =
            entries.find { it.label == s || it.name.equals(s, ignoreCase = true) } ?: MANUAL
    }
}

enum class WorkflowStepStatus {
    PENDING,
    RUNNING,
    WAITING_APPROVAL,
    COMPLETED,
    REJECTED,
    BLOCKED
}

enum class WorkflowRunStatus {
    QUEUED,
    RUNNING,
    WAITING_APPROVAL,
    COMPLETED,
    REJECTED,
    FAILED
}

data class WorkflowStep(
    val id: String,
    val title: String,
    val agentCode: String, // "SI-AGENT-01", "SI-AGENT-02", "SI-AGENT-03", "WORKSPACE"
    val instruction: String,
    val requiresApproval: Boolean
)

data class WorkflowDefinition(
    val id: String,
    val name: String,
    val banglaSubtitle: String,
    val patternTag: String,
    val description: String,
    val trigger: WorkflowTrigger,
    val enabled: Boolean,
    val steps: List<WorkflowStep>,
    val createdAt: String
)

data class WorkflowRunStepLog(
    val stepId: String,
    val title: String,
    val agentCode: String,
    val status: WorkflowStepStatus,
    val outputPreview: String? = null,
    val completedAt: String? = null
)

data class WorkflowRunState(
    val id: String,
    val workflowId: String,
    val workflowName: String,
    val status: WorkflowRunStatus,
    val currentStepIndex: Int,
    val startedAt: String,
    val finishedAt: String? = null,
    val stepLogs: List<WorkflowRunStepLog>,
    val artifactSummary: String? = null
)

data class WorkflowValidationResult(
    val valid: Boolean,
    val errors: List<String>,
    val requiredAgents: List<AgentCode>
)

object WorkflowEngineLogic {
    fun validateWorkflowDefinition(workflow: WorkflowDefinition): WorkflowValidationResult {
        val errors = mutableListOf<String>()
        val requiredAgents = mutableSetOf<AgentCode>()
        val seenIds = mutableSetOf<String>()

        if (workflow.name.isBlank()) {
            errors.add("Workflow name is required.")
        }
        if (workflow.steps.isEmpty()) {
            errors.add("Workflow must include at least one step.")
        }
        if (workflow.steps.size > 10) {
            errors.add("Safe limit exceeded: maximum 10 steps per workflow.")
        }

        for (step in workflow.steps) {
            if (seenIds.contains(step.id)) {
                errors.add("Duplicate step ID detected (${step.id}): loop prevented.")
            }
            seenIds.add(step.id)

            if (step.title.isBlank()) {
                errors.add("Each workflow step requires a title.")
            }
            if (step.agentCode != "WORKSPACE") {
                AgentCode.fromString(step.agentCode)?.let { requiredAgents.add(it) }
            }
        }

        return WorkflowValidationResult(
            valid = errors.isEmpty(),
            errors = errors,
            requiredAgents = requiredAgents.toList()
        )
    }

    fun createWorkflowRun(
        workflow: WorkflowDefinition,
        runId: String,
        nowIso: String
    ): WorkflowRunState {
        return WorkflowRunState(
            id = runId,
            workflowId = workflow.id,
            workflowName = workflow.name,
            status = WorkflowRunStatus.QUEUED,
            currentStepIndex = 0,
            startedAt = nowIso,
            stepLogs = workflow.steps.map { step ->
                WorkflowRunStepLog(
                    stepId = step.id,
                    title = step.title,
                    agentCode = step.agentCode,
                    status = WorkflowStepStatus.PENDING
                )
            }
        )
    }

    fun advanceWorkflowRun(
        run: WorkflowRunState,
        workflow: WorkflowDefinition,
        nowIso: String,
        stepOutputGenerator: ((WorkflowStep, Int) -> String)? = null
    ): WorkflowRunState {
        val nextLogs = run.stepLogs.toMutableList()
        var idx = run.currentStepIndex

        while (idx < workflow.steps.size) {
            val step = workflow.steps[idx]
            val log = nextLogs[idx]

            if (step.requiresApproval && log.status != WorkflowStepStatus.COMPLETED) {
                nextLogs[idx] = log.copy(
                    status = WorkflowStepStatus.WAITING_APPROVAL,
                    outputPreview = log.outputPreview
                        ?: "Paused at Human Approval Gate (W09/A07) before executing \"${step.title}\"."
                )
                return run.copy(
                    status = WorkflowRunStatus.WAITING_APPROVAL,
                    currentStepIndex = idx,
                    stepLogs = nextLogs
                )
            }

            val preview = stepOutputGenerator?.invoke(step, idx)
                ?: "Executed \"${step.title}\" via ${step.agentCode}."

            nextLogs[idx] = log.copy(
                status = WorkflowStepStatus.COMPLETED,
                outputPreview = preview,
                completedAt = nowIso
            )
            idx += 1
        }

        return run.copy(
            status = WorkflowRunStatus.COMPLETED,
            currentStepIndex = workflow.steps.size,
            finishedAt = nowIso,
            stepLogs = nextLogs,
            artifactSummary = "Completed ${workflow.steps.size} steps for \"${workflow.name}\" with human governance intact."
        )
    }

    fun resolveApprovalGate(
        run: WorkflowRunState,
        workflow: WorkflowDefinition,
        approved: Boolean,
        nowIso: String,
        stepOutputGenerator: ((WorkflowStep, Int) -> String)? = null
    ): WorkflowRunState {
        if (run.status != WorkflowRunStatus.WAITING_APPROVAL) return run

        val idx = run.currentStepIndex
        val step = workflow.steps[idx]
        val nextLogs = run.stepLogs.toMutableList()

        if (!approved) {
            nextLogs[idx] = nextLogs[idx].copy(
                status = WorkflowStepStatus.REJECTED,
                outputPreview = "Rejected by human reviewer at \"${step.title}\". No downstream side-effects executed.",
                completedAt = nowIso
            )
            return run.copy(
                status = WorkflowRunStatus.REJECTED,
                finishedAt = nowIso,
                stepLogs = nextLogs
            )
        }

        val preview = stepOutputGenerator?.invoke(step, idx)
            ?: "Approved & executed \"${step.title}\" via ${step.agentCode}."

        nextLogs[idx] = nextLogs[idx].copy(
            status = WorkflowStepStatus.COMPLETED,
            outputPreview = preview,
            completedAt = nowIso
        )

        val continued = run.copy(
            status = WorkflowRunStatus.RUNNING,
            currentStepIndex = idx + 1,
            stepLogs = nextLogs
        )

        return advanceWorkflowRun(continued, workflow, nowIso, stepOutputGenerator)
    }
}
