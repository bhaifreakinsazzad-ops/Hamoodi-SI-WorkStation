package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.RadioButtonUnchecked
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Timeline
import androidx.compose.material.icons.outlined.ChatBubbleOutline
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.local.JsonConverters
import com.example.domain.AgentCode
import com.example.domain.CatalogData
import com.example.domain.EntitlementsLogic
import com.example.domain.LedgerLogic
import com.example.domain.PlanId
import com.example.domain.RoutingNode
import com.example.ui.HandoffIntent
import com.example.ui.WorkspaceViewModel
import com.example.ui.components.CyberMandalaCanvas
import com.example.ui.theme.AmberLight
import com.example.ui.theme.AmberPrimary
import com.example.ui.theme.BorderSlate
import com.example.ui.theme.CardElevated
import com.example.ui.theme.DarkBg
import com.example.ui.theme.EmeraldAccent
import com.example.ui.theme.EmeraldLight
import com.example.ui.theme.SurfaceDark
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.TextTertiary
import com.example.ui.theme.TextDisabled

@Composable
fun HomeScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val projects by viewModel.projects.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val ledger by viewModel.ledger.collectAsState()
    val runs by viewModel.workflowRuns.collectAsState()

    val curSettings = settings
    val activeProject = projects.find { it.id == curSettings?.activeProjectId } ?: projects.firstOrNull()

    val planId = PlanId.fromString(curSettings?.activePlanId ?: "si-complete")
    val addOns = JsonConverters.parseAddOns(curSettings?.activeAddOnsJson ?: "{}")
    val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)
    val ledgerSummary = LedgerLogic.computeLedgerSummary(ledger)

    var commandInput by remember { mutableStateOf("") }
    var selectedTarget by remember { mutableStateOf("conversation") }
    val routingNode = runCatching { RoutingNode.valueOf(curSettings?.routingNode ?: "STANDARD") }.getOrDefault(RoutingNode.STANDARD)
    val bilingualPivotEnabled = curSettings?.bilingualPivotEnabled ?: true

    val pivotPreview = LedgerLogic.analyzeBilingualPivot(
        if (commandInput.isBlank()) "ঢাকা থেকে গ্লোবাল লঞ্চ প্ল্যান তৈরি করো" else commandInput,
        bilingualPivotEnabled,
        routingNode
    )

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp)
    ) {
        // Hero Card with Cyber Mandala Canvas & Display Image
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color(0xFF071121)),
            border = BorderStroke(1.dp, BorderSlate)
        ) {
            Box(modifier = Modifier.fillMaxWidth()) {
                CyberMandalaCanvas(modifier = Modifier.matchParentSize())

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xCC060F1D))
                        .padding(20.dp)
                ) {
                    Text(
                        text = "HAMOODI SI · MADE IN BANGLADESH · BUILT FOR THE WORLD",
                        style = MaterialTheme.typography.labelSmall,
                        color = AmberLight
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Governed Synthetic Intelligence",
                        style = MaterialTheme.typography.displayLarge,
                        fontSize = 24.sp,
                        color = TextPrimary
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Orchestrate three specialist agents—SI Conversation, SI Voice, and SI Content—grounded in Synthetic ঘিলু (Second Brain) and কামের Flow (Automation Studio) with Human Approval Gates.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = TextSecondary
                    )
                    Spacer(modifier = Modifier.height(14.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                    ) {
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = CardElevated,
                            border = BorderStroke(1.dp, Color(0x30E8B95C)),
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("Plan Entitlement", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                                Text(entitlements.planName, style = MaterialTheme.typography.titleMedium, color = AmberPrimary)
                                Text("${CatalogData.formatBdt(entitlements.launchMonthlyBdt)}/mo launch", style = MaterialTheme.typography.labelSmall, color = TextSecondary)
                            }
                        }
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = CardElevated,
                            border = BorderStroke(1.dp, Color(0x3010B981)),
                            modifier = Modifier.weight(1f)
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("Double-Entry Ledger", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                                Text("${ledgerSummary.totalSettled} cr settled", style = MaterialTheme.typography.titleMedium, color = EmeraldLight)
                                Text("Saved ${ledgerSummary.totalTokensSaved} tokens", style = MaterialTheme.typography.labelSmall, color = TextSecondary)
                            }
                        }
                    }

                    // Display Picture preview
                    Spacer(modifier = Modifier.height(14.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(120.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .border(BorderStroke(1.dp, Color(0x30E8B95C)), RoundedCornerShape(10.dp))
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.hero_display_picture),
                            contentDescription = "Hamoodi SI Hero Emblem",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }
            }
        }

        // W01 Command Composer
        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = SurfaceDark),
            border = BorderStroke(1.dp, BorderSlate)
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "SI Command Composer (W01)",
                            style = MaterialTheme.typography.titleMedium,
                            color = TextPrimary
                        )
                        Text(
                            text = "Route prompt into entitled agent or workflow",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextTertiary
                        )
                    }

                    // Bilingual Pivot Toggle
                    FilterChip(
                        selected = bilingualPivotEnabled,
                        onClick = { viewModel.updateRoutingSettings(bilingualPivotEnabled = !bilingualPivotEnabled) },
                        label = {
                            Text(
                                text = "Bilingual Pivot: ${if (bilingualPivotEnabled) "ON" else "OFF"}",
                                style = MaterialTheme.typography.labelSmall
                            )
                        },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Color(0x3010B981),
                            selectedLabelColor = EmeraldLight
                        )
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Routing Node Choice
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = routingNode == RoutingNode.STANDARD,
                        onClick = { viewModel.updateRoutingSettings(routingNode = RoutingNode.STANDARD) },
                        label = { Text("Standard Node", style = MaterialTheme.typography.labelSmall) }
                    )
                    FilterChip(
                        selected = routingNode == RoutingNode.ULTRA,
                        onClick = { viewModel.updateRoutingSettings(routingNode = RoutingNode.ULTRA) },
                        label = { Text("Ultra Reasoning", style = MaterialTheme.typography.labelSmall) }
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Target Selector Chips
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(
                        "conversation" to "SI Conversation",
                        "content" to "SI Content",
                        "voice" to "SI Voice",
                        "automations" to "কামের Flow"
                    ).forEach { (route, label) ->
                        FilterChip(
                            selected = selectedTarget == route,
                            onClick = { selectedTarget = route },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) }
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                OutlinedTextField(
                    value = commandInput,
                    onValueChange = { commandInput = it },
                    placeholder = {
                        Text(
                            "Ask in English or বাংলা (e.g. 'Compare SI Complete vs Team' or 'বাংলায় একটি লঞ্চ নোট লেখো')...",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextTertiary
                        )
                    },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(10.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AmberPrimary,
                        unfocusedBorderColor = BorderSlate,
                        focusedContainerColor = DarkBg,
                        unfocusedContainerColor = DarkBg,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    ),
                    minLines = 3
                )

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text(
                            text = "Est. Hold: ${pivotPreview.estimatedCredits} cr · Cap: ${curSettings?.maxCreditsPerRun ?: 15} cr",
                            style = MaterialTheme.typography.labelSmall,
                            color = TextTertiary
                        )
                        if (pivotPreview.isBanglaHeavy && bilingualPivotEnabled) {
                            Text(
                                text = "Bangla Pivot saves ~${pivotPreview.savingsPercent}% tokens",
                                style = MaterialTheme.typography.labelSmall,
                                color = EmeraldLight
                            )
                        }
                    }

                    Button(
                        onClick = {
                            if (commandInput.isNotBlank()) {
                                viewModel.setPendingHandoff(
                                    HandoffIntent(
                                        sourceAgent = "HOME",
                                        targetRoute = selectedTarget,
                                        text = commandInput.trim(),
                                        autoSubmit = selectedTarget == "conversation"
                                    )
                                )
                                onNavigate(selectedTarget)
                            }
                        },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = AmberPrimary,
                            contentColor = DarkBg
                        ),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Icon(imageVector = Icons.Default.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Dispatch", style = MaterialTheme.typography.labelLarge, color = DarkBg)
                    }
                }

                // Quick Starters
                Spacer(modifier = Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    listOf(
                        "Catalog Scope Check" to "Review our 03 Specialist Agents and confirm what is excluded in v3.0.",
                        "Bangla Launch Brief" to "ঢাকা থেকে গ্লোবাল মার্কেটের জন্য HAMOODI SI-এর ১-পৃষ্ঠার লঞ্চ ব্রিফ তৈরি করো।"
                    ).forEach { (label, prompt) ->
                        Surface(
                            shape = RoundedCornerShape(6.dp),
                            color = CardElevated,
                            border = BorderStroke(1.dp, BorderSlate),
                            modifier = Modifier
                                .clickable { commandInput = prompt }
                                .padding(vertical = 4.dp, horizontal = 8.dp)
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Default.AutoAwesome, contentDescription = null, tint = AmberLight, modifier = Modifier.size(12.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text(label, style = MaterialTheme.typography.labelSmall, color = TextSecondary)
                            }
                        }
                    }
                }
            }
        }

        // 03 Sellable Specialist AI Agents
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "03 Specialist AI Agents",
                    style = MaterialTheme.typography.titleMedium,
                    color = TextPrimary
                )
                Text(
                    text = "Full catalog & BDT pricing →",
                    style = MaterialTheme.typography.labelSmall,
                    color = AmberPrimary,
                    modifier = Modifier.clickable { onNavigate("catalog") }
                )
            }

            CatalogData.SPECIALIST_AGENTS.forEach { agent ->
                val unlocked = entitlements.includedAgents.contains(agent.code)
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                    border = BorderStroke(1.dp, if (unlocked) BorderSlate else Color(0x60B45309))
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = Color(0x20E8B95C),
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(
                                        imageVector = when (agent.code) {
                                            AgentCode.SI_AGENT_01 -> Icons.Outlined.ChatBubbleOutline
                                            AgentCode.SI_AGENT_02 -> Icons.Default.Mic
                                            AgentCode.SI_AGENT_03 -> Icons.Default.Edit
                                        },
                                        contentDescription = null,
                                        tint = AmberPrimary,
                                        modifier = Modifier.padding(8.dp)
                                    )
                                }
                                Column {
                                    Text(agent.code.code, style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                                    Text(agent.name, style = MaterialTheme.typography.titleSmall, color = TextPrimary)
                                    Text(agent.banglaTag, style = MaterialTheme.typography.bodySmall, color = AmberLight)
                                }
                            }

                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (unlocked) Color(0x2010B981) else Color(0x25F59E0B),
                                border = BorderStroke(1.dp, if (unlocked) EmeraldAccent else AmberPrimary)
                            ) {
                                Text(
                                    text = if (unlocked) "Unlocked" else "Locked",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (unlocked) EmeraldLight else AmberLight,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(8.dp))
                        Text(agent.tagline, style = MaterialTheme.typography.bodySmall, color = TextSecondary)
                        Spacer(modifier = Modifier.height(10.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Text("Launch ${CatalogData.formatBdt(agent.launchBdt)}/mo", style = MaterialTheme.typography.labelMedium, color = AmberPrimary)
                                    Text(CatalogData.formatBdt(agent.regularBdt), style = MaterialTheme.typography.labelSmall, color = TextTertiary, textDecoration = TextDecoration.LineThrough)
                                }
                                Text(agent.monthlyAllowanceLabel, style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                            }

                            Button(
                                onClick = { onNavigate(agent.route) },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = CardElevated,
                                    contentColor = TextPrimary
                                ),
                                shape = RoundedCornerShape(8.dp),
                                border = BorderStroke(1.dp, BorderSlate)
                            ) {
                                Text("Open", style = MaterialTheme.typography.labelMedium)
                                Spacer(modifier = Modifier.width(4.dp))
                                Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(14.dp))
                            }
                        }
                    }
                }
            }
        }

        // W03 Work Graph & Milestones
        if (activeProject != null) {
            val milestones = JsonConverters.parseMilestones(activeProject.milestonesJson)
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(18.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Work Graph & Milestones (W03)", style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                            Text(activeProject.name + " · Tap to cycle status", style = MaterialTheme.typography.bodySmall, color = TextTertiary)
                        }
                        Text("Manage →", style = MaterialTheme.typography.labelSmall, color = AmberPrimary, modifier = Modifier.clickable { onNavigate("brain") })
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    milestones.forEach { ms ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { viewModel.toggleMilestone(activeProject.id, ms.id) }
                                .padding(vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Icon(
                                imageVector = when (ms.status) {
                                    "done" -> Icons.Default.CheckCircle
                                    "in_progress" -> Icons.Default.Timeline
                                    else -> Icons.Default.RadioButtonUnchecked
                                },
                                contentDescription = ms.status,
                                tint = when (ms.status) {
                                    "done" -> EmeraldAccent
                                    "in_progress" -> AmberPrimary
                                    else -> TextDisabled
                                },
                                modifier = Modifier.size(18.dp)
                            )

                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = ms.title,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (ms.status == "done") TextTertiary else TextPrimary,
                                    textDecoration = if (ms.status == "done") TextDecoration.LineThrough else null
                                )
                                Text(
                                    text = "${ms.ownerAgent} · ${ms.dueLabel}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TextTertiary
                                )
                            }

                            Text(
                                text = ms.status.replace("_", " ").uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = TextTertiary
                            )
                        }
                    }
                }
            }
        }

        // Governance Footer Notice
        Surface(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(10.dp),
            color = Color(0xFF060F1D),
            border = BorderStroke(1.dp, BorderSlate)
        ) {
            Row(
                modifier = Modifier.padding(14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Icon(Icons.Default.Shield, contentDescription = null, tint = EmeraldAccent, modifier = Modifier.size(20.dp))
                Column {
                    Text("PDPA 2026 & Double-Entry Ledger Active", style = MaterialTheme.typography.labelMedium, color = EmeraldLight)
                    Text("Zero unapproved external side-effects. Human Approval Gates enforced.", style = MaterialTheme.typography.bodySmall, color = TextTertiary)
                }
            }
        }
    }
}
