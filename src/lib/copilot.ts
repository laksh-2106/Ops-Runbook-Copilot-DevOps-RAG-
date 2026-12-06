import type { ChatMessage, Citation, OpsDocument, ScoredDocument } from './types';
import { extractSection, makeSnippet, scoreDocuments } from './retrieval';

const MATCH_THRESHOLD = 8;
const MAX_DOCS = 3;

interface PlanStep {
  detail: string;
}

function orderedSteps(doc: OpsDocument): PlanStep[] {
  const sectionNames = ['first 5 minutes', 'triage', 'immediate checks', 'first checks', 'diagnosis'];
  let body: string | null = null;
  for (const name of sectionNames) {
    const section = extractSection(doc.content, [name]);
    if (section) {
      body = section;
      break;
    }
  }
  if (!body) {
    body = doc.content
      .split('\n')
      .filter((l) => l.trim() && !l.startsWith('#'))
      .slice(0, 6)
      .join('\n');
  }

  return body
    .split('\n')
    .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
    .filter((line) => line.length > 0)
    .map((detail) => ({ detail }));
}

function buildCitation(doc: OpsDocument): Citation {
  return {
    document_id: doc.id,
    title: doc.title,
    doc_type: doc.doc_type,
    source: doc.source,
    snippet: makeSnippet(doc.content),
  };
}

export interface CopilotAnswer {
  content: string;
  citations: Citation[];
}

function classifyQuery(query: string): 'alert' | 'general' | 'library' {
  const q = query.toLowerCase();
  if (/(runbook|postmortem|docs|library|list|all)\b/.test(q) && !/\b(cpu|disk|memory|latency|kafka|target|scrape|lag|oom|swap)\b/.test(q)) {
    return 'library';
  }
  return 'alert';
}

export function composeAnswer(query: string, docs: OpsDocument[]): CopilotAnswer {
  const scored = scoreDocuments(query, docs);
  const matches = scored.filter((s) => s.score >= MATCH_THRESHOLD).slice(0, MAX_DOCS);

  if (matches.length === 0) {
    const preview = scored
      .slice(0, 3)
      .filter((s) => s.score > 0)
      .map((s) => `- ${s.doc.title} (${s.doc.doc_type.replace('_', ' ')})`);
    const suggestions =
      preview.length > 0
        ? `Nothing matched your question directly. Closest documents in the library:\n\n${preview.join('\n')}\n\nTry naming the symptom more specifically (e.g. "high CPU on web tier", "consumer lag", "p99 latency").`
        : "I couldn't find anything in the knowledge base for that. Try keywords like: CPU, memory/OOM, disk, latency, Kafka lag, Prometheus targets, AWS auto scaling.";
    return { content: suggestions, citations: [] };
  }

  const top = matches[0];
  const mode = classifyQuery(query);

  if (mode === 'library') {
    const lines = matches
      .map((m) => `- **${m.doc.title}** — ${m.doc.source}, ${m.doc.doc_type.replace('_', ' ')}`);
    return {
      content: `Here are the most relevant documents in the library:\n\n${lines.join('\n')}\n\nAsk about a specific alert or symptom and I'll pull the right runbook.`,
      citations: matches.map((m) => buildCitation(m.doc)),
    };
  }

  const steps = orderedSteps(top.doc);
  const stepLines = steps.map((s, i) => `${i + 1}. ${s.detail}`);

  const related = matches
    .slice(1)
    .map((m) => `- **${m.doc.title}** (${m.doc.doc_type.replace('_', ' ')}) — related reading from the library.`);

  const parts: string[] = [];
  parts.push(`Based on **${top.doc.title}** (${top.doc.source}):`);
  if (stepLines.length > 0) {
    parts.push(`\n**Suggested next steps**\n${stepLines.join('\n')}`);
  }
  if (related.length > 0) {
    parts.push(`\n**Also relevant**\n${related.join('\n')}`);
  }
  parts.push(
    `\n_Open any card under this message to read the full source document. Always validate commands against your environment before running them._`
  );

  return {
    content: parts.join('\n'),
    citations: matches.map((m) => buildCitation(m.doc)),
  };
}

export function buildCitationsFromScored(scored: ScoredDocument[]): Citation[] {
  return scored.map((s) => buildCitation(s.doc));
}

export function userMessage(text: string): Omit<ChatMessage, 'id' | 'created_at'> {
  return { role: 'user', content: text, citations: [] };
}
