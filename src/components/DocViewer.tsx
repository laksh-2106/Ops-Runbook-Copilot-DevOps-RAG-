import { X } from 'lucide-react';
import type { OpsDocument } from '../lib/types';
import { DOC_TYPE_META, SEVERITY_META } from './CitationCards';
import Markdown from './Markdown';

interface DocViewerProps {
  doc: OpsDocument;
  onClose: () => void;
}

export default function DocViewer({ doc, onClose }: DocViewerProps) {
  const meta = DOC_TYPE_META[doc.doc_type];
  const Icon = meta.icon;
  const sev = doc.severity_hint ? SEVERITY_META[doc.severity_hint] : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        aria-label="Close document"
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />
      <aside className="relative flex h-full w-full max-w-2xl flex-col border-l border-slate-800 bg-slate-950 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.classes}`}
              >
                <Icon size={12} />
                {meta.label}
              </span>
              {sev && (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${sev.dot}`} />
                  {sev.label}
                </span>
              )}
              <span className="text-[11px] text-slate-500">Source: {doc.source}</span>
            </div>
            <h2 className="mt-2 text-lg font-bold text-white leading-snug">{doc.title}</h2>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {doc.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded bg-slate-800/80 border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <button
            onClick={onClose}
            className="shrink-0 rounded-lg border border-slate-700 p-2 text-slate-400 hover:border-slate-500 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Markdown content={doc.content} />
        </div>
      </aside>
    </div>
  );
}
