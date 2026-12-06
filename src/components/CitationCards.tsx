import { BookOpen, FileWarning, History, ShieldAlert, FileText, ExternalLink } from 'lucide-react';
import type { Citation, DocType, SeverityHint } from '../lib/types';

export const DOC_TYPE_META: Record<
  DocType,
  { label: string; icon: typeof BookOpen; classes: string }
> = {
  runbook: { label: 'Runbook', icon: BookOpen, classes: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  postmortem: {
    label: 'Postmortem',
    icon: History,
    classes: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  alert_doc: {
    label: 'Alert doc',
    icon: FileWarning,
    classes: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  platform_doc: {
    label: 'Platform doc',
    icon: FileText,
    classes: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
};

export const SEVERITY_META: Record<SeverityHint, { dot: string; label: string }> = {
  critical: { dot: 'bg-rose-500', label: 'Critical' },
  warning: { dot: 'bg-amber-400', label: 'Warning' },
  info: { dot: 'bg-sky-400', label: 'Info' },
};

interface CitationCardsProps {
  citations: Citation[];
  onOpen: (id: string) => void;
}

export default function CitationCards({ citations, onOpen }: CitationCardsProps) {
  if (citations.length === 0) return null;

  return (
    <div className="mt-3 space-y-2">
      {citations.map((c) => {
        const meta = DOC_TYPE_META[c.doc_type];
        const Icon = meta?.icon ?? FileText;
        return (
          <button
            key={c.document_id}
            onClick={() => onOpen(c.document_id)}
            className="group w-full text-left rounded-xl border border-slate-700/80 bg-slate-900/70 hover:border-sky-500/50 hover:bg-slate-900 transition-colors px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${meta?.classes ?? ''}`}
              >
                <Icon size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-slate-100 group-hover:text-white">
                    {c.title}
                  </span>
                  <span className="rounded-full bg-slate-800 border border-slate-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                    {meta?.label ?? c.doc_type}
                  </span>
                  <span className="text-[11px] text-slate-500">{c.source}</span>
                </div>
                <p className="mt-1 text-[13px] leading-snug text-slate-400 line-clamp-2">
                  {c.snippet}
                </p>
              </div>
              <ExternalLink
                size={14}
                className="mt-1 shrink-0 text-slate-600 group-hover:text-sky-400 transition-colors"
              />
            </div>
          </button>
        );
      })}
    </div>
  );
}
