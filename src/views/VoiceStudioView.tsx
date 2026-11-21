import {
  AlertTriangle,
  ArrowUpRight,
  Mic,
  MicOff,
  Save,
  Search,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EntitlementLockNotice } from '../components/EntitlementLockNotice';
import type { VoiceSessionRecord } from '../db/workspaceDb';
import {
  checkAgentEntitlement,
  computeEffectiveEntitlements,
} from '../domain/entitlements';
import { requestVoiceHandoff } from '../lib/aiClient';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function VoiceStudioView() {
  const navigate = useNavigate();
  const voiceSessions = useWorkspaceStore((s) => s.voiceSessions);
  const settings = useWorkspaceStore((s) => s.settings);
  const addVoiceSession = useWorkspaceStore((s) => s.addVoiceSession);
  const updateVoiceSession = useWorkspaceStore((s) => s.updateVoiceSession);
  const deleteVoiceSession = useWorkspaceStore((s) => s.deleteVoiceSession);
  const incrementUsage = useWorkspaceStore((s) => s.incrementUsage);
  const appendLedgerEntry = useWorkspaceStore((s) => s.appendLedgerEntry);
  const updateRoutingSettings = useWorkspaceStore((s) => s.updateRoutingSettings);
  const setPendingHandoff = useWorkspaceStore((s) => s.setPendingHandoff);

  const [language, setLanguage] = useState<'bn-BD' | 'en-US'>('bn-BD');
  const [title, setTitle] = useState('');
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [handoffBusyId, setHandoffBusyId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const timerRef = useRef<number | null>(null);

  const entitlements = computeEffectiveEntitlements(settings.activePlanId, settings.activeAddOns);
  const entitlementCheck = checkAgentEntitlement(entitlements, 'SI-AGENT-02', {
    ...settings.usage,
    activeFlowsCount: 0,
  });

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startMicCapture = () => {
    setStatusError('');
    setStatusNotice('');
    if (!entitlementCheck.allowed) {
      setStatusError(entitlementCheck.reason ?? 'SI Voice Agent is locked on your plan.');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setStatusError(
        'Browser Web Speech API is unavailable in this environment. You can still paste or type a bilingual voice transcript below and save or hand it off.',
      );
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = language;
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const combined = Array.from(event.results)
        .map((res) => res[0].transcript)
        .join(' ');
      setTranscript(combined);
    };

    recognition.onerror = (event) => {
      setStatusError(`Microphone capture note: ${event.error}`);
      stopMicCapture();
    };

    recognition.onend = () => {
      setIsListening(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };

    recognitionRef.current = recognition;
    setElapsedSec(0);
    setIsListening(true);
    recognition.start();
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  };

  const stopMicCapture = () => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleSaveSession = async () => {
    const cleanedTranscript = transcript.trim();
    if (!cleanedTranscript) {
      setStatusError('Record speech or enter a transcript before saving the voice session.');
      return;
    }
    if (!entitlementCheck.allowed) {
      setStatusError(entitlementCheck.reason ?? 'SI Voice Agent is locked.');
      return;
    }

    setStatusError('');
    const duration = Math.max(15, elapsedSec || Math.ceil(cleanedTranscript.split(/\s+/).length * 0.45));
    const minutesUsed = Number(Math.max(0.5, duration / 60).toFixed(1));
    const runId = `run-voice-${Date.now()}`;
    const nowIso = new Date().toISOString();

    const session: VoiceSessionRecord = {
      id: `voice-${Date.now()}`,
      projectId: settings.activeProjectId,
      title: title.trim() || `Voice Session (${language})`,
      language,
      durationSec: duration,
      transcript: cleanedTranscript,
      retentionDays: settings.voiceRetentionDays,
      createdAt: nowIso,
    };

    await addVoiceSession(session);
    await incrementUsage({ voiceMinutesUsed: minutesUsed });
    await appendLedgerEntry({
      id: `led-voice-${Date.now()}`,
      runId,
      timestamp: nowIso,
      agentCode: 'SI-AGENT-02',
      type: 'SETTLE',
      credits: Math.max(1, Math.ceil(minutesUsed)),
      bucket: 'subscription',
      summary: `Voice transcript saved · ${session.title} (${duration}s, ${language})`,
      bilingualPivotApplied: language === 'bn-BD' && settings.bilingualPivotEnabled,
      tokensSaved: language === 'bn-BD' ? 48 : 0,
    });

    setTitle('');
    setTranscript('');
    setElapsedSec(0);
    setStatusNotice(`Saved "${session.title}" to searchable voice archive.`);
  };

  const handleSpeakPlayback = (session: VoiceSessionRecord) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setStatusError('Spoken playback is not supported by this browser.');
      return;
    }
    if (speakingId === session.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(session.transcript);
    utterance.lang = session.language;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(session.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleVoiceHandoff = async (
    session: VoiceSessionRecord,
    target: 'brief' | 'content',
  ) => {
    setStatusError('');
    setHandoffBusyId(session.id);

    try {
      const response = await requestVoiceHandoff({
        transcript: session.transcript,
        language: session.language,
        handoffTarget: target,
      });

      const updated: VoiceSessionRecord = {
        ...session,
        handoffBrief: response.text,
      };
      await updateVoiceSession(updated);

      if (target === 'content') {
        setPendingHandoff({
          sourceAgent: 'SI-AGENT-02',
          targetRoute: '/content',
          title: `Voice Article: ${session.title}`,
          text: response.text || session.transcript,
        });
        navigate('/content');
      } else {
        setStatusNotice(`Generated structured brief for "${session.title}".`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Voice handoff failed.';
      setStatusError(message);
    } finally {
      setHandoffBusyId(null);
    }
  };

  const handleDirectContentHandoff = (session: VoiceSessionRecord) => {
    setPendingHandoff({
      sourceAgent: 'SI-AGENT-02',
      targetRoute: '/content',
      title: `Voice Draft: ${session.title}`,
      text: session.handoffBrief || session.transcript,
    });
    navigate('/content');
  };

  const filteredSessions = voiceSessions.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      s.title.toLowerCase().includes(q) ||
      s.transcript.toLowerCase().includes(q) ||
      (s.handoffBrief ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-6">
      {!entitlementCheck.allowed && (
        <EntitlementLockNotice
          agentCode="SI-AGENT-02"
          agentName="SI Voice Agent"
          reason={entitlementCheck.reason ?? 'Locked on active plan.'}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Voice Capture Console */}
        <section className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] text-amber-300">SI-AGENT-02 · ভয়েস এজেন্ট</p>
              <h1 className="text-lg font-bold text-slate-100">SI Voice Session Studio</h1>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-300">
              {settings.usage.voiceMinutesUsed}/{entitlements.limits.voiceMinutes} min
            </span>
          </div>

          {/* Language & Retention Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="voice-language-select"
                className="block text-[11px] font-medium text-slate-400"
              >
                Session Language
              </label>
              <select
                id="voice-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'bn-BD' | 'en-US')}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                <option value="bn-BD">বাংলা (bn-BD)</option>
                <option value="en-US">English (en-US)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="voice-retention-select"
                className="block text-[11px] font-medium text-slate-400"
              >
                PDPA Retention Window
              </label>
              <select
                id="voice-retention-select"
                value={settings.voiceRetentionDays}
                onChange={(e) =>
                  void updateRoutingSettings({
                    voiceRetentionDays: Number(e.target.value) as 7 | 30 | 90,
                  })
                }
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-2.5 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              >
                <option value={7}>7 days</option>
                <option value={30}>30 days</option>
                <option value={90}>90 days</option>
              </select>
            </div>
          </div>

          {/* Mic Capture Control */}
          <div className="rounded-lg border border-slate-800 bg-[#050d18] p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-200">
                {isListening ? 'Listening via Browser Microphone…' : 'Browser Mic Session Ready'}
              </p>
              <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-400">
                Elapsed: {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                {String(elapsedSec % 60).padStart(2, '0')} · {language}
              </p>
            </div>
            <button
              type="button"
              disabled={!entitlementCheck.allowed}
              onClick={isListening ? stopMicCapture : startMicCapture}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-40 ${
                isListening
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="h-4 w-4" aria-hidden="true" />
                  <span>Stop Mic</span>
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  <span>Start Mic</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            <div>
              <label htmlFor="voice-session-title" className="block text-xs text-slate-300">
                Session Title
              </label>
              <input
                id="voice-session-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Q2 Dhaka Partner Sync Notes"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="voice-transcript-input" className="block text-xs text-slate-300">
                Live / Editable Transcript
              </label>
              <textarea
                id="voice-transcript-input"
                rows={5}
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Live speech-to-text appears here, or type/paste a Bangla or English voice memo..."
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={!entitlementCheck.allowed}
              onClick={() => void handleSaveSession()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-amber-400/50 bg-amber-400/15 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/25 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Transcript to Archive</span>
            </button>
          </div>

          {statusError && (
            <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{statusError}</span>
            </div>
          )}

          {statusNotice && (
            <p role="status" className="text-xs text-emerald-300">
              {statusNotice}
            </p>
          )}

          <p className="border-t border-slate-800 pt-3 text-[11px] text-slate-400">
            Scope boundary: Browser/app voice sessions only. Excludes PSTN phone calls, business phone numbers, VoIP, and automated call routing.
          </p>
        </section>

        {/* Searchable Transcript Archive & Handoffs */}
        <section className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Searchable Transcript Archive
              </h2>
              <p className="text-xs text-slate-400">
                Play back spoken transcripts or hand off into SI Content briefs (W07).
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search voice transcripts"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search transcripts…"
                className="w-full rounded-md border border-slate-700 bg-[#050d18] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredSessions.map((session) => (
              <article
                key={session.id}
                className="rounded-lg border border-slate-800 bg-[#050d18] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-100">{session.title}</h3>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      {session.language} · {session.durationSec}s · Retention {session.retentionDays}d
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSpeakPlayback(session)}
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-[#0b1729] px-2.5 py-1 text-xs text-slate-200 hover:border-amber-400/50"
                    >
                      {speakingId === session.id ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          <span>Stop</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          <span>Speak</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteVoiceSession(session.id)}
                      aria-label={`Delete voice session ${session.title}`}
                      className="rounded border border-slate-800 p-1.5 text-slate-500 hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-slate-300">{session.transcript}</p>

                {session.handoffBrief && (
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs text-emerald-100">
                    <p className="font-mono text-[10px] uppercase text-emerald-300">
                      Structured Brief Output
                    </p>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                      {session.handoffBrief}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    disabled={!entitlementCheck.allowed || handoffBusyId === session.id}
                    onClick={() => void handleVoiceHandoff(session, 'brief')}
                    className="rounded border border-slate-700 bg-[#0b1729] px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-amber-400/50 disabled:opacity-40"
                  >
                    {handoffBusyId === session.id ? 'Synthesizing…' : 'AI Voice-to-Brief'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectContentHandoff(session)}
                    className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-400/20"
                  >
                    <span>Send to SI Content (W07)</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}

            {filteredSessions.length === 0 && (
              <div className="rounded-lg border border-dashed border-slate-700/80 p-8 text-center">
                <p className="text-sm font-medium text-slate-200">No matching voice sessions</p>
                <p className="mt-1 text-xs text-slate-400">
                  Start a mic session or save a transcript on the left to build your archive.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
