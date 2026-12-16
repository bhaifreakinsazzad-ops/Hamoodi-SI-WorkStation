package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountTree
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.EditNote
import androidx.compose.material.icons.filled.Folder
import androidx.compose.material.icons.filled.Forum
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Hub
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material.icons.filled.SmartToy
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationDrawerItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.local.AppDatabase
import com.example.domain.PlanId
import com.example.domain.RoutingNode
import com.example.repository.LocalGovernedAiRepository
import com.example.repository.WorkspaceRepository
import com.example.ui.WorkspaceViewModel
import com.example.ui.screens.AutomationStudioScreen
import com.example.ui.screens.CatalogLedgerScreen
import com.example.ui.screens.ContentStudioScreen
import com.example.ui.screens.ConversationScreen
import com.example.ui.screens.GeminiChatScreen
import com.example.ui.screens.HomeScreen
import com.example.ui.screens.SecondBrainScreen
import com.example.ui.screens.VoiceStudioScreen
import com.example.ui.theme.HamoodiSITheme
import kotlinx.coroutines.launch

class WorkspaceViewModelFactory(
    private val repository: WorkspaceRepository,
    private val aiRepository: LocalGovernedAiRepository
) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(WorkspaceViewModel::class.java)) {
            return WorkspaceViewModel(repository, aiRepository) as T
        }
        throw IllegalArgumentException("Unknown ViewModel class")
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)

        val database = AppDatabase.getInstance(applicationContext)
        val repository = WorkspaceRepository(database)
        val aiRepository = LocalGovernedAiRepository()
        val factory = WorkspaceViewModelFactory(repository, aiRepository)

        setContent {
            HamoodiSITheme {
                val viewModel: WorkspaceViewModel = viewModel(factory = factory)
                HamoodiSiApp(viewModel)
            }
        }
    }
}

