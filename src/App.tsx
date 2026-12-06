import { useEffect, useState } from 'react';
import { Radar } from 'lucide-react';
import type { OpsDocument } from './lib/types';
import { supabase } from './lib/supabase';
import ChatPanel from './components/ChatPanel';
import DocLibrary from './components/DocLibrary';
import DocViewer from './components/DocViewer';

export default function App() {
  const [docs, setDocs] = useState<OpsDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openDocId, setOpenDocId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error: err } = await supabase
        .from('documents')
        .select('*')
        .order('title', { ascending: true });
      if (cancelled) return;
      if (err) {
        setError('Could not load the knowledge base. Check your connection and refresh.');
      } else {
        setDocs((data ?? []) as OpsDocument[]);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const openDoc = docs.find((d) => d.id === openDocId) ?? null;

  return (
    <div className="flex h-screen flex-col bg-slate-950 text-slate-200">
      <header className="flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-lg shadow-sky-950/50">
            <Radar size={18} />
          </span>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">Ops Runbook Copilot</h1>
            <p className="text-[11px] text-slate-500">
              Retrieval over runbooks, postmortems, alerts, and platform docs
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          {loading ? 'Loading knowledge base...' : `${docs.length} documents indexed`}
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[340px_1fr]">
        <aside className="hidden min-h-0 border-r border-slate-800 bg-slate-900/40 lg:block">
          {loading ? (
            <div className="px-5 py-4 text-sm text-slate-500">Loading...</div>
          ) : (
            <DocLibrary docs={docs} activeId={openDocId} onOpenDoc={setOpenDocId} />
          )}
        </aside>
        <section className="min-h-0">
          {error ? (
            <div className="flex h-full items-center justify-center px-6">
              <p className="max-w-md text-center text-sm text-rose-300">{error}</p>
            </div>
          ) : (
            <ChatPanel docs={docs} onOpenDoc={setOpenDocId} />
          )}
        </section>
      </main>

      {openDoc && <DocViewer doc={openDoc} onClose={() => setOpenDocId(null)} />}
    </div>
  );
}
