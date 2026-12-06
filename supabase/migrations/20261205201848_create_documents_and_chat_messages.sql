/*
# Ops Runbook Copilot — documents + chat history

1. New Tables
- `documents`: the knowledge base. One row per runbook, incident postmortem,
  monitoring alert doc, or platform (Linux/AWS) doc.
  - `id` (uuid, primary key)
  - `title` (text, not null) — document title, e.g. "Runbook: High CPU on Prod Web Servers"
  - `doc_type` (text, not null) — one of 'runbook' | 'postmortem' | 'alert_doc' | 'platform_doc'
  - `source` (text, not null) — provenance label, e.g. "Zabbix", "Prometheus", "AWS Docs", "Internal Wiki"
  - `tags` (text[], not null, default '{}') — keywords for retrieval: service names,
    alert names, error codes, platforms, AWS services, Linux commands.
  - `severity_hint` (text, nullable) — 'critical' | 'warning' | 'info', used to color
    matched docs in the UI.
  - `content` (text, not null) — full markdown body of the doc.
  - `created_at`, `updated_at` (timestamptz, defaults now()).
- `chat_messages`: persisted copilot conversation.
  - `id` (uuid, primary key)
  - `role` (text, not null) — 'user' | 'assistant'
  - `content` (text, not null) — message text (markdown for assistant messages)
  - `citations` (jsonb, not null, default '[]') — array of
    { document_id, title, doc_type, source, snippet } referenced by an assistant message.
  - `created_at` (timestamptz, default now())

2. Indexes
- `documents_tags_idx` GIN index on `tags` for fast tag-overlap retrieval queries.
- `documents_doc_type_idx` btree on `doc_type`.
- `chat_messages_created_idx` btree on `created_at`.

3. Security
- Enable RLS on both tables.
- This is a single-tenant team tool with no sign-in, so policies target
  `anon, authenticated` and the data is intentionally shared within the team.
- Grants: SELECT/INSERT/DELETE on `chat_messages`; SELECT on `documents`
  (documents are seeded, not edited from the UI).
*/

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  doc_type text NOT NULL CHECK (doc_type IN ('runbook', 'postmortem', 'alert_doc', 'platform_doc')),
  source text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  severity_hint text CHECK (severity_hint IN ('critical', 'warning', 'info')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  citations jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS documents_tags_idx ON documents USING gin (tags);
CREATE INDEX IF NOT EXISTS documents_doc_type_idx ON documents (doc_type);
CREATE INDEX IF NOT EXISTS chat_messages_created_idx ON chat_messages (created_at);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON documents TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON chat_messages TO anon, authenticated;

DROP POLICY IF EXISTS "documents are readable" ON documents;
CREATE POLICY "documents are readable" ON documents
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "chat messages readable" ON chat_messages;
CREATE POLICY "chat messages readable" ON chat_messages
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "chat messages insertable" ON chat_messages;
CREATE POLICY "chat messages insertable" ON chat_messages
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "chat messages deletable" ON chat_messages;
CREATE POLICY "chat messages deletable" ON chat_messages
FOR DELETE TO anon, authenticated USING (true);