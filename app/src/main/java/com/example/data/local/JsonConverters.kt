package com.example.data.local

import com.example.domain.AddOnId
import com.example.domain.WorkflowStep
import com.example.domain.WorkflowRunStepLog
import com.example.domain.WorkflowStepStatus
import org.json.JSONArray
import org.json.JSONObject

data class ProjectMilestone(
    val id: String,
    val title: String,
    val ownerAgent: String,
    val status: String, // "done", "in_progress", "planned"
    val dueLabel: String
)

data class ChatMessage(
    val id: String,
    val role: String, // "user", "assistant", "system"
    val content: String,
    val citations: List<String> = emptyList(),
    val modelUsed: String? = null,
    val tokensSaved: Int = 0,
    val createdAt: String
)

data class ContentVersion(
    val id: String,
    val label: String,
    val body: String,
    val createdAt: String
)

object JsonConverters {
    fun parseMilestones(json: String): List<ProjectMilestone> {
        val result = mutableListOf<ProjectMilestone>()
        try {
            val arr = JSONArray(json)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                result.add(
                    ProjectMilestone(
                        id = obj.optString("id", "m-$i"),
                        title = obj.optString("title", ""),
                        ownerAgent = obj.optString("ownerAgent", "SI-AGENT-01"),
                        status = obj.optString("status", "planned"),
                        dueLabel = obj.optString("dueLabel", "")
                    )
                )
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeMilestones(list: List<ProjectMilestone>): String {
        val arr = JSONArray()
        for (m in list) {
            val obj = JSONObject()
            obj.put("id", m.id)
            obj.put("title", m.title)
            obj.put("ownerAgent", m.ownerAgent)
            obj.put("status", m.status)
            obj.put("dueLabel", m.dueLabel)
            arr.put(obj)
        }
        return arr.toString()
    }

    fun parseMessages(json: String): List<ChatMessage> {
        val result = mutableListOf<ChatMessage>()
        try {
            val arr = JSONArray(json)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val citArr = obj.optJSONArray("citations")
                val citations = mutableListOf<String>()
                if (citArr != null) {
                    for (c in 0 until citArr.length()) {
                        citations.add(citArr.getString(c))
                    }
                }
                result.add(
                    ChatMessage(
                        id = obj.optString("id", "msg-$i"),
                        role = obj.optString("role", "user"),
                        content = obj.optString("content", ""),
                        citations = citations,
                        modelUsed = obj.optString("modelUsed", null),
                        tokensSaved = obj.optInt("tokensSaved", 0),
                        createdAt = obj.optString("createdAt", "")
                    )
                )
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeMessages(list: List<ChatMessage>): String {
        val arr = JSONArray()
        for (m in list) {
            val obj = JSONObject()
            obj.put("id", m.id)
            obj.put("role", m.role)
            obj.put("content", m.content)
            val citArr = JSONArray()
            m.citations.forEach { citArr.put(it) }
            obj.put("citations", citArr)
            m.modelUsed?.let { obj.put("modelUsed", it) }
            obj.put("tokensSaved", m.tokensSaved)
            obj.put("createdAt", m.createdAt)
            arr.put(obj)
        }
        return arr.toString()
    }

    fun parseVersions(json: String): List<ContentVersion> {
        val result = mutableListOf<ContentVersion>()
        try {
            val arr = JSONArray(json)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                result.add(
                    ContentVersion(
                        id = obj.optString("id", "ver-$i"),
                        label = obj.optString("label", ""),
                        body = obj.optString("body", ""),
                        createdAt = obj.optString("createdAt", "")
                    )
                )
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeVersions(list: List<ContentVersion>): String {
        val arr = JSONArray()
        for (v in list) {
            val obj = JSONObject()
            obj.put("id", v.id)
            obj.put("label", v.label)
            obj.put("body", v.body)
            obj.put("createdAt", v.createdAt)
            arr.put(obj)
        }
        return arr.toString()
    }

    fun parseSteps(json: String): List<WorkflowStep> {
        val result = mutableListOf<WorkflowStep>()
        try {
            val arr = JSONArray(json)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                result.add(
                    WorkflowStep(
                        id = obj.optString("id", "st-$i"),
                        title = obj.optString("title", ""),
                        agentCode = obj.optString("agentCode", "SI-AGENT-01"),
                        instruction = obj.optString("instruction", ""),
                        requiresApproval = obj.optBoolean("requiresApproval", false)
                    )
                )
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeSteps(list: List<WorkflowStep>): String {
        val arr = JSONArray()
        for (s in list) {
            val obj = JSONObject()
            obj.put("id", s.id)
            obj.put("title", s.title)
            obj.put("agentCode", s.agentCode)
            obj.put("instruction", s.instruction)
            obj.put("requiresApproval", s.requiresApproval)
            arr.put(obj)
        }
        return arr.toString()
    }

    fun parseStepLogs(json: String): List<WorkflowRunStepLog> {
        val result = mutableListOf<WorkflowRunStepLog>()
        try {
            val arr = JSONArray(json)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val statusStr = obj.optString("status", "PENDING")
                val status = runCatching { WorkflowStepStatus.valueOf(statusStr) }.getOrDefault(WorkflowStepStatus.PENDING)
                result.add(
                    WorkflowRunStepLog(
                        stepId = obj.optString("stepId", "log-$i"),
                        title = obj.optString("title", ""),
                        agentCode = obj.optString("agentCode", "WORKSPACE"),
                        status = status,
                        outputPreview = obj.optString("outputPreview", null),
                        completedAt = obj.optString("completedAt", null)
                    )
                )
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeStepLogs(list: List<WorkflowRunStepLog>): String {
        val arr = JSONArray()
        for (l in list) {
            val obj = JSONObject()
            obj.put("stepId", l.stepId)
            obj.put("title", l.title)
            obj.put("agentCode", l.agentCode)
            obj.put("status", l.status.name)
            l.outputPreview?.let { obj.put("outputPreview", it) }
            l.completedAt?.let { obj.put("completedAt", it) }
            arr.put(obj)
        }
        return arr.toString()
    }

    fun parseAddOns(json: String): Map<AddOnId, Int> {
        val result = mutableMapOf<AddOnId, Int>()
        try {
            val obj = JSONObject(json)
            val keys = obj.keys()
            while (keys.hasNext()) {
                val k = keys.next()
                AddOnId.fromString(k)?.let { addOnId ->
                    result[addOnId] = obj.optInt(k, 0)
                }
            }
        } catch (_: Exception) {}
        return result
    }

    fun serializeAddOns(map: Map<AddOnId, Int>): String {
        val obj = JSONObject()
        for ((k, v) in map) {
            obj.put(k.id, v)
        }
        return obj.toString()
    }
}