data class NavItem(
    val route: String,
    val title: String,
    val banglaTag: String,
    val icon: ImageVector,
    val testTag: String
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HamoodiSiApp(viewModel: WorkspaceViewModel) {
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    var currentRoute by remember { mutableStateOf("home") }

    val projects by viewModel.projects.collectAsState()
    val settings by viewModel.settings.collectAsState()
    val statusMessage by viewModel.statusMessage.collectAsState()
    val errorMessage by viewModel.errorMessage.collectAsState()
    val isGenerating by viewModel.isGenerating.collectAsState()

    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(statusMessage) {
        statusMessage?.let {
            snackbarHostState.showSnackbar(it)
            viewModel.clearMessages()
        }
    }

    LaunchedEffect(errorMessage) {
        errorMessage?.let {
            snackbarHostState.showSnackbar("Error: $it")
            viewModel.clearMessages()
        }
    }

    BackHandler(enabled = drawerState.isOpen || currentRoute != "home") {
        if (drawerState.isOpen) {
            scope.launch { drawerState.close() }
        } else {
            currentRoute = "home"
        }
    }

    val curSettings = settings
    val activeProject = projects.find { it.id == curSettings?.activeProjectId } ?: projects.firstOrNull()
    val activePlanId = PlanId.fromString(curSettings?.activePlanId ?: "si-complete")

    val drawerNavItems = listOf(
        NavItem("home", "Command Hub", "W01 · Home", Icons.Default.Home, "nav_drawer_home"),
        NavItem("conversation", "SI Conversation", "SI-AGENT-01", Icons.Default.Forum, "nav_drawer_conversation"),
        NavItem("voice", "SI Voice", "SI-AGENT-02", Icons.Default.Mic, "nav_drawer_voice"),
        NavItem("content", "SI Content", "SI-AGENT-03", Icons.Default.EditNote, "nav_drawer_content"),
        NavItem("automations", "Automations", "কামের Flow · A01-A08", Icons.Default.AccountTree, "nav_drawer_automations"),
        NavItem("brain", "Second Brain", "Synthetic ঘিলু · W04-W08", Icons.Default.Hub, "nav_drawer_brain"),
        NavItem("catalog", "Plans & Ledger", "BDT v3.0 · W11-W12", Icons.Default.ReceiptLong, "nav_drawer_catalog"),
        NavItem("gemini_chat", "Gemini Chatbot", "Multi-turn Role AI", Icons.Default.SmartToy, "nav_drawer_gemini_chat")
    )

    val bottomNavItems = listOf(
        NavItem("home", "Hub", "Home", Icons.Default.Home, "bottom_nav_home"),
        NavItem("conversation", "Chat", "Agent 01", Icons.Default.Forum, "bottom_nav_conversation"),
        NavItem("voice", "Voice", "Agent 02", Icons.Default.Mic, "bottom_nav_voice"),
        NavItem("content", "Content", "Agent 03", Icons.Default.EditNote, "bottom_nav_content"),
        NavItem("automations", "Flow", "কামের", Icons.Default.AccountTree, "bottom_nav_automations")
    )

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = Color(0xFF060F1D),
                modifier = Modifier.width(320.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(16.dp)
                        .verticalScroll(rememberScrollState())
                ) {
                    // Drawer Header with Official Emblem and Wordmark
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(bottom = 16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Image(
                                painter = painterResource(id = R.drawable.hero_display_picture),
                                contentDescription = "HAMOODI SI Emblem",
                                modifier = Modifier
                                    .size(44.dp)
                                    .clip(RoundedCornerShape(8.dp))
                                    .border(1.dp, Color(0xFFE8B95C).copy(alpha = 0.5f), RoundedCornerShape(8.dp)),
                                contentScale = ContentScale.Crop
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Column {
                                Text(
                                    text = "HAMOODI SI",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFFE8B95C)
                                )
                                Text(
                                    text = "Synthetic Agentic Intelligence",
                                    fontSize = 11.sp,
                                    color = Color(0xFF94A3B8)
                                )
                            }
                        }
                        IconButton(
                            onClick = { scope.launch { drawerState.close() } },
                            modifier = Modifier.size(36.dp)
                        ) {
                            Icon(imageVector = Icons.Default.Close, contentDescription = "Close Drawer", tint = Color(0xFF94A3B8))
                        }
                    }

                    // Active Project Section (W02)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .background(Color(0xFF0B1729))
                            .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(8.dp))
                            .padding(10.dp)
                    ) {
                        Column {
                            Text(
                                text = "ACTIVE WORKSPACE (W02)",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF64748B),
                                fontFamily = FontFamily.Monospace
                            )
                            Spacer(modifier = Modifier.height(4.dp))
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        imageVector = Icons.Default.Folder,
                                        contentDescription = null,
                                        tint = Color(0xFFE8B95C),
                                        modifier = Modifier.size(16.dp)
                                    )
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = activeProject?.name ?: "Workspace Project",
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.SemiBold,
                                        color = Color.White
                                    )
                                }
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(Color(0xFF10B981).copy(alpha = 0.2f))
                                        .padding(horizontal = 6.dp, vertical = 2.dp)
                                ) {
                                    Text(
                                        text = activeProject?.banglaTag ?: "প্রকল্প",
                                        fontSize = 10.sp,
                                        color = Color(0xFF10B981)
                                    )
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    // Navigation Items
                    drawerNavItems.forEach { item ->
                        val isSelected = currentRoute == item.route
                        NavigationDrawerItem(
                            label = {
                                Column {
                                    Text(
                                        text = item.title,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        color = if (isSelected) Color(0xFFE8B95C) else Color(0xFFCBD5E1)
                                    )
                                    Text(
                                        text = item.banglaTag,
                                        fontSize = 10.sp,
                                        color = if (isSelected) Color(0xFFE8B95C).copy(alpha = 0.8f) else Color(0xFF64748B)
                                    )
                                }
                            },
                            icon = {
                                Icon(
                                    imageVector = item.icon,
                                    contentDescription = item.title,
                                    tint = if (isSelected) Color(0xFFE8B95C) else Color(0xFF94A3B8)
                                )
                            },
                            selected = isSelected,
                            onClick = {
                                currentRoute = item.route
                                scope.launch { drawerState.close() }
                            },
                            modifier = Modifier
                                .padding(vertical = 2.dp)
                                .testTag(item.testTag),
                            colors = NavigationDrawerItemDefaults.colors(
                                selectedContainerColor = Color(0xFF1E293B),
                                unselectedContainerColor = Color.Transparent
                            ),
                            shape = RoundedCornerShape(8.dp)
                        )
                    }

                    Spacer(modifier = Modifier.weight(1f))
                    Spacer(modifier = Modifier.height(24.dp))

                    // Drawer Footer
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(8.dp))
                            .background(Color(0xFF040B14))
                            .border(1.dp, Color(0xFF1E293B), RoundedCornerShape(8.dp))
                            .padding(10.dp)
                    ) {
                        Column {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(
                                    text = "Plan: ${activePlanId.id.uppercase()}",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = Color(0xFF10B981),
                                    fontFamily = FontFamily.Monospace
                                )
                                Text(
                                    text = "Mushak 6.3 5% VAT",
                                    fontSize = 10.sp,
                                    color = Color(0xFFE8B95C)
                                )
                            }
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                text = "Made in Bangladesh, built for the world.",
                                fontSize = 10.sp,
                                color = Color(0xFF64748B)
                            )
                        }
                    }
                }
            }
        }
    ) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            topBar = {
                CenterAlignedTopAppBar(
                    title = {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = when (currentRoute) {
                                    "home" -> "Command Hub"
                                    "conversation" -> "SI Conversation"
                                    "voice" -> "SI Voice Studio"
                                    "content" -> "SI Content Studio"
                                    "automations" -> "Automations (কামের Flow)"
                                    "brain" -> "Synthetic ঘিলু"
                                    "catalog" -> "BDT Pricing & Ledger"
                                    else -> "HAMOODI SI"
                                },
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        }
                    },
                    navigationIcon = {
                        IconButton(
                            onClick = { scope.launch { drawerState.open() } },
                            modifier = Modifier.testTag("app_bar_menu_button")
                        ) {
                            Icon(
                                imageVector = Icons.Default.Menu,
                                contentDescription = "Open Navigation Menu",
                                tint = Color(0xFFE8B95C)
                            )
                        }
                    },
                    actions = {
                        // Quick shortcuts for Brain and Catalog in top bar
                        IconButton(
                            onClick = { currentRoute = "brain" },
                            modifier = Modifier.testTag("top_action_brain")
                        ) {
                            Icon(
                                imageVector = Icons.Default.Hub,
                                contentDescription = "Second Brain",
                                tint = if (currentRoute == "brain") Color(0xFFE8B95C) else Color(0xFF94A3B8)
                            )
                        }
                        IconButton(
                            onClick = { currentRoute = "catalog" },
                            modifier = Modifier.testTag("top_action_catalog")
                        ) {
                            Icon(
                                imageVector = Icons.Default.ReceiptLong,
                                contentDescription = "Catalog & Ledger",
                                tint = if (currentRoute == "catalog") Color(0xFF10B981) else Color(0xFF94A3B8)
                            )
                        }
                    },
                    colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
                        containerColor = Color(0xFF060F1D)
                    )
                )
            },
            bottomBar = {
                NavigationBar(
                    containerColor = Color(0xFF060F1D),
                    tonalElevation = 8.dp,
                    modifier = Modifier.testTag("main_bottom_nav")
                ) {
                    bottomNavItems.forEach { item ->
                        val isSelected = currentRoute == item.route
                        NavigationBarItem(
                            selected = isSelected,
                            onClick = { currentRoute = item.route },
                            icon = {
                                Icon(
                                    imageVector = item.icon,
                                    contentDescription = item.title,
                                    modifier = Modifier.size(22.dp)
                                )
                            },
                            label = {
                                Text(
                                    text = item.title,
                                    fontSize = 11.sp,
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                )
                            },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = Color(0xFF040B14),
                                selectedTextColor = Color(0xFFE8B95C),
                                indicatorColor = Color(0xFFE8B95C),
                                unselectedIconColor = Color(0xFF94A3B8),
                                unselectedTextColor = Color(0xFF64748B)
                            ),
                            modifier = Modifier.testTag(item.testTag)
                        )
                    }
                }
            },
            containerColor = Color(0xFF040B14)
        ) { paddingValues ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
            ) {
                when (currentRoute) {
                    "home" -> HomeScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "conversation" -> ConversationScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "voice" -> VoiceStudioScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "content" -> ContentStudioScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "automations" -> AutomationStudioScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "brain" -> SecondBrainScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "catalog" -> CatalogLedgerScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    "gemini_chat" -> GeminiChatScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                    else -> HomeScreen(
                        viewModel = viewModel,
                        onNavigate = { route -> currentRoute = route }
                    )
                }
            }
        }
    }
}
