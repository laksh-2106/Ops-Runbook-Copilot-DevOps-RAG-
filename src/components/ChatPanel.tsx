import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2, User, Loader2, Terminal } from 'lucide-react';
import type { ChatMessage, OpsDocument } from '../lib/types';
import { composeAnswer } from '../lib/copilot';
import { supabase } from '../lib/supabase';
import Markdown from './Markdown';
import CitationCards from './CitationCards';

const SUGGESTIONS = [
  'Zabbix: VHOST cpu util is too high on prod web-04',
  'Prometheus ApiLatencyHigh fired, p99 over 2s',
  'Disk usage critical on db-primary-2',
  'Kafka consumer lag growing on events pipeline',
];

interface ChatPanelProps {
  docs: OpsDocument[];
  onOpenDoc: (id: string) => void;
}

export default function ChatPanel({ docs, onOpenDoc }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true });
      if (!cancelled && !error && data) setMessages(data as ChatMessage[]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking]);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    setInput('');
    setThinking(true);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: trimmed,
      citations: [],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    await new Promise((r) => setTimeout(r, 450));
    const answer = composeAnswer(trimmed, docs);

    const assistantMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: answer.content,
      citations: answer.citations,
      created_at: new Date().toISOString(),
    };

    const { error: userErr } = await supabase
      .from('chat_messages')
      .insert({ role: userMsg.role, content: userMsg.content, citations: [] });
    const { error: botErr } = await supabase
      .from('chat_messages')
      .insert({
        role: assistantMsg.role,
        content: assistantMsg.content,
        citations: assistantMsg.citations,
      });

    if (userErr || botErr) {
      assistantMsg.content =
        'I hit an error saving this exchange to history, but here is the answer:\n\n' +
        assistantMsg.content;
    }

    setMessages((prev) => [...prev, assistantMsg]);
    setThinking(false);
  };

  const clearChat = async () => {
    setMessages([]);
    await supabase.from('chat_messages').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  };

  const empty = messages.length === 0 && !thinking;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300">
            <Bot size={18} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">Runbook Copilot</h2>
            <p className="text-xs text-slate-500">
              Ask about an alert or symptom — I&apos;ll retrieve the right doc
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearChat}
            title="Clear conversation"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-400 hover:border-rose-500/50 hover:text-rose-300 transition-colors"
          >
            <Trash2 size={13} />
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        {empty ? (
          <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-800/80 border border-slate-700 text-sky-400 mb-4">
              <Terminal size={24} />
            </span>
            <h3 className="text-lg font-semibold text-white">Paste an alert, get the plan</h3>
            <p className="mt-1 text-sm text-slate-400">
              The copilot searches {docs.length} runbooks, postmortems, alert docs, and platform
              references, then suggests concrete next steps with sources.
            </p>
            <div className="mt-6 grid w-full gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-left text-[13px] text-slate-300 hover:border-sky-500/50 hover:text-white transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5">
            {messages.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="flex justify-end">
                  <div className="flex max-w-[80%] items-start gap-2.5">
                    <div className="rounded-2xl rounded-tr-sm bg-sky-600 px-4 py-2.5 text-[15px] leading-relaxed text-white">
                      {m.content}
                    </div>
                    <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-700 text-slate-300">
                      <User size={14} />
                    </span>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2.5">
                  <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300">
                    <Bot size={14} />
                  </span>
                  <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/70 px-4 py-3">
                    <Markdown content={m.content} />
                    <CitationCards citations={m.citations} onOpen={onOpenDoc} />
                  </div>
                </div>
              )
            )}
            {thinking && (
              <div className="flex items-start gap-2.5">
                <span className="mt-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-300">
                  <Bot size={14} />
                </span>
                <div className="rounded-2xl rounded-tl-sm border border-slate-800 bg-slate-900/70 px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-sm text-slate-400">
                    <Loader2 size={14} className="animate-spin" />
                    Searching the knowledge base...
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 px-6 py-4">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={1}
            placeholder="Describe the alert or symptom, e.g. 'CPU pegged on web tier, kswapd busy'"
            className="max-h-32 min-h-[46px] flex-1 resize-y rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-[15px] text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || thinking}
            className="inline-flex h-[46px] items-center gap-2 rounded-xl bg-sky-600 px-4 font-medium text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
          >
            <Send size={16} />
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
