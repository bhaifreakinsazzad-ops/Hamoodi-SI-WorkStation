export interface KnowledgeNote {
  id: string;
  projectId: string;
  title: string;
  body: string;
  tags: string[];
  updatedAt: string;
}

export interface GraphNode {
  id: string;
  label: string;
  kind: 'note' | 'ghost';
  degree: number;
  x: number;
  y: number;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface SearchableDocument {
  id: string;
  kind: 'note' | 'file' | 'thread' | 'transcript' | 'draft';
  title: string;
  content: string;
  projectId: string;
  updatedAt: string;
}

export interface SearchHit {
  doc: SearchableDocument;
  score: number;
  snippet: string;
}

const WIKILINK_REGEX = /\[\[([^[\]]+)\]\]/g;

export function extractWikilinks(markdown: string): string[] {
  const links = new Set<string>();
  let match: RegExpExecArray | null = WIKILINK_REGEX.exec(markdown);
  while (match !== null) {
    const cleaned = match[1].trim();
    if (cleaned) links.add(cleaned);
    match = WIKILINK_REGEX.exec(markdown);
  }
  WIKILINK_REGEX.lastIndex = 0;
  return Array.from(links);
}

/**
 * Builds deterministic radial/clustered coordinates for the Synthetic ঘিলু Brain Map.
 */
export function buildBrainGraph(notes: KnowledgeNote[]): {
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const titleToId = new Map<string, string>();
  const nodeMap = new Map<string, { id: string; label: string; kind: 'note' | 'ghost'; degree: number }>();

  for (const note of notes) {
    titleToId.set(note.title.toLowerCase(), note.id);
    nodeMap.set(note.id, {
      id: note.id,
      label: note.title,
      kind: 'note',
      degree: 0,
    });
  }

  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();

  for (const note of notes) {
    const targets = extractWikilinks(note.body);
    for (const targetLabel of targets) {
      const normalized = targetLabel.toLowerCase();
      let targetId = titleToId.get(normalized);
      if (!targetId) {
        targetId = `ghost:${normalized}`;
        if (!nodeMap.has(targetId)) {
          nodeMap.set(targetId, {
            id: targetId,
            label: targetLabel,
            kind: 'ghost',
            degree: 0,
          });
        }
      }
      if (targetId === note.id) continue;
      const edgeKey = `${note.id}->${targetId}`;
      if (!edgeKeys.has(edgeKey)) {
        edgeKeys.add(edgeKey);
        edges.push({ source: note.id, target: targetId });
        const src = nodeMap.get(note.id);
        const tgt = nodeMap.get(targetId);
        if (src) src.degree += 1;
        if (tgt) tgt.degree += 1;
      }
    }
  }

  const allNodes = Array.from(nodeMap.values());
  const total = Math.max(1, allNodes.length);
  const centerX = 320;
  const centerY = 180;

  const positioned: GraphNode[] = allNodes.map((node, index) => {
    const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
    const radiusX = node.kind === 'note' ? 190 : 250;
    const radiusY = node.kind === 'note' ? 115 : 145;
    return {
      ...node,
      x: Math.round(centerX + Math.cos(angle) * radiusX),
      y: Math.round(centerY + Math.sin(angle) * radiusY),
    };
  });

  return { nodes: positioned, edges };
}

/**
 * Hybrid Reciprocal Rank Fusion (RRF, k=60) combining exact phrase ranking
 * and token overlap ranking across Second Brain notes, files, threads & transcripts.
 */
export function hybridSearchDocuments(
  documents: SearchableDocument[],
  query: string,
): SearchHit[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const tokens = cleanQuery.split(/\s+/).filter((t) => t.length > 1);
  const k = 60;

  const lexicalRank = documents
    .map((doc) => {
      const titleLower = doc.title.toLowerCase();
      const contentLower = doc.content.toLowerCase();
      let score = 0;
      if (titleLower.includes(cleanQuery)) score += 10;
      if (contentLower.includes(cleanQuery)) score += 5;
      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const tokenRank = documents
    .map((doc) => {
      const haystack = `${doc.title} ${doc.content}`.toLowerCase();
      let matches = 0;
      for (const token of tokens) {
        if (haystack.includes(token)) matches += 1;
      }
      return { doc, score: matches };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  const fused = new Map<string, { doc: SearchableDocument; score: number }>();

  lexicalRank.forEach((item, rankIdx) => {
    const current = fused.get(item.doc.id) ?? { doc: item.doc, score: 0 };
    current.score += 1 / (k + rankIdx + 1);
    fused.set(item.doc.id, current);
  });

  tokenRank.forEach((item, rankIdx) => {
    const current = fused.get(item.doc.id) ?? { doc: item.doc, score: 0 };
    current.score += 1 / (k + rankIdx + 1);
    fused.set(item.doc.id, current);
  });

  return Array.from(fused.values())
    .sort((a, b) => b.score - a.score)
    .map(({ doc, score }) => {
      const idx = doc.content.toLowerCase().indexOf(cleanQuery);
      const start = idx >= 0 ? Math.max(0, idx - 32) : 0;
      const snippet = doc.content.slice(start, start + 140).trim();
      return {
        doc,
        score: Number(score.toFixed(4)),
        snippet: snippet.length < doc.content.length ? `${snippet}…` : snippet,
      };
    });
}
