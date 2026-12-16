# HAMOODI SI Workspace — Android (Jetpack Compose & Material 3)

The first Synthetic Agentic Intelligence Workspace made in Bangladesh, built for the world. Rewritten natively for Android using Kotlin, Jetpack Compose, Material 3, and Room SQLite persistence.

---

## 🌟 Architecture & Features

### 1. 03 Specialist Governed Agents
- **SI-AGENT-01 (SI Conversation Agent):** Multi-turn conversational synthesis with file-grounded citations, project scoping, and transparent reasoning trace.
- **SI-AGENT-02 (SI Voice Agent):** Speech-to-text recording sessions, audio transcript archives, TTS audio playback, and voice-to-brief handoffs.
- **SI-AGENT-03 (SI Content Agent):** Structured brief-to-outline-to-draft copy engine governed by brand voice guidelines, 7 AI transforms (rewrite, shorten, expand, translate, repurpose, bulletize, formalize), versioning, and diff comparisons.

### 2. 12 Shared Workspace Capabilities (W01–W12)
- **W01 Command Composer:** Omnibar routing with Standard and Ultra advisor nodes.
- **W02 Projects & Workspaces:** Isolated workspace project contexts.
- **W03 Work Graph & Milestones:** Checkpoints and deliverables tied to workspace state.
- **W04 Files & Grounding:** Local file ingestion, artifact viewer, and context injection.
- **W05 Knowledge & Second Brain (Synthetic ঘিলু):** Interactive Canvas `[[wikilink]]` memory graph.
- **W06 Run Timeline:** Step execution trace with token cost and latency.
- **W07 Agent-to-Agent Handoff:** Transfer context between conversation, voice, content, and automations.
- **W08 Search & History:** Hybrid Reciprocal Rank Fusion (RRF, k=60) across notes, files, transcripts, and drafts.
- **W09 Human Approvals:** Interactive human-in-the-loop review gates for risky multi-step runs.
- **W10 Team Spaces:** Multi-seat allocation for scaling studios.
- **W11 Usage & Credit Transparency:** Immutable double-entry ledger (`HOLD`, `SETTLE`, `RELEASE`) and Runaway Circuit Breaker.
- **W12 Privacy & Erasure:** PDPA 2026 JSON export, model training opt-out, and Right to Erasure reset controls.

### 3. 08 Automation Capabilities (A01–A08, কামের Flow)
- 5 Pre-packaged workflows (Morning Briefing, Research Synthesis, Brand Voice Audit, Multilingual Newsletter, Audio-to-Article).
- Composable DAG steps with per-step human approval gates.

### 4. Bilingual Pivot & BDT Pricing Review v3.0
- **Bilingual Pivot Token Optimization:** Intermediate English representation cuts naive Bangla token expansion (~3.5x down to ~1.45x), saving ~58% token overhead.
- **Official BDT Pricing Schedule:** 5 Monthly Tiers at 1/3 launch pricing with NBR Mushak 6.3 5% ITES VAT calculation.

---

## 🛠️ Tech Stack
- **Language:** Kotlin 2.4.21
- **UI Framework:** Jetpack Compose with Material Design 3 (M3)
- **Persistence:** Room Database 2.7.0 (SQLite with reactive Flows)
- **Architecture:** MVVM + Clean Architecture with Repository pattern
- **Typography:** Bundled fonts (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`)
- **Assets:** Official 1024px portrait emblem launcher icons and wordmark
