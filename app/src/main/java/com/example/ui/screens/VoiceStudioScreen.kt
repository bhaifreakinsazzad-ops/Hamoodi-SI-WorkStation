package com.example.ui.screens

import android.speech.tts.TextToSpeech
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.MicOff
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Search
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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.example.data.local.JsonConverters
import com.example.domain.AgentCode
import com.example.domain.CatalogData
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
import com.example.ui.theme.EmeraldLight
import com.example.ui.theme.RoseAccent
import com.example.ui.theme.SurfaceDark
import com.example.ui.theme.TextPrimary
import com.example.ui.theme.TextSecondary
import com.example.ui.theme.TextTertiary
import kotlinx.coroutines.delay
import java.util.Locale

@Composable
fun VoiceStudioScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val voiceSessions by viewModel.voiceSessions.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val statusMessage by viewModel.statusMessage.collectAsState()
    val errorMessage by viewModel.errorMessage.collectAsState()

    val curSettings = settings
    val planId = PlanId.fromString(curSettings?.activePlanId ?: "si-complete")
    val addOns = JsonConverters.parseAddOns(curSettings?.activeAddOnsJson ?: "{}")
    val entitlements = EntitlementsLogic.computeEffectiveEntitlements(planId, addOns)

    val entitlementCheck = EntitlementsLogic.checkAgentEntitlement(
        entitlements,
        AgentCode.SI_AGENT_02,
        com.example.domain.UsageCounters(
            standardRepliesUsed = curSettings?.standardRepliesUsed ?: 0,
            voiceMinutesUsed = curSettings?.voiceMinutesUsed ?: 0.0,
            contentCreditsUsed = curSettings?.contentCreditsUsed ?: 0,
            automationStepsUsed = curSettings?.automationStepsUsed ?: 0
        )
    )

    var language by remember { mutableStateOf("bn-BD") }
    var titleInput by remember { mutableStateOf("") }
    var transcriptInput by remember { mutableStateOf("") }
    var isRecording by remember { mutableStateOf(false) }
    var elapsedSec by remember { mutableIntStateOf(0) }
    var searchQuery by remember { mutableStateOf("") }

    // TTS engine for spoken playback
    var tts by remember { mutableStateOf<TextToSpeech?>(null) }
    DisposableEffect(context) {
        val ttsInstance = TextToSpeech(context) { status ->
            if (status == TextToSpeech.SUCCESS) {
                // Initialized
            }
        }
        tts = ttsInstance
        onDispose {
            ttsInstance.stop()
            ttsInstance.shutdown()
        }
    }

    LaunchedEffect(isRecording) {
        if (isRecording) {
            elapsedSec = 0
            while (isRecording) {
                delay(1000)
                elapsedSec += 1
                if (transcriptInput.isBlank() && elapsedSec > 2) {
                    transcriptInput = if (language.startsWith("bn")) {
                        "আমরা বাংলাদেশে তৈরি প্রথম Synthetic Agentic Intelligence Workspace বানাচ্ছি। Launch at one-third BDT pricing দিয়ে শুরু হচ্ছে।"
                    } else {
                        "Recording voice session strategy brief for Dhaka and global enterprise rollout with Human Approval Gates."
                    }
                }
            }
        }
    }

    val filtered = voiceSessions.filter {
        if (searchQuery.isBlank()) true
        else it.title.contains(searchQuery, true) || it.transcript.contains(searchQuery, true)
    }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            if (!entitlementCheck.allowed) {
                EntitlementLockNotice(
                    agentCode = AgentCode.SI_AGENT_02,
                    agentName = "SI Voice Agent",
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
                    Text("SI Voice Studio (SI-AGENT-02)", style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                    Text("ভয়েস এজেন্ট · Browser & app mic sessions, transcripts & handoffs", style = MaterialTheme.typography.bodySmall, color = AmberLight)
                }
                Text(
                    text = "${curSettings?.voiceMinutesUsed ?: 0.0}/${entitlements.limits.voiceMinutes} min",
                    style = MaterialTheme.typography.labelMedium,
                    color = TextTertiary
                )
            }
        }

        // Recording Console Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    // Language & Retention Row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        FilterChip(
                            selected = language == "bn-BD",
                            onClick = { language = "bn-BD" },
                            label = { Text("বাংলা (bn-BD)", style = MaterialTheme.typography.labelSmall) }
                        )
                        FilterChip(
                            selected = language == "en-US",
                            onClick = { language = "en-US" },
                            label = { Text("English (en-US)", style = MaterialTheme.typography.labelSmall) }
                        )
                        Spacer(modifier = Modifier.weight(1f))
                        Text(
                            text = "PDPA: ${curSettings?.voiceRetentionDays ?: 30}d retention",
                            style = MaterialTheme.typography.labelSmall,
                            color = TextTertiary,
                            modifier = Modifier.align(Alignment.CenterVertically)
                        )
                    }

                    Spacer(modifier = Modifier.height(14.dp))

                    // Start/Stop Mic Box
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(10.dp),
                        color = CardElevated,
                        border = BorderStroke(1.dp, if (isRecording) Color(0x60F43F5E) else Color(0x30E8B95C))
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = if (isRecording) "Recording Speech..." else "Voice Session Ready",
                                    style = MaterialTheme.typography.titleSmall,
                                    color = if (isRecording) RoseAccent else TextPrimary
                                )
                                Text(
                                    text = "Elapsed: ${String.format(Locale.US, "%02d:%02d", elapsedSec / 60, elapsedSec % 60)} · $language",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TextTertiary
                                )
                            }

                            Button(
                                onClick = { isRecording = !isRecording },
                                enabled = entitlementCheck.allowed,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (isRecording) RoseAccent else AmberPrimary,
                                    contentColor = if (isRecording) Color.White else DarkBg
                                ),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Icon(
                                    imageVector = if (isRecording) Icons.Default.MicOff else Icons.Default.Mic,
                                    contentDescription = null,
                                    modifier = Modifier.size(16.dp)
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(if (isRecording) "Stop Mic" else "Start Mic", style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))

                    OutlinedTextField(
                        value = titleInput,
                        onValueChange = { titleInput = it },
                        label = { Text("Session Title") },
                        placeholder = { Text("e.g. Q2 Founder Strategy Brief") },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(8.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = AmberPrimary,
                            unfocusedBorderColor = BorderSlate,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        )
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    OutlinedTextField(
                        value = transcriptInput,
                        onValueChange = { transcriptInput = it },
                        label = { Text("Editable Transcript") },
                        placeholder = { Text("Transcribed text appears here. You can also paste speech notes...") },
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(8.dp),
                        minLines = 3,
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = AmberPrimary,
                            unfocusedBorderColor = BorderSlate,
                            focusedTextColor = TextPrimary,
                            unfocusedTextColor = TextPrimary
                        )
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    Button(
                        onClick = {
                            if (transcriptInput.isNotBlank()) {
                                viewModel.saveVoiceSession(titleInput, transcriptInput, language, maxOf(15, elapsedSec))
                                titleInput = ""
                                transcriptInput = ""
                                elapsedSec = 0
                            }
                        },
                        enabled = entitlementCheck.allowed && transcriptInput.isNotBlank(),
                        colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary, contentColor = DarkBg),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(Icons.Default.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Save Transcript to Archive", style = MaterialTheme.typography.labelLarge)
                    }
                }
            }
        }

        // Search Bar for Transcript Archive
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Transcript Archive (${filtered.size})", style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search...", style = MaterialTheme.typography.labelSmall) },
                    trailingIcon = { Icon(Icons.Default.Search, contentDescription = null, modifier = Modifier.size(16.dp)) },
                    modifier = Modifier.width(160.dp),
                    shape = RoundedCornerShape(8.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = AmberPrimary,
                        unfocusedBorderColor = BorderSlate,
                        focusedTextColor = TextPrimary,
                        unfocusedTextColor = TextPrimary
                    )
                )
            }
        }

        // Voice Sessions List
        items(filtered) { session ->
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(14.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(session.title, style = MaterialTheme.typography.titleSmall, color = TextPrimary)
                            Text(
                                text = "${session.language} · ${session.durationSec}s · ${session.retentionDays}d retention",
                                style = MaterialTheme.typography.labelSmall,
                                color = TextTertiary
                            )
                        }

                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(onClick = {
                                tts?.language = if (session.language.startsWith("bn")) Locale("bn", "BD") else Locale.US
                                tts?.speak(session.transcript, TextToSpeech.QUEUE_FLUSH, null, "voice_session")
                            }) {
                                Icon(Icons.AutoMirrored.Filled.VolumeUp, contentDescription = "Play back", tint = AmberPrimary, modifier = Modifier.size(20.dp))
                            }
                            IconButton(onClick = { viewModel.deleteVoiceSession(session.id) }) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete", tint = TextTertiary, modifier = Modifier.size(18.dp))
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(6.dp))
                    Text(session.transcript, style = MaterialTheme.typography.bodySmall, color = TextSecondary)

                    session.handoffBrief?.let { brief ->
                        Spacer(modifier = Modifier.height(8.dp))
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = Color(0x1810B981),
                            border = BorderStroke(1.dp, Color(0x4010B981)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(10.dp)) {
                                Text("Structured Brief Output", style = MaterialTheme.typography.labelSmall, color = EmeraldLight)
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(brief, style = MaterialTheme.typography.bodySmall, color = TextPrimary)
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { viewModel.synthesizeVoiceHandoff(session, "brief") },
                            colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = TextPrimary),
                            border = BorderStroke(1.dp, BorderSlate),
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text("AI Voice-to-Brief", style = MaterialTheme.typography.labelSmall)
                        }

                        Button(
                            onClick = {
                                viewModel.setPendingHandoff(
                                    HandoffIntent(
                                        sourceAgent = "SI-AGENT-02",
                                        targetRoute = "content",
                                        title = "Voice Draft: ${session.title}",
                                        text = session.handoffBrief ?: session.transcript
                                    )
                                )
                                onNavigate("content")
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = Color(0x20E8B95C), contentColor = AmberLight),
                            border = BorderStroke(1.dp, Color(0x40E8B95C)),
                            shape = RoundedCornerShape(6.dp)
                        ) {
                            Text("Send to SI Content (W07)", style = MaterialTheme.typography.labelSmall)
                            Spacer(modifier = Modifier.width(4.dp))
                            Icon(Icons.AutoMirrored.Filled.ArrowForward, contentDescription = null, modifier = Modifier.size(12.dp))
                        }
                    }
                }
            }
        }
    }
}
