package com.example.ui.screens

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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.domain.WorkflowDefinition
import com.example.domain.WorkflowRunStatus
import com.example.domain.WorkflowStepStatus
import com.example.ui.WorkspaceViewModel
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
fun AutomationStudioScreen(
    viewModel: WorkspaceViewModel,
    onNavigate: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val workflows by viewModel.workflows.collectAsState()
    val workflowRuns by viewModel.workflowRuns.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val isGenerating by viewModel.isGenerating.collectAsState()
    val statusMessage by viewModel.statusMessage.collectAsState()
    val errorMessage by viewModel.errorMessage.collectAsState()

    var selectedWorkflowId by remember { mutableStateOf(workflows.firstOrNull()?.id) }
    var goalPrompt by remember { mutableStateOf("") }

    // Step adder state
    var newStepTitle by remember { mutableStateOf("") }
    var newStepAgent by remember { mutableStateOf("SI-AGENT-01") }
    var newStepGate by remember { mutableStateOf(true) }

    val activeWorkflow = workflows.find { it.id == selectedWorkflowId } ?: workflows.firstOrNull()
    val activeRun = workflowRuns.find { it.workflowId == activeWorkflow?.id }

    LazyColumn(
        modifier = modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        // Header Card
        item {
            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp),
                colors = CardDefaults.cardColors(containerColor = SurfaceDark),
                border = BorderStroke(1.dp, BorderSlate)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "কামের Flow · A01–A08 · SHARED WORKSPACE CAPABILITY (NOT A 4TH AGENT)",
                        style = MaterialTheme.typography.labelSmall,
                        color = EmeraldLight
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "SI Automation Studio",
                        style = MaterialTheme.typography.titleMedium,
                        color = TextPrimary
                    )
                    Text(
                        text = "Orchestrate entitled specialist agents with Human Approval Gates (W09) and safe step caps.",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextSecondary
                    )

                    Spacer(modifier = Modifier.height(14.dp))

                    // A02 Prompt to Workflow
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        OutlinedTextField(
                            value = goalPrompt,
                            onValueChange = { goalPrompt = it },
                            placeholder = { Text("A02: describe workflow goal (e.g. 'Turn Bangla voice notes into an executive brief with human sign-off')...") },
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(8.dp),
                            maxLines = 2,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = AmberPrimary,
                                unfocusedBorderColor = BorderSlate,
                                focusedTextColor = TextPrimary,
                                unfocusedTextColor = TextPrimary
                            )
                        )

                        Button(
                            onClick = {
                                if (goalPrompt.isNotBlank()) {
                                    viewModel.draftWorkflowWithAi(goalPrompt)
                                    goalPrompt = ""
                                }
                            },
                            enabled = !isGenerating && goalPrompt.isNotBlank(),
                            colors = ButtonDefaults.buttonColors(containerColor = AmberPrimary, contentColor = DarkBg),
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Icon(Icons.Default.AutoAwesome, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("AI Draft Flow", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
            }
        }

        // Workflow Selector List
        item {
            Text("Official Patterns & Workflows (${workflows.size})", style = MaterialTheme.typography.titleSmall, color = TextPrimary)
            Spacer(modifier = Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                workflows.forEach { wf ->
                    val isSelected = wf.id == activeWorkflow?.id
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = if (isSelected) Color(0x28E8B95C) else CardElevated,
                        border = BorderStroke(1.dp, if (isSelected) AmberPrimary else BorderSlate),
                        modifier = Modifier
                            .clickable { selectedWorkflowId = wf.id }
                            .padding(vertical = 4.dp, horizontal = 8.dp)
                    ) {
                        Text(
                            text = wf.name,
                            style = MaterialTheme.typography.labelMedium,
                            color = if (isSelected) AmberLight else TextSecondary,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 4.dp)
                        )
                    }
                }
            }
        }

        // Active Workflow Execution & Approval Gate Card
        activeWorkflow?.let { wf ->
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
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(wf.name, style = MaterialTheme.typography.titleMedium, color = TextPrimary)
                                Text(wf.banglaSubtitle, style = MaterialTheme.typography.labelSmall, color = EmeraldLight)
                                Spacer(modifier = Modifier.height(4.dp))
                                Text(wf.description, style = MaterialTheme.typography.bodySmall, color = TextSecondary)
                            }

                            Button(
                                onClick = { viewModel.runWorkflow(wf) },
                                colors = ButtonDefaults.buttonColors(containerColor = EmeraldAccent, contentColor = DarkBg),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Icon(Icons.Default.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("Run Flow", style = MaterialTheme.typography.labelLarge)
                            }
                        }

                        // Human Approval Gate Checkpoint Banner (W09)
                        if (activeRun?.status == WorkflowRunStatus.WAITING_APPROVAL) {
                            Spacer(modifier = Modifier.height(14.dp))
                            Surface(
                                shape = RoundedCornerShape(10.dp),
                                color = Color(0x30F59E0B),
                                border = BorderStroke(1.dp, AmberPrimary),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(modifier = Modifier.padding(14.dp)) {
                                    Row(
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                                    ) {
                                        Icon(Icons.Default.Shield, contentDescription = null, tint = AmberLight, modifier = Modifier.size(20.dp))
                                        Text(
                                            text = "Human Approval Gate Paused (W09 · A07)",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = AmberLight
                                        )
                                    }
                                    Spacer(modifier = Modifier.height(6.dp))
                                    val currentStep = wf.steps.getOrNull(activeRun.currentStepIndex)
                                    Text(
                                        text = "Reviewer checkpoint before executing: \"${currentStep?.title ?: "Step"}\". Confirm to proceed or reject to release held credits.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = TextPrimary
                                    )
                                    Spacer(modifier = Modifier.height(10.dp))
                                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                        Button(
                                            onClick = { viewModel.resolveApprovalGate(activeRun, wf, true) },
                                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldAccent, contentColor = DarkBg),
                                            shape = RoundedCornerShape(6.dp)
                                        ) {
                                            Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Text("Approve & Continue", style = MaterialTheme.typography.labelMedium)
                                        }

                                        OutlinedButton(
                                            onClick = { viewModel.resolveApprovalGate(activeRun, wf, false) },
                                            colors = ButtonDefaults.outlinedButtonColors(contentColor = RoseAccent),
                                            border = BorderStroke(1.dp, RoseAccent),
                                            shape = RoundedCornerShape(6.dp)
                                        ) {
                                            Icon(Icons.Default.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(modifier = Modifier.width(4.dp))
                                            Text("Reject & Release Hold", style = MaterialTheme.typography.labelMedium)
                                        }
                                    }
                                }
                            }
                        }

                        // Steps Timeline (A03 Visual Flow)
                        Spacer(modifier = Modifier.height(14.dp))
                        Text("Visual Workflow Steps", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                        Spacer(modifier = Modifier.height(8.dp))

                        wf.steps.forEachIndexed { idx, step ->
                            val log = activeRun?.stepLogs?.getOrNull(idx)
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = CardElevated,
                                border = BorderStroke(1.dp, BorderSlate),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp)
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = "${idx + 1}. ${step.title}",
                                            style = MaterialTheme.typography.titleSmall,
                                            color = TextPrimary
                                        )
                                        Text(
                                            text = "${step.agentCode} · ${if (step.requiresApproval) "Human Approval Gate Active" else "Auto Step"}",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = if (step.requiresApproval) AmberLight else TextTertiary
                                        )
                                        log?.outputPreview?.let { preview ->
                                            Spacer(modifier = Modifier.height(4.dp))
                                            Text(
                                                text = preview,
                                                style = MaterialTheme.typography.bodySmall,
                                                color = EmeraldLight
                                            )
                                        }
                                    }

                                    log?.status?.let { st ->
                                        Text(
                                            text = st.name,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = when (st) {
                                                WorkflowStepStatus.COMPLETED -> EmeraldLight
                                                WorkflowStepStatus.WAITING_APPROVAL -> AmberLight
                                                WorkflowStepStatus.REJECTED -> RoseAccent
                                                else -> TextTertiary
                                            }
                                        )
                                    }
                                }
                            }
                        }

                        // Append step mini-builder
                        Spacer(modifier = Modifier.height(12.dp))
                        Text("Append Step to Visual Flow (A03)", style = MaterialTheme.typography.labelSmall, color = TextTertiary)
                        Spacer(modifier = Modifier.height(6.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            OutlinedTextField(
                                value = newStepTitle,
                                onValueChange = { newStepTitle = it },
                                placeholder = { Text("Step title...") },
                                modifier = Modifier.weight(1f),
                                shape = RoundedCornerShape(8.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = AmberPrimary,
                                    unfocusedBorderColor = BorderSlate,
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary
                                )
                            )

                            Button(
                                onClick = {
                                    if (newStepTitle.isNotBlank()) {
                                        viewModel.addManualStepToWorkflow(wf, newStepTitle, newStepAgent, newStepGate)
                                        newStepTitle = ""
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = CardElevated, contentColor = TextPrimary),
                                border = BorderStroke(1.dp, BorderSlate),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(modifier = Modifier.width(4.dp))
                                Text("Add", style = MaterialTheme.typography.labelSmall)
                            }
                        }
                    }
                }
            }
        }
    }
}
