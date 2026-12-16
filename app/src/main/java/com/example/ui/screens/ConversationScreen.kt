package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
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
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.data.local.JsonConverters
import com.example.domain.AgentCode
import com.example.domain.EntitlementsLogic
import com.example.domain.PlanId
import com.example.ui.HandoffIntent
import com.example.ui.WorkspaceViewModel
import com.example.ui.components.EntitlementLockNotice
import com.example.ui.theme.AmberLight
import com.example.ui.theme.AmberPrimary
import com.example.ui.theme.BorderSlate
import com.example.ui.theme.CardElevated
import com.example.ui.theme.DarkBg
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.EmeraldLight
import com.example.ui.theme.RoseAccent
import com.example.ui.theme.SurfaceDark
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.TextTertiary

@Composable
fun ConversationScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val threads by viewModel.threads.collectAsState()
    val files by viewModel.files.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val isGenerating by viewModel.isGenerating.collectAsState()
    val errorMessage by viewModel.errorMessage.collectAsState()
    val pendingHandoff by viewModel.pendingHandoff.collectAsState()

    val curSettings = settings
    val planId = PlanId.fromString(curSettings?.activePlanId ?: "si-complete")
    val addOns = JsonConverters.parseAddOns(curSettings?.activeAddOnsJson ?: "{}")
    val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

    val entitlementCheck = EntitlementsLogic.checkAgentEntitlement(
        entitlements,
        AgentCode.SI_AGENT_01,
        viewModel.projects.value.let {
            com.example.domain.UsageCounters(
                standardRepliesUsed = curSettings?.standardRepliesUsed ?: 0,
                voiceMinutesUsed = curSettings?.voiceMinutesUsed ?: 0.0,
                contentCreditsUsed = curSettings?.contentCreditsUsed ?: 0,
                automationStepsUsed = curSettings?.automationStepsUsed ?: 0
            )
        }
    )

    var selectedThreadId by remember { mutableStateOf(threads.firstOrNull()?.id) }
    var promptInput by remember { mutableStateOf("") }
    val selectedSourceIds = remember { mutableStateListOf<String>() }

    LaunchedEffect(files) {
        if (selectedSourceIds.isEmpty() && files.isNotEmpty()) {
            selectedSourceIds.addAll(files.take(2).map { it.id })
        }
    }

    LaunchedEffect(threads) {
        if (selectedThreadId == null && threads.isNotEmpty()) {
            selectedThreadId = threads.first().id
        }
    }

    // Handle incoming W07 handoff
    LaunchedEffect(pendingHandoff) {
        pendingHandoff?.let { intent ->
            if (intent.targetRoute == "conversation" || intent.targetRoute == "/conversation") {
                promptInput = intent.text
                viewModel.setPendingHandoff(null)
                if (intent.autoSubmit && entitlementCheck.allowed) {
                    viewModel.sendConversationPrompt(selectedThreadId, intent.text, selectedSourceIds)
                    promptInput = ""
                }
            }
        }
    }

    val activeThread = threads.find { it.id == selectedThreadId } ?: threads.firstOrNull()
    val messages = activeThread?.let { JsonConverters.parseMessages(it.messagesJson) } ?: emptyList()

    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Entitlement lock warning if applicable
        if (!entitlementCheck.allowed) {
            EntitlementLockNotice(
                agentCode = AgentCode.SI_AGENT_01,
                agentName = "SI Conversation Agent",
                reason = entitlementCheck.reason ?: "Locked on active plan.",
                onUpgradeClick = { viewModel.setActivePlan(it) },
                onCompareClick = { onNavigate("catalog") }
            )
        }

        // Top Thread Selector & New Thread Button
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = activeThread?.title ?: "SI Conversation Agent",
                    style = MaterialTheme.typography.titleMedium,
                    color = TextPrimary
                )
                Text(
                    text = "SI-AGENT-01 · File-grounded reasoning with citations",
                    style = MaterialTheme.typography.labelSmall,
                    color = AmberLight
                )
            }

            Button(
                onClick = {
                    selectedThreadId = null
                },
                colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = AmberPrimary),
                border = BorderStroke(1.dp, Color(0x40E8B95C)),
                shape = RoundedCornerShape(8.dp)
            ) {
                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(4.dp))
                Text("New Thread", style = MaterialTheme.typography.labelMedium)
            }
        }

        // Grounded Source Selector Bar (W04)
        if (files.isNotEmpty()) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Text("Grounded Files:", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                files.take(4).forEach { file ->
                    val isChecked = selectedSourceIds.contains(file.id)
                    FilterChip(
                        selected = isChecked,
                        onClick = {
                            if (isChecked) selectedSourceIds.remove(file.id)
                            else selectedSourceIds.add(file.id)
                        },
                        label = { Text(file.name, style = MaterialTheme.typography.labelSmall) },
                        leadingIcon = {
                            Icon(Icons.Default.Description, contentDescription = null, modifier = Modifier.size(12.dp))
                        }
                    )
                }
            }
        }

        // Messages Feed
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f),
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = SurfaceDark),
            border = BorderStroke(1.dp, BorderSlate)
        ) {
            if (messages.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            text = "Ready for grounded reasoning & bilingual Q&A",
                            style = MaterialTheme.typography.titleMedium,
                            color = TextPrimary
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Ask questions in English or বাংলা. Attached project files are cited transparently.",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextTertiary
                        )
                    }
                }
            } else {
                LazyColumn(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    items(messages) { msg ->
                        val isUser = msg.role == "user"
                        Card(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(10.dp),
                            colors = CardDefaults.cardColors(
                                containerColor = if (isUser) CardElevated else Color(0xFF06101E)
                            ),
                            border = BorderStroke(1.dp, if (isUser) BorderSlate else Color(0x40E8B95C))
                        ) {
                            Column(modifier = Modifier.padding(14.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(
                                        text = if (isUser) "You" else "SI-AGENT-01 (Conversation Agent)",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = if (isUser) TextSecondary else AmberLight
                                    )

                                    if (!isUser) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            if (msg.tokensSaved > 0) {
                                                Text(
                                                    text = "Saved ${msg.tokensSaved} tok · ",
                                                    style = MaterialTheme.typography.labelSmall,
                                                    color = EmeraldLight
                                                )
                                            }
                                            Text(
                                                text = "Handoff to Content →",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = AmberPrimary,
                                                modifier = Modifier.clickable {
                                                    viewModel.setPendingHandoff(
                                                        HandoffIntent(
                                                            sourceAgent = "SI-AGENT-01",
                                                            targetRoute = "content",
                                                            title = "Draft from SI Conversation",
                                                            text = msg.content
                                                        )
                                                    )
                                                    onNavigate("content")
                                                }
                                            )
                                        }
                                    }
                                }

                                Spacer(modifier = Modifier.height(8.dp))
                                Text(
                                    text = msg.content,
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = TextPrimary
                                )

                                if (msg.citations.isNotEmpty()) {
                                    Spacer(modifier = Modifier.height(8.dp))
                                    Text(
                                        text = "Citations: " + msg.citations.joinToString(" · "),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = TextTertiary
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Error message if any
        if (errorMessage != null) {
            Surface(
                shape = RoundedCornerShape(8.dp),
                color = Color(0x30F43F5E),
                border = BorderStroke(1.dp, RoseAccent),
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = errorMessage ?: "",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFFFECDD3),
                    modifier = Modifier.padding(10.dp)
                )
            }
        }

        // Bottom Composer
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(12.dp),
            color = SurfaceDark,
            border = BorderStroke(1.dp, BorderSlate)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = promptInput,
                    onValueChange = { promptInput = it },
                    placeholder = {
                        Text(
                            text = if (entitlementCheck.allowed) "Ask SI Conversation Agent..." else "Locked on active plan",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextTertiary
                        )
                    },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(8.dp),
                    enabled = entitlementCheck.allowed && !isGenerating,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AmberPrimary,
                        unfocusedBorderColor = BorderSlate,
                        focusedContainerColor = DarkBg,
                        unfocusedContainerColor = DarkBg,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    ),
                    maxLines = 3
                )

                Button(
                    onClick = {
                        if (promptInput.isNotBlank()) {
                            viewModel.sendConversationPrompt(selectedThreadId, promptInput, selectedSourceIds)
                            promptInput = ""
                        }
                    },
                    enabled = entitlementCheck.allowed && !isGenerating && promptInput.isNotBlank(),
                    colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary, contentColor = DarkBg),
                    shape = RoundedCornerShape(8.dp)
                ) {
                    Icon(
                        imageVector = if (isGenerating) Icons.Default.Stop else Icons.Default.Send,
                        contentDescription = "Send",
                        modifier = Modifier.size(16.dp)
                    )
                }
            }
        }
    }
}
