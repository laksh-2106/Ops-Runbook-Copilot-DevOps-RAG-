import type { OpsDocument, ScoredDocument } from './types';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'was', 'were', 'has', 'had', 'have', 'been',
  'with', 'from', 'this', 'that', 'what', 'why', 'how', 'when', 'while',
  'there', 'here', 'some', 'any', 'not', 'but', 'its', 'his', 'her',
  'you', 'your', 'our', 'their', 'please', 'help', 'about', 'into', 'over',
  'under', 'again', 'then', 'than', 'out', 'get', 'got', 'did', 'does',
  'alert', 'alerts', 'fired', 'firing', 'triggered', 'trigger', 'issue',
  'problem', 'seeing', 'getting', 'running', 'looks', 'look', 'check',
]);

const SHORT_TOKENS = new Set([
  'cpu', 'db', 'ec2', 'aws', 'asg', 'wal', 'oom', 'ssh', 'dns', 'api',
  'p99', 'p95', 'rds', 'sns', 'db2', 'nfs', 'tcp', 'udp', 'http', 'ssl',
]);

export function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9_.\-+]+/)
    .filter((t) => t.length >= 3 || SHORT_TOKENS.has(t))
    .filter((t) => !STOPWORDS.has(t));
}

function countOccurrences(haystack: string, needle: string): number {
  let count = 0;
  let pos = haystack.indexOf(needle);
  while (pos !== -1) {
    count += 1;
    pos = haystack.indexOf(needle, pos + needle.length);
  }
  return count;
}

const TYPE_BOOST: Record<string, number> = {
  runbook: 2,
  alert_doc: 1.5,
  postmortem: 1,
  platform_doc: 0.5,
};

export function scoreDocuments(query: string, docs: OpsDocument[]): ScoredDocument[] {
  const tokens = tokenize(query);
  const scored = docs.map((doc) => {
    let score = 0;
    if (tokens.length > 0) {
      const tagsLower = doc.tags.map((t) => t.toLowerCase());
      const titleLower = doc.title.toLowerCase();
      const contentLower = doc.content.toLowerCase();

      for (const token of tokens) {
        if (tagsLower.includes(token)) {
          score += 6;
        } else if (tagsLower.some((tag) => tag.includes(token) || token.includes(tag))) {
          score += 3;
        }

        if (titleLower.includes(token)) score += 4;

        const bodyHits = countOccurrences(contentLower, token);
        if (bodyHits > 0) score += Math.min(3, bodyHits);
      }

      score += TYPE_BOOST[doc.doc_type] ?? 0;
    }
    return { doc, score: Math.round(score * 10) / 10 };
  });

  return scored.sort((a, b) => b.score - a.score);
}

export function extractSection(content: string, headings: string[]): string | null {
  const headingPattern = /^(#{1,6})\s+(.*)$/;
  const lines = content.split('\n');
  const collected: string[] = [];
  let inSection = false;

  for (const line of lines) {
    const match = headingPattern.exec(line);
    if (match) {
      if (inSection) break;
      const text = match[2].toLowerCase();
      if (match[1].length <= 3 && headings.some((h) => text.includes(h.toLowerCase()))) {
        inSection = true;
      }
      continue;
    }
    if (inSection && line.trim()) collected.push(line.trim());
  }

  return collected.length > 0 ? collected.join('\n') : null;
}

export function makeSnippet(content: string, maxLength = 220): string {
  const flat = content
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .join(' ')
    .replace(/[`*_>]/g, '');
  return flat.length > maxLength ? `${flat.slice(0, maxLength).trimEnd()}...` : flat;
}
