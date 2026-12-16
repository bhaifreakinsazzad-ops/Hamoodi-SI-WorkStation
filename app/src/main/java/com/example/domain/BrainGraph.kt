package com.example.domain

import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

data class KnowledgeNote(
    val id: String,
    val projectId: String,
    val title: String,
    val body: String,
    val tags: List<String>,
    val updatedAt: String
)

data class GraphNode(
    val id: String,
    val label: String,
    val isGhost: Boolean,
    val degree: Int,
    val x: Float,
    val y: Float
)

data class GraphEdge(
    val sourceId: String,
    val targetId: String
)

data class BrainGraphData(
    val nodes: List<GraphNode>,
    val edges: List<GraphEdge>
)

data class SearchableDocument(
    val id: String,
    val kind: String, // "note", "file", "thread", "transcript", "draft"
    val title: String,
    val content: String,
    val projectId: String,
    val updatedAt: String
)

data class SearchHit(
    val doc: SearchableDocument,
    val score: Double,
    val snippet: String
)

object BrainGraphLogic {
    private val WIKILINK_REGEX = Regex("\\[\\[([^\\[\\]]+)\\]\\]")

    fun extractWikilinks(markdown: String): List<String> {
        val matches = WIKILINK_REGEX.findAll(markdown)
        return matches.mapNotNull { it.groupValues.getOrNull(1)?.trim() }
            .filter { it.isNotBlank() }
            .distinct()
            .toList()
    }

    fun buildBrainGraph(notes: List<KnowledgeNote>): BrainGraphData {
        val titleToId = mutableMapOf<String, String>()
        val nodeMap = mutableMapOf<String, Triple<String, String, Boolean>>() // id, label, isGhost
        val degreeMap = mutableMapOf<String, Int>()

        for (note in notes) {
            titleToId[note.title.lowercase()] = note.id
            nodeMap[note.id] = Triple(note.id, note.title, false)
            degreeMap[note.id] = 0
        }

        val edges = mutableListOf<GraphEdge>()
        val seenEdgeKeys = mutableSetOf<String>()

        for (note in notes) {
            val targets = extractWikilinks(note.body)
            for (targetLabel in targets) {
                val normalized = targetLabel.lowercase()
                var targetId = titleToId[normalized]
                if (targetId == null) {
                    targetId = "ghost:$normalized"
                    if (!nodeMap.containsKey(targetId)) {
                        nodeMap[targetId] = Triple(targetId, targetLabel, true)
                        degreeMap[targetId] = 0
                    }
                }
                if (targetId == note.id) continue
                val edgeKey = "${note.id}->$targetId"
                if (!seenEdgeKeys.contains(edgeKey)) {
                    seenEdgeKeys.add(edgeKey)
                    edges.add(GraphEdge(note.id, targetId))
                    degreeMap[note.id] = (degreeMap[note.id] ?: 0) + 1
                    degreeMap[targetId] = (degreeMap[targetId] ?: 0) + 1
                }
            }
        }

        val allNodesList = nodeMap.values.toList()
        val total = max(1, allNodesList.size)
        val centerX = 200f
        val centerY = 140f

        val positioned = allNodesList.mapIndexed { index, (id, label, isGhost) ->
            val angle = (index.toDouble() / total) * Math.PI * 2 - Math.PI / 2
            val radiusX = if (!isGhost) 130f else 165f
            val radiusY = if (!isGhost) 85f else 105f
            val x = centerX + (cos(angle) * radiusX).toFloat()
            val y = centerY + (sin(angle) * radiusY).toFloat()
            GraphNode(
                id = id,
                label = label,
                isGhost = isGhost,
                degree = degreeMap[id] ?: 0,
                x = x,
                y = y
            )
        }

        return BrainGraphData(nodes = positioned, edges = edges)
    }

    /**
     * Hybrid Reciprocal Rank Fusion (RRF, k=60)
     */
    fun hybridSearchDocuments(
        documents: List<SearchableDocument>,
        query: String
    ): List<SearchHit> {
        val clean = query.trim().lowercase()
        if (clean.isBlank()) return emptyList()

        val tokens = clean.split(Regex("\\s+")).filter { it.length > 1 }
        val k = 60.0

        val lexicalRank = documents.mapNotNull { doc ->
            val titleLower = doc.title.lowercase()
            val contentLower = doc.content.lowercase()
            var score = 0
            if (titleLower.contains(clean)) score += 10
            if (contentLower.contains(clean)) score += 5
            if (score > 0) Pair(doc, score) else null
        }.sortedByDescending { it.second }

        val tokenRank = documents.mapNotNull { doc ->
            val haystack = "${doc.title} ${doc.content}".lowercase()
            val matches = tokens.count { haystack.contains(it) }
            if (matches > 0) Pair(doc, matches) else null
        }.sortedByDescending { it.second }

        val fusedScores = mutableMapOf<String, Pair<SearchableDocument, Double>>()

        lexicalRank.forEachIndexed { rankIdx, (doc, _) ->
            val cur = fusedScores[doc.id]?.second ?: 0.0
            fusedScores[doc.id] = Pair(doc, cur + (1.0 / (k + rankIdx + 1)))
        }

        tokenRank.forEachIndexed { rankIdx, (doc, _) ->
            val cur = fusedScores[doc.id]?.second ?: 0.0
            fusedScores[doc.id] = Pair(doc, cur + (1.0 / (k + rankIdx + 1)))
        }

        return fusedScores.values
            .sortedByDescending { it.second }
            .map { (doc, score) ->
                val idx = doc.content.lowercase().indexOf(clean)
                val start = if (idx >= 0) max(0, idx - 25) else 0
                val snippetRaw = doc.content.substring(start, minOf(doc.content.length, start + 140)).trim()
                val snippet = if (snippetRaw.length < doc.content.length) "$snippetRaw…" else snippetRaw
                SearchHit(
                    doc = doc,
                    score = (score * 10000.0).toInt() / 10000.0,
                    snippet = snippet
                )
            }
    }
}
