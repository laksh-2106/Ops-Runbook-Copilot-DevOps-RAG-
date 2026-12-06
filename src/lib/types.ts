export type DocType = 'runbook' | 'postmortem' | 'alert_doc' | 'platform_doc';

export type SeverityHint = 'critical' | 'warning' | 'info';

export interface OpsDocument {
  id: string;
  title: string;
  doc_type: DocType;
  source: string;
  tags: string[];
  severity_hint: SeverityHint | null;
  content: string;
}

export interface Citation {
  document_id: string;
  title: string;
  doc_type: DocType;
  source: string;
  snippet: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations: Citation[];
  created_at: string;
}

export interface ScoredDocument {
  doc: OpsDocument;
  score: number;
}
