package com.example.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface WorkspaceDao {
    // Projects
    @Query("SELECT * FROM projects ORDER BY updatedAt DESC")
    fun getAllProjects(): Flow<List<ProjectEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProject(project: ProjectEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProjects(projects: List<ProjectEntity>)

    @Query("DELETE FROM projects WHERE id = :id")
    suspend fun deleteProjectById(id: String)

    // Threads
    @Query("SELECT * FROM threads ORDER BY updatedAt DESC")
    fun getAllThreads(): Flow<List<ThreadEntity>>

    @Query("SELECT * FROM threads WHERE projectId = :projectId ORDER BY updatedAt DESC")
    fun getThreadsByProject(projectId: String): Flow<List<ThreadEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertThread(thread: ThreadEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertThreads(threads: List<ThreadEntity>)

    @Query("DELETE FROM threads WHERE id = :id")
    suspend fun deleteThreadById(id: String)

    // Voice Sessions
    @Query("SELECT * FROM voice_sessions ORDER BY createdAt DESC")
    fun getAllVoiceSessions(): Flow<List<VoiceSessionEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertVoiceSession(session: VoiceSessionEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertVoiceSessions(sessions: List<VoiceSessionEntity>)

    @Query("DELETE FROM voice_sessions WHERE id = :id")
    suspend fun deleteVoiceSessionById(id: String)

    @Query("DELETE FROM voice_sessions")
    suspend fun clearVoiceSessions()

    // Content Drafts
    @Query("SELECT * FROM content_drafts ORDER BY updatedAt DESC")
    fun getAllContentDrafts(): Flow<List<ContentDraftEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertContentDraft(draft: ContentDraftEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertContentDrafts(drafts: List<ContentDraftEntity>)

    @Query("DELETE FROM content_drafts WHERE id = :id")
    suspend fun deleteContentDraftById(id: String)

    // Files
    @Query("SELECT * FROM files ORDER BY createdAt DESC")
    fun getAllFiles(): Flow<List<WorkspaceFileEntity>>

    @Query("SELECT * FROM files WHERE projectId = :projectId ORDER BY createdAt DESC")
    fun getFilesByProject(projectId: String): Flow<List<WorkspaceFileEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFile(file: WorkspaceFileEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertFiles(files: List<WorkspaceFileEntity>)

    @Query("DELETE FROM files WHERE id = :id")
    suspend fun deleteFileById(id: String)

    // Notes
    @Query("SELECT * FROM notes ORDER BY updatedAt DESC")
    fun getAllNotes(): Flow<List<KnowledgeNoteEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNote(note: KnowledgeNoteEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertNotes(notes: List<KnowledgeNoteEntity>)

    @Query("DELETE FROM notes WHERE id = :id")
    suspend fun deleteNoteById(id: String)

    @Query("DELETE FROM notes")
    suspend fun clearNotes()

    // Workflows
    @Query("SELECT * FROM workflows ORDER BY createdAt ASC")
    fun getAllWorkflows(): Flow<List<WorkflowEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkflow(workflow: WorkflowEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkflows(workflows: List<WorkflowEntity>)

    @Query("DELETE FROM workflows WHERE id = :id")
    suspend fun deleteWorkflowById(id: String)

    // Workflow Runs
    @Query("SELECT * FROM workflow_runs ORDER BY startedAt DESC")
    fun getAllWorkflowRuns(): Flow<List<WorkflowRunEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkflowRun(run: WorkflowRunEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertWorkflowRuns(runs: List<WorkflowRunEntity>)

    // Ledger
    @Query("SELECT * FROM ledger ORDER BY timestamp DESC")
    fun getAllLedgerEntries(): Flow<List<LedgerEntryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLedgerEntry(entry: LedgerEntryEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLedgerEntries(entries: List<LedgerEntryEntity>)

    // Settings
    @Query("SELECT * FROM settings WHERE id = 'singleton' LIMIT 1")
    fun getSettings(): Flow<SettingsEntity?>

    @Query("SELECT * FROM settings WHERE id = 'singleton' LIMIT 1")
    suspend fun getSettingsSync(): SettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertSettings(settings: SettingsEntity)

    // Reset all tables
    @Query("DELETE FROM projects")
    suspend fun clearProjects()

    @Query("DELETE FROM threads")
    suspend fun clearThreads()

    @Query("DELETE FROM content_drafts")
    suspend fun clearContentDrafts()

    @Query("DELETE FROM files")
    suspend fun clearFiles()

    @Query("DELETE FROM workflows")
    suspend fun clearWorkflows()

    @Query("DELETE FROM workflow_runs")
    suspend fun clearWorkflowRuns()

    @Query("DELETE FROM ledger")
    suspend fun clearLedger()

    @Query("DELETE FROM settings")
    suspend fun clearSettings()
}
