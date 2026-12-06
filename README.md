# Ops Runbook Copilot (DevOps RAG)

A calm incident-assistant for DevOps/SRE on-call engineers. Paste an alert — like
"Zabbix: VHOST cpu util is too high on prod web-04" — and the copilot retrieves the
matching runbook and suggests concrete next steps: triage commands, remediation
actions, and escalation paths.

Built as a chat app over a knowledge base of runbooks, incident postmortems,
Zabbix/Prometheus alert docs, and Linux/AWS platform references.

## Features

- **Alert-aware chat** — describe an alert or symptom in plain text; the copilot
  scores every document against your keywords (tags, titles, body text, doc type)
  and answers with step-by-step actions.
- **Citations** — every answer includes source cards; clicking one opens the full
  source document in a side panel.
- **Knowledge library** — searchable, filterable sidebar over all documents
  (runbooks, postmortems, alert docs, platform docs) with severity indicators.
- **Postmortem-aware answers** — past incidents are part of the corpus, so latency
  alerts can surface the lessons from a previous Sev-1.
- **Persisted history** — the conversation is stored in Supabase and survives page
  reloads; a Clear button wipes it.

## Tech stack

- [Vite](https://vitejs.dev/) + [React](https://react.dev/) + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) for the dark ops-console UI
- [lucide-react](https://lucide-react/) for icons
- [Supabase](https://supabase.com/) for the `documents` knowledge base and
  `chat_messages` history (with Row Level Security enabled)
- Lightweight in-app keyword retrieval (no external RAG service)

## Project structure

```
src/
  App.tsx                  # App shell: header, library sidebar, chat, doc viewer
  components/
    ChatPanel.tsx          # Chat surface, welcome screen with example prompts
    CitationCards.tsx      # Clickable source cards under assistant answers
    DocLibrary.tsx         # Searchable/filterable document library sidebar
    DocViewer.tsx          # Slide-in panel showing the full source document
    Markdown.tsx           # Minimal markdown renderer for answers and docs
  lib/
    retrieval.ts           # Keyword tokenizer + document scoring
    copilot.ts             # Turns retrieved docs into structured answers
    supabase.ts            # Supabase client singleton
    types.ts               # Shared types
supabase/migrations/       # Database schema (documents, chat_messages)
```

## Seeded knowledge base

The database is seeded with 11 realistic documents:

- **Runbooks (4)** — high CPU on prod web servers, memory pressure & OOM,
  Prometheus targets down, Kafka consumer lag
- **Postmortems (2)** — API latency Sev-1 (connection-pool exhaustion), disk-full
  on a database primary
- **Alert docs (3)** — Zabbix VHOST CPU trigger, Prometheus `ApiLatencyHigh`,
  Zabbix disk usage critical
- **Platform docs (2)** — Linux (systemd, journald, /proc), AWS (EC2, Auto
  Scaling, CloudWatch)

## Run it locally in VS Code

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- [VS Code](https://code.visualstudio.com/)
- A Supabase project (free tier is fine) — you need the **Project URL** and
  **anon public key**

### Steps

1. **Clone and open the project**

   ```bash
   git clone <your-repo-url>
   cd <project-folder>
   code .
   ```

2. **Install the recommended VS Code extensions** (optional but helpful)

   - ESLint (`dbaeumer.vscode-eslint`)
   - Prettier (`esbenp.prettier-vscode`)
   - Tailwind CSS IntelliSense (`bradlc.vscode-tailwindcss`)

3. **Install dependencies**

   Open the VS Code terminal (`Terminal → New Terminal`, or `` Ctrl+` ``) and run:

   ```bash
   npm install
   ```

4. **Configure environment variables**

   Create a file named `.env` in the project root with your Supabase values
   (Dashboard → Project Settings → API):

   ```env
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-public-key>
   ```

5. **Create the database schema**

   In the Supabase Dashboard open the SQL Editor and run the contents of
   `supabase/migrations/20261205201848_create_documents_and_chat_messages.sql`.
   This creates the `documents` and `chat_messages` tables with RLS enabled,
   then seed the knowledge base with `INSERT`s following the document shape
   shown in that migration (title, doc_type, source, tags, severity_hint, content).

6. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open the URL shown in the terminal (usually http://localhost:5173).

### Available scripts

| Command           | What it does                      |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the Vite dev server         |
| `npm run build`   | Production build into `dist/`     |
| `npm run preview` | Preview the production build      |
| `npm run typecheck` | TypeScript checks               |
| `npm run lint`    | ESLint                            |

## How retrieval works

When you send a message the app:

1. Tokenizes your question (dropping stopwords, keeping short tokens like `cpu`,
   `p99`, `ec2`).
2. Scores every document — exact tag matches weigh most, then title matches,
   then body-text hits, with a per-type boost (runbooks rank above platform docs).
3. Extracts the "first steps" section from the best-scoring document and renders
   it as numbered next steps.
4. Attaches citation cards for the top matches; clicking one opens the full doc.

## Limitations & possible next steps

- Retrieval is keyword-based; embedding/semantic search would scale better as the
  corpus grows.
- No auth/roles yet — designed as a single-user internal tool.
- Alert ingestion is manual (paste into chat); Zabbix/Prometheus webhooks would
  automate it.
- The copilot suggests commands only — it never executes them.

## License

MIT
