import {
  Brain,
  FileText,
  FolderPlus,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  buildBrainGraph,
  hybridSearchDocuments,
  type KnowledgeNote,
  type SearchableDocument,
} from '../domain/brainGraph';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

export function SecondBrainView() {
  const projects = useWorkspaceStore((s) => s.projects);
  const notes = useWorkspaceStore((s) => s.notes);
  const files = useWorkspaceStore((s) => s.files);
  const threads = useWorkspaceStore((s) => s.threads);
  const voiceSessions = useWorkspaceStore((s) => s.voiceSessions);
  const contentDrafts = useWorkspaceStore((s) => s.contentDrafts);
  const settings = useWorkspaceStore((s) => s.settings);

  const upsertNote = useWorkspaceStore((s) => s.upsertNote);
  const deleteNote = useWorkspaceStore((s) => s.deleteNote);
  const addFile = useWorkspaceStore((s) => s.addFile);
  const deleteFile = useWorkspaceStore((s) => s.deleteFile);
  const createProject = useWorkspaceStore((s) => s.createProject);
  const setActiveProject = useWorkspaceStore((s) => s.setActiveProject);

  const [activeTab, setActiveTab] = useState<'brain' | 'files' | 'search' | 'projects'>('brain');

  // Knowledge Note editor state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteTags, setNoteTags] = useState('strategy, bangladesh');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string>(files[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState('');

  // New Project form
  const [projName, setProjName] = useState('');
  const [projBangla, setProjBangla] = useState('');
  const [projDesc, setProjDesc] = useState('');
  const [feedback, setFeedback] = useState('');

  const graph = useMemo(() => buildBrainGraph(notes), [notes]);

  const allSearchDocs: SearchableDocument[] = useMemo(() => {
    return [
      ...notes.map((n) => ({
        id: n.id,
        kind: 'note' as const,
        title: n.title,
        content: n.body,
        projectId: n.projectId,
        updatedAt: n.updatedAt,
      })),
      ...files.map((f) => ({
        id: f.id,
        kind: 'file' as const,
        title: f.name,
        content: f.content,
        projectId: f.projectId,
        updatedAt: f.createdAt,
      })),
      ...threads.map((t) => ({
        id: t.id,
        kind: 'thread' as const,
        title: t.title,
        content: t.messages.map((m) => m.content).join('\n'),
        projectId: t.projectId,
        updatedAt: t.updatedAt,
      })),
      ...voiceSessions.map((v) => ({
        id: v.id,
        kind: 'transcript' as const,
        title: v.title,
        content: `${v.transcript} ${v.handoffBrief ?? ''}`,
        projectId: v.projectId,
        updatedAt: v.createdAt,
      })),
      ...contentDrafts.map((d) => ({
        id: d.id,
        kind: 'draft' as const,
        title: d.title,
        content: `${d.brief} ${d.versions[d.versions.length - 1]?.body ?? ''}`,
        projectId: d.projectId,
        updatedAt: d.updatedAt,
      })),
    ];
  }, [notes, files, threads, voiceSessions, contentDrafts]);

  const searchHits = useMemo(
    () => hybridSearchDocuments(allSearchDocs, searchQuery),
    [allSearchDocs, searchQuery],
  );

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteBody.trim()) {
      setFeedback('Both note title and body are required.');
      return;
    }

    const note: KnowledgeNote = {
      id: editingNoteId ?? `note-${Date.now()}`,
      projectId: settings.activeProjectId,
      title: noteTitle.trim(),
      body: noteBody.trim(),
      tags: noteTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    };

    await upsertNote(note);
    setNoteTitle('');
    setNoteBody('');
    setEditingNoteId(null);
    setFeedback(`Saved "${note.title}" to Synthetic ঘিলু memory graph.`);
  };

  const handleEditNote = (note: KnowledgeNote) => {
    setEditingNoteId(note.id);
    setNoteTitle(note.title);
    setNoteBody(note.body);
    setNoteTags(note.tags.join(', '));
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const record = {
      id: `file-${Date.now()}`,
      projectId: settings.activeProjectId,
      name: file.name,
      mimeType: file.type || 'text/plain',
      sizeBytes: file.size,
      content: text.slice(0, 40000),
      kind: 'uploaded' as const,
      createdAt: new Date().toISOString(),
    };
    await addFile(record);
    setSelectedFileId(record.id);
    setFeedback(`Uploaded "${file.name}" to Files & Artifact Library (W04).`);
    event.target.value = '';
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      setFeedback('Project name is required.');
      return;
    }
    const created = await createProject(
      projName,
      projBangla,
      projDesc || 'Governed HAMOODI SI workspace project.',
      'Ground responses in uploaded project files and Synthetic ঘিলু notes.',
    );
    setProjName('');
    setProjBangla('');
    setProjDesc('');
    setFeedback(`Created & activated project "${created.name}".`);
  };

  const selectedFile = files.find((f) => f.id === selectedFileId) ?? files[0] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[11px] text-amber-300">
            SYNTHETIC ঘিলু · W02 PROJECTS · W04 FILES · W05 SECOND BRAIN · W08 SEARCH
          </p>
          <h1 className="text-xl font-bold text-slate-100">
            Knowledge, Second Brain & Artifact Library
          </h1>
        </div>

        <div
          role="tablist"
          aria-label="Second Brain sections"
          className="inline-flex flex-wrap rounded-lg border border-slate-800 bg-[#050d18] p-1 text-xs"
        >
          {(
            [
              { id: 'brain', label: `Brain Map (${notes.length})` },
              { id: 'files', label: `Files & Artifacts (${files.length})` },
              { id: 'search', label: 'Unified Search (W08)' },
              { id: 'projects', label: `Projects (${projects.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <p role="status" className="text-xs text-emerald-300">
          {feedback}
        </p>
      )}

      {/* TAB 1: SYNTHETIC ঘিলু BRAIN MAP & NOTES (W05) */}
      {activeTab === 'brain' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-slate-100">
                    Interactive [[wikilink]] Memory Graph
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {graph.nodes.length} nodes · {graph.edges.length} links
                </span>
              </div>

              <svg
                viewBox="0 0 640 360"
                role="img"
                aria-label="Synthetic ঘিলু Knowledge Graph"
                className="mt-3 h-72 w-full rounded-lg border border-slate-800/80 bg-[#040a12]"
              >
                {graph.edges.map((edge) => {
                  const src = graph.nodes.find((n) => n.id === edge.source);
                  const tgt = graph.nodes.find((n) => n.id === edge.target);
                  if (!src || !tgt) return null;
                  return (
                    <line
                      key={`${edge.source}-${edge.target}`}
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke="#334155"
                      strokeWidth="1.4"
                    />
                  );
                })}
                {graph.nodes.map((node) => (
                  <g key={node.id}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === 'note' ? 11 : 7}
                      fill={node.kind === 'note' ? '#e8b95c' : '#10b981'}
                      fillOpacity={node.kind === 'note' ? 0.9 : 0.45}
                      stroke="#040b14"
                      strokeWidth="2"
                    />
                    <text
                      x={node.x}
                      y={node.y + 23}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontFamily="DM Sans, sans-serif"
                    >
                      {node.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            {/* Notes List with Correction & Deletion Controls */}
            <div className="space-y-2.5">
              {notes.map((note) => (
                <article
                  key={note.id}
                  className="rounded-xl border border-slate-800/90 bg-[#081324] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">{note.title}</h3>
                      <p className="font-mono text-[11px] text-slate-400">
                        {note.tags.join(' · ') || 'untagged'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleEditNote(note)}
                        className="rounded border border-slate-700 bg-[#050d18] px-2 py-1 text-[11px] text-slate-200 hover:border-amber-400/50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteNote(note.id)}
                        aria-label={`Delete note ${note.title}`}
                        className="rounded border border-slate-800 p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">{note.body}</p>
                </article>
              ))}
            </div>
          </div>

          {/* Right: Create / Edit Knowledge Note */}
          <form
            onSubmit={handleSaveNote}
            className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-3 h-fit"
          >
            <h2 className="text-sm font-semibold text-slate-100">
              {editingNoteId ? 'Update Memory Note' : 'Add Knowledge Note (W05)'}
            </h2>
            <p className="text-xs text-slate-400">
              Use <code className="font-mono text-amber-300">[[Note Title]]</code> syntax to link
              concepts in your Brain Map.
            </p>

            <div>
              <label htmlFor="note-title-input" className="block text-xs text-slate-300">
                Note Title
              </label>
              <input
                id="note-title-input"
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="e.g., Enterprise Pilot Rubric"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="note-body-input" className="block text-xs text-slate-300">
                Memory Content (supports [[wikilinks]])
              </label>
              <textarea
                id="note-body-input"
                rows={5}
                value={noteBody}
                onChange={(e) => setNoteBody(e.target.value)}
                placeholder="Connect this note to [[Bilingual Pivot]] or [[Dhaka Launch Plan]]..."
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] p-3 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="note-tags-input" className="block text-xs text-slate-300">
                Tags (comma separated)
              </label>
              <input
                id="note-tags-input"
                type="text"
                value={noteTags}
                onChange={(e) => setNoteTags(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-3 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{editingNoteId ? 'Save Changes' : 'Commit to ঘিলু'}</span>
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNoteTitle('');
                    setNoteBody('');
                  }}
                  className="rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-300"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* TAB 2: FILES & ARTIFACT LIBRARY (W04) */}
      {activeTab === 'files' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#081324] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-100">
                Workspace Files & Artifacts
              </h2>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload File</span>
                <input
                  type="file"
                  accept=".txt,.md,.csv,.json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="space-y-1.5">
              {files.map((file) => (
                <div
                  key={file.id}
                  className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs ${
                    selectedFile?.id === file.id
                      ? 'border-amber-400/50 bg-amber-400/10 text-amber-100'
                      : 'border-slate-800 bg-[#050d18] text-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedFileId(file.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <FileText className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="truncate font-medium">{file.name}</div>
                      <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {file.kind} · {file.sizeBytes} bytes
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteFile(file.id)}
                    aria-label={`Delete file ${file.name}`}
                    className="rounded p-1 text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-800/90 bg-[#081324] p-5">
            {selectedFile ? (
              <>
                <div className="border-b border-slate-800 pb-3">
                  <h3 className="text-sm font-semibold text-slate-100">{selectedFile.name}</h3>
                  <p className="font-mono text-[11px] text-slate-400">
                    {selectedFile.mimeType} · {selectedFile.kind.toUpperCase()} · Available for
                    SI-AGENT-01 citations
                  </p>
                </div>
                <pre className="mt-4 max-h-[420px] overflow-auto rounded-lg border border-slate-800 bg-[#050d18] p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-200">
                  {selectedFile.content}
                </pre>
              </>
            ) : (
              <p className="text-xs text-slate-400">Select or upload a file to inspect its contents.</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: UNIFIED HYBRID SEARCH (W08) */}
      {activeTab === 'search' && (
        <div className="rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Unified workspace search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search across Second Brain notes, files, threads, voice transcripts & drafts (RRF k=60)..."
              className="w-full rounded-lg border border-slate-700 bg-[#050d18] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {searchQuery.trim() ? (
            <div className="space-y-2.5">
              <p className="font-mono text-xs text-slate-400 tabular-nums">
                {searchHits.length} ranked matches across {allSearchDocs.length} workspace items
              </p>
              {searchHits.map((hit) => (
                <div
                  key={`${hit.doc.kind}-${hit.doc.id}`}
                  className="rounded-lg border border-slate-800 bg-[#050d18] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">
                      {hit.doc.title}
                    </span>
                    <span className="font-mono text-[11px] text-amber-300 tabular-nums">
                      {hit.doc.kind.toUpperCase()} · RRF {hit.score}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{hit.snippet}</p>
                </div>
              ))}
              {searchHits.length === 0 && (
                <p className="py-6 text-center text-xs text-slate-400">
                  No records matched "{searchQuery}". Try searching for "Bilingual Pivot", "BDT", or "PDPA".
                </p>
              )}
            </div>
          ) : (
            <p className="py-6 text-center text-xs text-slate-400">
              Enter keywords in English or বাংলা to query across all {allSearchDocs.length}{' '}
              indexed workspace records.
            </p>
          )}
        </div>
      )}

      {/* TAB 4: PROJECTS & WORKSPACES (W02) */}
      {activeTab === 'projects' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-3">
            {projects.map((proj) => {
              const isActive = proj.id === settings.activeProjectId;
              return (
                <div
                  key={proj.id}
                  className={`rounded-xl border p-4 ${
                    isActive
                      ? 'border-amber-400/60 bg-[#0c1b30]'
                      : 'border-slate-800/90 bg-[#081324]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-100">{proj.name}</h3>
                      <p className="text-xs text-amber-300">{proj.banglaTag}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void setActiveProject(proj.id)}
                      className={`rounded-md px-3 py-1 text-xs font-medium ${
                        isActive
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'border border-slate-700 text-slate-200 hover:border-amber-400/50'
                      }`}
                    >
                      {isActive ? 'Active Workspace' : 'Switch Here'}
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-slate-300">{proj.description}</p>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateProject}
            className="lg:col-span-5 rounded-xl border border-slate-800/90 bg-[#081324] p-5 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <FolderPlus className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-100">Create Project (W02)</h2>
            </div>
            <div>
              <label htmlFor="new-proj-name" className="block text-xs text-slate-300">
                Project Name
              </label>
              <input
                id="new-proj-name"
                type="text"
                value={projName}
                onChange={(e) => setProjName(e.target.value)}
                placeholder="e.g., Chittagong Logistics Copilot"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-proj-bangla" className="block text-xs text-slate-300">
                Bangla Subtitle
              </label>
              <input
                id="new-proj-bangla"
                type="text"
                value={projBangla}
                onChange={(e) => setProjBangla(e.target.value)}
                placeholder="e.g., অপারেশনস ও লজিস্টিকস"
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="new-proj-desc" className="block text-xs text-slate-300">
                Scope Summary
              </label>
              <textarea
                id="new-proj-desc"
                rows={3}
                value={projDesc}
                onChange={(e) => setProjDesc(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-700 bg-[#050d18] p-2.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300"
            >
              Create & Switch Project
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
