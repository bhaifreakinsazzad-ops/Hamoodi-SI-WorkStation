package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Compare
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.data.local.ContentDraftEntity
import com.example.data.local.JsonConverters
import com.example.domain.AgentCode
import com.example.domain.CatalogData
import com.example.domain.EntitlementsLogic
import com.example.domain.PlanId
import com.example.ui.WorkspaceViewModel
import com.example.ui.components.EntitlementLockNotice
import com.example.ui.theme.AmberLight
import com.example.ui.theme.AmberPrimary
import com.example.ui.theme.BorderSlate
import com.example.ui.theme.CardElevated
import com.example.ui.theme.DarkBg
import com.example.ui.theme.SurfaceDark
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.TextTertiary

@Composable
fun ContentStudioScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val drafts by viewModel.contentDrafts.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val isGenerating by viewModel.isGenerating.collectAsState()
    val pendingHandoff by viewModel.pendingHandoff.collectAsState()
    val statusMessage by viewModel.statusMessage.collectAsState()

    val curSettings = settings
    val planId = PlanId.fromString(curSettings?.activePlanId ?: "si-complete")
    val addOns = JsonConverters.parseAddOns(curSettings?.activeAddOnsJson ?: "{}")
    val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

    val entitlementCheck = EntitlementsLogic.checkAgentEntitlement(
        entitlements,
        AgentCode.SI_AGENT_03,
        com.example.domain.UsageCounters(
            standardRepliesUsed = curSettings?.standardRepliesUsed ?: 0,
            voiceMinutesUsed = curSettings?.voiceMinutesUsed ?: 0.0,
            contentCreditsUsed = curSettings?.contentCreditsUsed ?: 0,
            automationStepsUsed = curSettings?.automationStepsUsed ?: 0
        )
    )

    var selectedDraftId by remember { mutableStateOf(drafts.firstOrNull()?.id) }
    var activeDraft by remember { mutableStateOf(drafts.firstOrNull()) }
    var editorText by remember { mutableStateOf("") }
    var briefInput by remember { mutableStateOf("") }
    var brandVoiceInput by remember { mutableStateOf("") }
    var compareVersionId by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(drafts) {
        if (selectedDraftId == null && drafts.isNotEmpty()) {
            selectedDraftId = drafts.first().id
        }
        val found = drafts.find { it.id == selectedDraftId } ?: drafts.firstOrNull()
        activeDraft = found
        if (found != null) {
            val versions = JsonConverters.parseVersions(found.versionsJson)
            val current = versions.find { it.id == found.activeVersionId } ?: versions.lastOrNull()
            editorText = current?.body ?: ""
            briefInput = found.brief
            brandVoiceInput = found.brandVoice
        }
    }

    // Handle incoming W07 handoff
    LaunchedEffect(pendingHandoff) {
        pendingHandoff?.let { intent ->
            if (intent.targetRoute == "content" || intent.targetRoute == "/content") {
                viewModel.createContentDraft(
                    title = intent.title ?: "Handoff from ${intent.sourceAgent}",
                    format = "Blog Post",
                    targetLang = "Bilingual",
                    brief = intent.text,
                    brandVoice = "Authoritative, grounded, concise."
                )
                viewModel.setPendingHandoff(null)
            }
        }
    }

    val activeVersions = activeDraft?.let { JsonConverters.parseVersions(it.versionsJson) } ?: emptyList()
    val comparedVersion = activeVersions.find { it.id == compareVersionId }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            if (!entitlementCheck.allowed) {
                EntitlementLockNotice(
                    agentCode = AgentCode.SI_AGENT_03,
                    agentName = "SI Content Agent",
                    reason = entitlementCheck.reason ?: "Locked on active plan.",
                    onUpgradeClick = { viewModel.setActivePlan(it) },
                    onCompareClick = { onNavigate("catalog") }
                )
                Spacer(modifier = Modifier.height(10.dp))
            }

            // Top Header
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text("SI Content Studio (SI-AGENT-03)", style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                    Text("কনটেন্ট এজেন্ট · Brief-to-outline-to-draft studio governed by brand voice rules", style = MaterialTheme.typography.bodySmall, color = AmberLight)
                }

                Button(
                    onClick = {
                        viewModel.createContentDraft(
                            title = "New Article Draft",
                            format = "Blog Post",
                            targetLang = "Bilingual",
                            brief = "",
                            brandVoice = "Confident, engineering-led, zero hype."
                        )
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = AmberPrimary),
                    border = BorderStroke(1.dp, Color(0x40E8B95C)),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("New Draft", style = MaterialTheme.typography.labelMedium)
                }
            }
        }

        // Draft Selector Chips
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                drafts.forEach { draft ->
                    FilterChip(
                        selected = draft.id == activeDraft?.id,
                        onClick = {
                            selectedDraftId = draft.id
                            activeDraft = draft
                            val versions = JsonConverters.parseVersions(draft.versionsJson)
                            val current = versions.find { it.id == draft.activeVersionId } ?: versions.lastOrNull()
                            editorText = current?.body ?: ""
                            briefInput = draft.brief
                            brandVoiceInput = draft.brandVoice
                            compareVersionId = null
                        },
                        label = { Text(draft.title, style = MaterialTheme.typography.labelSmall) }
                    )
                }
            }
        }

        // 7 One-Click AI Transforms Toolbar
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text("One-Click AI Transforms", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        listOf(
                            "outline" to "Generate Outline",
                            "draft" to "Draft from Brief",
                            "rewrite" to "Brand Rewrite",
                            "shorten" to "Shorten",
                            "expand" to "Expand",
                            "translate" to "Translate (BN↔EN)",
                            "repurpose" to "Repurpose"
                        ).forEach { (action, label) ->
                            Button(
                                onClick = {
                                    activeDraft?.let {
                                        viewModel.transformContent(it, action, editorText)
                                    }
                                },
                                enabled = entitlementCheck.allowed && !isGenerating && activeDraft != null,
                                colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = TextPrimary),
                                border = BorderStroke(1.dp, BorderSlate),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = AmberLight, modifier = Modifier.size(14.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(label, style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }
                }
            }
        }

        // Editor & Brand Voice Configuration
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(activeDraft?.title ?: "Content Draft", style = MaterialTheme.typography.titleMedium, color = TextPrimary)

                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    activeDraft?.let {
                                        viewModel.saveContentVersion(it, editorText)
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary, contentColor = DarkBg),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Icon(Icons.Default.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("Save Version", style = MaterialTheme.typography.labelSmall)
                            }

                            if (activeVersions.size > 1) {
                                Button(
                                    onClick = {
                                        compareVersionId = if (compareVersionId == null) activeVersions.first().id else null
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = TextPrimary),
                                    border = BorderStroke(1.dp, BorderSlate),
                                    shape = RoundedCornerShape(8.dp)
                                ) {
                                    Icon(Icons.Default.Compare, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(if (compareVersionId == null) "Compare v1" else "Close Compare", style = MaterialTheme.typography.labelSmall)
                                }
                            }
                        }
                    }

                    // Versions Strip
                    if (activeVersions.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(10.dp))
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Text("Snapshots:", style = MaterialTheme.typography.labelSmall, color = TextTertiary, modifier = Modifier.align(Alignment.CenterVertically))
                            activeVersions.forEach { ver ->
                                FilterChip(
                                    selected = false,
                                    onClick = { editorText = ver.body },
                                    label = { Text(ver.label, style = MaterialTheme.typography.labelSmall) }
                                )
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    // Brief & Brand Voice Inputs
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        OutlinedTextField(
                            value = briefInput,
                            onValueChange = { briefInput = it },
                            label = { Text("Content Brief") },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(8.dp),
                            maxLines = 3,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AmberPrimary,
                                unfocusedBorderColor = BorderSlate,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            )
                        )

                        OutlinedTextField(
                            value = brandVoiceInput,
                            onValueChange = { brandVoiceInput = it },
                            label = { Text("Brand Voice Rules") },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(8.dp),
                            maxLines = 3,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AmberPrimary,
                                unfocusedBorderColor = BorderSlate,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            )
                        )
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    // Main Text Editor
                    OutlinedTextField(
                        value = editorText,
                        onValueChange = { editorText = it },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                        minLines = 10,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = AmberPrimary,
                            unfocusedBorderColor = BorderSlate,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        )
                    )

                    // Side by side compare view if active
                    comparedVersion?.let { comp ->
                        Spacer(modifier = Modifier.height(12.dp))
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = Color(0xFF040A12),
                            border = BorderStroke(1.dp, BorderSlate),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text("Baseline: ${comp.label}", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                                Spacer(modifier = Modifier.height(6.dp))
                                Text(comp.body, style = MaterialTheme.typography.bodySmall, color = TextSecondary)
                            }
                        }
                    }
                }
            }
        }
    }
}
