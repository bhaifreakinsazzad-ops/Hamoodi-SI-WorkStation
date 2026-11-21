export interface ConversationApiPayload {
  prompt: string;
  instructions?: string;
  history?: Array<{ role: string; content: string }>;
  groundedSources?: Array<{ title: string; snippet: string }>;
  bilingualPivot: boolean;
  routingNode: 'standard' | 'ultra';
  projectName?: string;
}

export interface ContentApiPayload {
  brief?: string;
  currentDraft?: string;
  format: string;
  action: 'outline' | 'draft' | 'rewrite' | 'shorten' | 'expand' | 'translate' | 'repurpose';
  brandVoice?: string;
  targetLanguage: 'English' | 'Bangla' | 'Bilingual';
}

export interface VoiceHandoffApiPayload {
  transcript: string;
  language: string;
  handoffTarget: 'brief' | 'content';
}

export interface WorkflowDraftApiResponse {
  draft: {
    name: string;
    banglaSubtitle?: string;
    description: string;
    trigger?: string;
    steps: Array<{
      title: string;
      agentCode: string;
      instruction: string;
      requiresApproval: boolean;
    }>;
  };
  model: string;
}

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed with HTTP ${response.status}`);
  }
  return data;
}

export function fetchAiHealth(): Promise<{
  ok: boolean;
  model: string;
  aiConfigured: boolean;
}> {
  return fetch('/api/health').then((r) => r.json());
}

export function requestConversationCompletion(
  payload: ConversationApiPayload,
  signal?: AbortSignal,
): Promise<{ text: string; model: string; citationsUsed: string[] }> {
  return postJson('/api/ai/conversation', payload, signal);
}

export function requestContentGeneration(
  payload: ContentApiPayload,
  signal?: AbortSignal,
): Promise<{ text: string; model: string }> {
  return postJson('/api/ai/content', payload, signal);
}

export function requestVoiceHandoff(
  payload: VoiceHandoffApiPayload,
  signal?: AbortSignal,
): Promise<{ text: string; model: string }> {
  return postJson('/api/ai/voice-handoff', payload, signal);
}

export function requestWorkflowDraft(
  goal: string,
  signal?: AbortSignal,
): Promise<WorkflowDraftApiResponse> {
  return postJson('/api/ai/workflow-draft', { goal }, signal);
}
