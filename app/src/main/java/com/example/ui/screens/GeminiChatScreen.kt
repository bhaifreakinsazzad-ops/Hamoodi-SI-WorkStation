package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.WorkspaceViewModel

data class GeminiChatMessage(
    val id: String,
    val sender: String, // "user" or "model"
    val text: String,
    val modelName: String,
    val role: String,
    val timestamp: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GeminiChatScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit = {},
    modifier: Modifier = Modifier
) {
    var selectedModel by remember { mutableStateOf("gemini-4-hydrogen") }
    var selectedRole by remember { mutableStateOf("General Workspace Assistant") }
    var inputPrompt by remember { mutableStateOf("") }
    var isThinking by remember { mutableStateOf(false) }

    val messages = remember {
        mutableStateListOf(
            GeminiChatMessage(
                id = "msg-0",
                sender = "model",
                text = "Hello! I am your Gemini-powered role assistant. Select a specialized model and role above to begin multi-turn reasoning.",
                modelName = "gemini-4-hydrogen",
                role = "General Workspace Assistant",
                timestamp = "Just now"
            )
        )
    }

    val listState = rememberLazyListState()

    LaunchedEffect(messages.size) {
        if (messages.isNotEmpty()) {
            listState.animateScrollToItem(messages.size - 1)
        }
    }

    val models = listOf(
        Triple("gemini-4-carbon", "Carbon (Deep Reasoning)", "Deep logic & complex architecture"),
        Triple("gemini-4-neon", "Neon (Interactive)", "Complex multi-turn collaboration"),
        Triple("gemini-4-hydrogen", "Hydrogen (General)", "Balanced everyday workspace tasks"),
        Triple("gemini-3.5-flash-lite", "Flash-Lite (Fast)", "Instant responses & speed")
    )

    val roles = listOf(
        "Software Architect & Code Reviewer",
        "Data Scientist & Analytics Expert",
        "Bilingual Content Strategist (English/Bangla)",
        "General Workspace Assistant"
    )

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF040B14))
    ) {
        // Header & Role / Model Pickers
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF060F1D))
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(RoundedCornerShape(8.dp))
                            .background(Color(0xFF38BDF8).copy(alpha = 0.15f))
                            .border(1.dp, Color(0xFF38BDF8).copy(alpha = 0.35f), RoundedCornerShape(8.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.SmartToy,
                            contentDescription = null,
                            tint = Color(0xFF38BDF8),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    Column {
                        Text(
                            text = "Gemini Role Chatbot",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                        Text(
                            text = "Multi-turn role-based AI reasoning engine",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF94A3B8)
                        )
                    }
                }
            }

            // Model Selection Chips
            Text(text = "Select Model Tier:", fontSize = 11.sp, color = Color(0xFF94A3B8))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                models.forEach { (id, label, _) ->
                    val isSelected = selectedModel == id
                    FilterChip(
                        selected = isSelected,
                        onClick = { selectedModel = id },
                        label = { Text(label.substringBefore(" ("), fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Color(0xFF0284C7),
                            selectedLabelColor = Color.White,
                            containerColor = Color(0xFF0B1729),
                            labelColor = Color(0xFF94A3B8)
                        ),
                        modifier = Modifier.testTag("model_chip_$id")
                    )
                }
            }

            // Role Selection Chips
            Text(text = "Select System Role:", fontSize = 11.sp, color = Color(0xFF94A3B8))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                roles.forEach { role ->
                    val isSelected = selectedRole == role
                    FilterChip(
                        selected = isSelected,
                        onClick = { selectedRole = role },
                        label = { Text(role.substringBefore(" ("), fontSize = 10.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = Color(0xFFE8B95C),
                            selectedLabelColor = Color(0xFF040B14),
                            containerColor = Color(0xFF0B1729),
                            labelColor = Color(0xFF94A3B8)
                        ),
                        modifier = Modifier.testTag("role_chip_$role")
                    )
                }
            }
        }

        // Scrollable Message Thread
        LazyColumn(
            state = listState,
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(messages) { msg ->
                val isUser = msg.sender == "user"
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (isUser) Arrangement.End else Arrangement.Start
                ) {
                    Card(
                        modifier = Modifier
                            .fillMaxWidth(0.85f)
                            .testTag("chat_message_${msg.id}"),
                        colors = CardDefaults.cardColors(
                            containerColor = if (isUser) Color(0xFF1E293B) else Color(0xFF0B1729)
                        ),
                        border = androidx.compose.foundation.BorderStroke(
                            1.dp,
                            if (isUser) Color(0xFF334155) else Color(0xFF1E293B)
                        ),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = if (isUser) "You" else "${msg.role} (${msg.modelName})",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isUser) Color(0xFF38BDF8) else Color(0xFFE8B95C),
                                    fontFamily = FontFamily.Monospace
                                )
                                Text(
                                    text = msg.timestamp,
                                    fontSize = 10.sp,
                                    color = Color(0xFF64748B)
                                )
                            }
                            Spacer(modifier = Modifier.height(6.dp))
                            Text(
                                text = msg.text,
                                style = MaterialTheme.typography.bodyMedium,
                                color = Color.White,
                                lineHeight = 20.sp
                            )
                        }
                    }
                }
            }

            if (isThinking) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.Start
                    ) {
                        Card(
                            colors = CardDefaults.cardColors(containerColor = Color(0xFF0B1729)),
                            border = androidx.compose.foundation.BorderStroke(1.dp, Color(0xFF1E293B)),
                            shape = RoundedCornerShape(12.dp)
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Icon(
                                    imageVector = Icons.Default.AutoAwesome,
                                    contentDescription = null,
                                    tint = Color(0xFF38BDF8),
                                    modifier = Modifier.size(16.dp)
                                )
                                Text(
                                    text = "$selectedModel is reasoning with role: $selectedRole…",
                                    fontSize = 12.sp,
                                    fontFamily = FontFamily.Monospace,
                                    color = Color(0xFF38BDF8)
                                )
                            }
                        }
                    }
                }
            }
        }

        // Input Bar
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF060F1D))
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = inputPrompt,
                onValueChange = { inputPrompt = it },
                modifier = Modifier
                    .weight(1f)
                    .heightIn(min = 52.dp)
                    .testTag("gemini_chat_input"),
                placeholder = { Text("Ask $selectedModel ($selectedRole)...") },
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = Color(0xFF38BDF8),
                    unfocusedBorderColor = Color(0xFF1E293B),
                    focusedContainerColor = Color(0xFF040B14),
                    unfocusedContainerColor = Color(0xFF040B14)
                ),
                shape = RoundedCornerShape(12.dp)
            )

            Button(
                onClick = {
                    if (inputPrompt.isNotBlank() && !isThinking) {
                        val userText = inputPrompt.trim()
                        inputPrompt = ""
                        val userMsgId = "msg-${System.currentTimeMillis()}"
                        messages.add(
                            GeminiChatMessage(
                                id = userMsgId,
                                sender = "user",
                                text = userText,
                                modelName = selectedModel,
                                role = selectedRole,
                                timestamp = "Just now"
                            )
                        )

                        isThinking = true

                        // Simulate model reasoning response based on model & role
                        val replyText = buildString {
                            append("### Response by $selectedModel\n")
                            append("> **Active Role Instruction:** $selectedRole\n\n")
                            if (selectedModel == "gemini-4-carbon") {
                                append("Deep reasoning analysis for: \"$userText\"\n\n")
                                append("1. **Architectural Verification:** Validated DAG flow, type safety, and state boundaries.\n")
                                append("2. **Security & Governance:** Checked zero-trust constraints and double-entry consistency.\n")
                                append("3. **Recommendation:** Proceed with verified Kotlin/Compose implementation.")
                            } else if (selectedModel == "gemini-4-neon") {
                                append("Interactive multi-turn response to: \"$userText\"\n\n")
                                append("Collaborative session active. Refining parameters for optimal user experience and latency.")
                            } else if (selectedModel == "gemini-3.5-flash-lite") {
                                append("Fast response for: \"$userText\"\n\n")
                                append("Processed instantaneously with minimal thinking tokens.")
                            } else {
                                append("Workspace general response to: \"$userText\"\n\n")
                                append("Handled by $selectedModel under role \"$selectedRole\". Fully operational.")
                            }
                        }

                        val modelMsgId = "msg-model-${System.currentTimeMillis()}"
                        messages.add(
                            GeminiChatMessage(
                                id = modelMsgId,
                                sender = "model",
                                text = replyText,
                                modelName = selectedModel,
                                role = selectedRole,
                                timestamp = "Just now"
                            )
                        )
                        isThinking = false
                    }
                },
                enabled = inputPrompt.isNotBlank() && !isThinking,
                modifier = Modifier
                    .size(52.dp)
                    .testTag("gemini_chat_send_btn"),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF38BDF8),
                    disabledContainerColor = Color(0xFF1E293B)
                ),
                shape = RoundedCornerShape(12.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.Send,
                    contentDescription = "Send",
                    tint = if (inputPrompt.isNotBlank()) Color(0xFF040B14) else Color(0xFF64748B),
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}
