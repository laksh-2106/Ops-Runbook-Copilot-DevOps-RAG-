import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { DocType, OpsDocument } from '../lib/types';
import { DOC_TYPE_META, SEVERITY_META } from './CitationCards';

const FILTERS: Array<{ value: DocType | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'runbook', label: 'Runbooks' },
  { value: 'postmortem', label: 'Postmortems' },
  { value: 'alert_doc', label: 'Alert docs' },
  { value: 'platform_doc', label: 'Platform docs' },
];

interface DocLibraryProps {
  docs: OpsDocument[];
  activeId: string | null;
  onOpenDoc: (id: string) => void;
}

export default function DocLibrary({ docs, activeId, onOpenDoc }: DocLibraryProps) {
  const [filter, setFilter] = useState<DocType | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs
      .filter((d) => (filter === 'all' ? true : d.doc_type === filter))
      .filter((d) =>
        q === ''
          ? true
          : d.title.toLowerCase().includes(q) ||
            d.tags.some((t) => t.toLowerCase().includes(q))
      );
  }, [docs, filter, query]);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 px-5 py-4">
        <h2 className="text-sm font-semibold text-white">Knowledge base</h2>
        <p className="text-xs text-slate-500">{docs.length} documents</p>
        <div className="relative mt-3">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles and tags..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-8 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                filter === f.value
                  ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {filtered.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-slate-500">No documents match.</p>
        ) : (
          <ul className="space-y-1">
            {filtered.map((doc) => {
              const meta = DOC_TYPE_META[doc.doc_type];
              const Icon = meta.icon;
              const active = doc.id === activeId;
              const sev = doc.severity_hint ? SEVERITY_META[doc.severity_hint] : null;
              return (
                <li key={doc.id}>
                  <button
                    onClick={() => onOpenDoc(doc.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'bg-sky-500/10 border border-sky-500/40'
                        : 'border border-transparent hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${meta.classes}`}
                      >
                        <Icon size={13} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[13px] font-medium ${
                            active ? 'text-white' : 'text-slate-200'
                          }`}
                        >
                          {doc.title}
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-[11px] text-slate-500">{doc.source}</span>
                          {sev && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <span className={`h-1.5 w-1.5 rounded-full ${sev.dot}`} />
                              {sev.label}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
