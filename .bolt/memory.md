# Project memory

## Product intent & audience

- **Ops Runbook Copilot (DevOps RAG)**: chat app over runbooks, incident postmortems, Zabbix/Prometheus alert docs, and Linux/AWS docs. Given an alert, retrieves the matching runbook and suggests concrete next steps (triage commands, remediation, escalation).
- Audience: DevOps/SRE on-call engineers responding to alerts.

## Brand personality & voice

- Ops-console tone: terse, actionable, technical; answers structured as step-by-step actions.
- Positions itself as a calm incident-assistant, not a generic chatbot.

## Visual design & UX direction

- Dark "ops console" aesthetic.
- Layout: left sidebar = searchable/filterable document library; main panel = chat; side panel opens full document on citation click.
- Answers render as markdown with source/citation cards beneath; clicking a card opens the doc viewer.
- Welcome screen offers example prompts (e.g. "Disk usage critical on db-primary-2").

## Decisions, constraints & rationale

- Stack: Vite + React, JSX, Tailwind, lucide-react icons, `@/` path alias (per `.bolt/prompt`).
- Supabase used for data: `documents` table (runbooks, postmortems, alert docs, platform refs) and `chat_messages` for persisted history (survives reloads; Clear button available).
- Retrieval: keyword scoring across tags, titles, body text, and document type; extracts "first steps" section from best match; citations link to source docs. No external RAG service — lightweight in-app scoring.
- Knowledge base seeded with 11 realistic docs: 4 runbooks (CPU high, memory/OOM, Prometheus targets down, Kafka consumer lag), 2 postmortems (API latency Sev-1, disk-full on db host), 3 alert docs (Zabbix/Prometheus triggers, suppression guidance), 2 platform refs (Linux, AWS/EC2 triage).
- Postmortems deliberately included so past incidents inform new alert responses.

## Open questions & assumptions

- Retrieval is keyword-based; embedding/semantic search may be needed as corpus grows.
- No auth/roles yet; assumed single-user internal tool.
- Alert ingestion is manual (paste into chat); possible future integration with Zabbix/Prometheus webhooks.
- Whether copilot should execute commands or only suggest them — currently suggest-only.