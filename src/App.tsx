import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { fetchAiHealth } from './lib/aiClient';
import { useWorkspaceStore } from './store/useWorkspaceStore';
import { AutomationStudioView } from './views/AutomationStudioView';
import { CatalogPricingLedgerView } from './views/CatalogPricingLedgerView';
import { ContentStudioView } from './views/ContentStudioView';
import { ConversationView } from './views/ConversationView';
import { HomeHubView } from './views/HomeHubView';
import { SecondBrainView } from './views/SecondBrainView';
import { VoiceStudioView } from './views/VoiceStudioView';

export function App() {
  const hydrated = useWorkspaceStore((s) => s.hydrated);
  const hydrate = useWorkspaceStore((s) => s.hydrate);
  const setAiConfigured = useWorkspaceStore((s) => s.setAiConfigured);

  useEffect(() => {
    void hydrate();
    void fetchAiHealth()
      .then((res) => setAiConfigured(Boolean(res.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, [hydrate, setAiConfigured]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#040b14] text-slate-300">
        <div className="text-center space-y-2">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
            HAMOODI SI WORKSPACE
          </p>
          <p className="text-sm text-slate-400">Initializing Synthetic ঘিলু IndexedDB…</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomeHubView />} />
          <Route path="/conversation" element={<ConversationView />} />
          <Route path="/voice" element={<VoiceStudioView />} />
          <Route path="/content" element={<ContentStudioView />} />
          <Route path="/automations" element={<AutomationStudioView />} />
          <Route path="/brain" element={<SecondBrainView />} />
          <Route path="/catalog" element={<CatalogPricingLedgerView />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;
