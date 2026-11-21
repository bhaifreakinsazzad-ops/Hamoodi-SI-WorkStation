import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_ID = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function classifyError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or unauthorized. Verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota exhausted. Please wait briefly or select a billing-enabled key in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: raw || 'Upstream Gemini request failed.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'hamoodi-si-workspace',
      model: MODEL_ID,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // SI-AGENT-01: Contextual Conversation & File-Grounded Q&A
  app.post('/api/ai/conversation', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Server Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const {
      prompt,
      instructions,
      history,
      groundedSources,
      bilingualPivot,
      routingNode,
      projectName,
    } = req.body as {
      prompt?: string;
      instructions?: string;
      history?: Array<{ role: string; content: string }>;
      groundedSources?: Array<{ title: string; snippet: string }>;
      bilingualPivot?: boolean;
      routingNode?: 'standard' | 'ultra';
      projectName?: string;
    };

    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const sourceBlock =
      groundedSources && groundedSources.length > 0
        ? `\n\nGrounded Workspace Sources (cite explicitly as [Source: Title] when used):\n${groundedSources
            .slice(0, 6)
            .map((s) => `- [${s.title}]: ${s.snippet.slice(0, 600)}`)
            .join('\n')}`
        : '';

    const historyBlock =
      history && history.length > 0
        ? `\n\nRecent Thread Context:\n${history
            .slice(-6)
            .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 500)}`)
            .join('\n')}`
        : '';

    const systemInstruction = [
      'You are SI Conversation Agent (SI-AGENT-01) inside HAMOODI SI Workspace (Made in Bangladesh, Built for the World).',
      'Provide clear, factual, structured Markdown answers. Never claim capabilities outside SI-AGENT-01 scope (no telephony, no CRM management, no unapproved external messaging).',
      projectName ? `Active Project: ${projectName}.` : '',
      bilingualPivot
        ? 'Bilingual Pivot Pattern active: Reason internally in compact English for efficiency, then deliver natural, crisp output matching the user language (Bangla, Banglish, or English).'
        : 'Respond directly in the user language.',
      instructions ? `Reusable Project Instructions: ${instructions}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `${prompt.trim()}${sourceBlock}${historyBlock}`,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: routingNode === 'ultra' ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
          },
        },
      });

      res.json({
        text: response.text ?? '',
        model: MODEL_ID,
        citationsUsed: (groundedSources ?? []).map((s) => s.title),
      });
    } catch (error) {
      const mapped = classifyError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // SI-AGENT-03: Brand-Governed Content Studio
  app.post('/api/ai/content', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Server Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const {
      brief,
      currentDraft,
      format,
      action,
      brandVoice,
      targetLanguage,
    } = req.body as {
      brief?: string;
      currentDraft?: string;
      format?: string;
      action?: 'outline' | 'draft' | 'rewrite' | 'shorten' | 'expand' | 'translate' | 'repurpose';
      brandVoice?: string;
      targetLanguage?: 'English' | 'Bangla' | 'Bilingual';
    };

    if (!brief?.trim() && !currentDraft?.trim()) {
      res.status(400).json({ error: 'A content brief or existing draft is required.' });
      return;
    }

    const systemInstruction = [
      'You are SI Content Agent (SI-AGENT-03) inside HAMOODI SI Workspace.',
      `Target Format: ${format || 'Blog Post'}. Output Language: ${targetLanguage || 'English'}.`,
      brandVoice ? `Strict Brand Voice & Style Rules: ${brandVoice}` : '',
      'Return polished, ready-to-review Markdown without meta-chatter. Do not claim automated social publishing or guaranteed SEO rankings.',
    ]
      .filter(Boolean)
      .join(' ');

    const userPrompt = [
      `Requested Action: ${(action || 'draft').toUpperCase()}`,
      brief ? `Brief:\n${brief}` : '',
      currentDraft ? `Existing Draft:\n${currentDraft}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({
        text: response.text ?? '',
        model: MODEL_ID,
      });
    } catch (error) {
      const mapped = classifyError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // SI-AGENT-02: Voice Transcript -> Structured Brief / Content Handoff
  app.post('/api/ai/voice-handoff', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Server Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { transcript, language, handoffTarget } = req.body as {
      transcript?: string;
      language?: string;
      handoffTarget?: 'brief' | 'content';
    };

    if (!transcript || !transcript.trim()) {
      res.status(400).json({ error: 'Transcript text is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Transform this ${language || 'bilingual'} voice transcript into a clean ${
          handoffTarget === 'content' ? 'content outline and initial draft brief' : 'structured executive action brief with key decisions and next steps'
        }:\n\n${transcript.trim()}`,
        config: {
          systemInstruction:
            'You are SI Voice Agent (SI-AGENT-02) preparing a clean structured handoff inside HAMOODI SI Workspace. Preserve Bangla terms accurately where helpful.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ text: response.text ?? '', model: MODEL_ID });
    } catch (error) {
      const mapped = classifyError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // A02: Prompt-to-Workflow Structured Draft
  app.post('/api/ai/workflow-draft', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Server Gemini API key is not configured. Configure GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const { goal } = req.body as { goal?: string };
    if (!goal || !goal.trim()) {
      res.status(400).json({ error: 'Workflow goal description is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: `Design a safe 3-to-5 step HAMOODI SI Automation Studio (কামের Flow) workflow for this goal: "${goal.trim()}". Use only SI-AGENT-01 (Conversation), SI-AGENT-02 (Voice), SI-AGENT-03 (Content), or WORKSPACE steps. Include at least one requiresApproval: true checkpoint before final output.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              banglaSubtitle: { type: Type.STRING },
              description: { type: Type.STRING },
              trigger: { type: Type.STRING },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    agentCode: { type: Type.STRING },
                    instruction: { type: Type.STRING },
                    requiresApproval: { type: Type.BOOLEAN },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ draft: parsed, model: MODEL_ID });
    } catch (error) {
      const mapped = classifyError(error);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`HAMOODI SI Workspace running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HAMOODI SI server:', err);
  process.exit(1);
});
