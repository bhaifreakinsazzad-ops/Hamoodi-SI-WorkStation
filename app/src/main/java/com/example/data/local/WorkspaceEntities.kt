package com.example.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "projects")
data class ProjectEntity(
    @PrimaryKey val id: String,
    val name: String,
    val banglaTag: String,
    val description: String,
    val instructions: String,
    val milestonesJson: String, // serialized list of ProjectMilestone
    val updatedAt: String
)

@Entity(tableName = "threads")
data class ThreadEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val title: String,
    val instructions: String,
    val messagesJson: String, // serialized list of ChatMessage
    val updatedAt: String
)

@Entity(tableName = "voice_sessions")
data class VoiceSessionEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val title: String,
    val language: String, // "bn-BD", "en-US"
    val durationSec: Int,
    val transcript: String,
    val retentionDays: Int,
    val handoffBrief: String? = null,
    val createdAt: String
)

@Entity(tableName = "content_drafts")
data class ContentDraftEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val title: String,
    val format: String, // "Blog Post", etc.
    val targetLanguage: String, // "Bilingual", "English", "Bangla"
    val brief: String,
    val brandVoice: String,
    val versionsJson: String, // serialized list of ContentVersion
    val activeVersionId: String,
    val updatedAt: String
)

@Entity(tableName = "files")
data class WorkspaceFileEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val name: String,
    val mimeType: String,
    val sizeBytes: Long,
    val content: String,
    val kind: String, // "uploaded", "artifact"
    val createdAt: String
)

@Entity(tableName = "notes")
data class KnowledgeNoteEntity(
    @PrimaryKey val id: String,
    val projectId: String,
    val title: String,
    val body: String,
    val tagsCsv: String,
    val updatedAt: String
)

@Entity(tableName = "workflows")
data class WorkflowEntity(
    @PrimaryKey val id: String,
    val name: String,
    val banglaSubtitle: String,
    val patternTag: String,
    val description: String,
    val trigger: String, // "manual", "weekly_schedule", "on_upload"
    val enabled: Boolean,
    val stepsJson: String, // serialized list of WorkflowStep
    val createdAt: String
)

@Entity(tableName = "workflow_runs")
data class WorkflowRunEntity(
    @PrimaryKey val id: String,
    val workflowId: String,
    val workflowName: String,
    val status: String,
    val currentStepIndex: Int,
    val startedAt: String,
    val finishedAt: String? = null,
    val stepLogsJson: String, // serialized list of WorkflowRunStepLog
    val artifactSummary: String? = null
)

@Entity(tableName = "ledger")
data class LedgerEntryEntity(
    @PrimaryKey val id: String,
    val runId: String,
    val timestamp: String,
    val agentCode: String,
    val type: String, // "HOLD", "SETTLE", "RELEASE"
    val credits: Int,
    val bucket: String,
    val summary: String,
    val bilingualPivotApplied: Boolean,
    val tokensSaved: Int
)

@Entity(tableName = "settings")
data class SettingsEntity(
    @PrimaryKey val id: String = "singleton",
    val activeProjectId: String,
    val activePlanId: String,
    val activeAddOnsJson: String, // e.g. {"addon-conversation": 1}
    val routingNode: String, // "STANDARD", "ULTRA"
    val bilingualPivotEnabled: Boolean,
    val maxCreditsPerRun: Int,
    val pdpaTelemetryOptOut: Boolean,
    val voiceRetentionDays: Int,
    val standardRepliesUsed: Int,
    val voiceMinutesUsed: Double,
    val contentCreditsUsed: Int,
    val automationStepsUsed: Int
)
