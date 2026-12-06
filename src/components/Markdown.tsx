import { type ReactNode } from 'react';

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const token = match[0];
    if (token.startsWith('**')) {
      parts.push(
        <strong key={`${keyPrefix}-b${i}`} className="text-white font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`')) {
      parts.push(
        <code
          key={`${keyPrefix}-c${i}`}
          className="rounded bg-slate-800/80 border border-slate-700 px-1.5 py-0.5 text-[0.85em] text-emerald-300 font-mono"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      parts.push(
        <em key={`${keyPrefix}-i${i}`} className="text-slate-400 italic">
          {token.slice(1, -1)}
        </em>
      );
    }
    i += 1;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

interface MarkdownProps {
  content: string;
}

export default function Markdown({ content }: MarkdownProps) {
  const lines = content.split('\n');
  const blocks: ReactNode[] = [];
  let listItems: string[] = [];
  let ordered = false;

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    const items = listItems.map((item, idx) => (
      <li key={`${key}-li${idx}`} className="leading-relaxed">
        {renderInline(item, `${key}-li${idx}`)}
      </li>
    ));
    blocks.push(
      ordered ? (
        <ol key={key} className="list-decimal list-outside ml-5 space-y-1.5 marker:text-slate-500">
          {items}
        </ol>
      ) : (
        <ul key={key} className="list-disc list-outside ml-5 space-y-1.5 marker:text-slate-500">
          {items}
        </ul>
      )
    );
    listItems = [];
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const headingMatch = /^(#{1,6})\s+(.*)$/.exec(line);

    if (headingMatch) {
      flushList(`ul-${i}`);
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h3 key={`h-${i}`} className="text-lg font-bold text-white mt-1 mb-2">
            {text}
          </h3>
        );
      } else if (level === 2) {
        blocks.push(
          <h4
            key={`h-${i}`}
            className="text-sm font-semibold uppercase tracking-wider text-sky-400 mt-4 mb-2"
          >
            {text}
          </h4>
        );
      } else {
        blocks.push(
          <p key={`h-${i}`} className="font-semibold text-slate-200 mt-3 mb-1">
            {text}
          </p>
        );
      }
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      if (ordered) flushList(`ol-${i}`);
      ordered = false;
      listItems.push(line.replace(/^\s*[-*]\s+/, ''));
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      if (!ordered && listItems.length > 0) flushList(`ul-${i}`);
      ordered = true;
      listItems.push(line.replace(/^\s*\d+[.)]\s+/, ''));
      continue;
    }
    if (/^\s*$/.test(line)) {
      flushList(`end-${i}`);
      continue;
    }

    flushList(`p-${i}`);
    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInline(line, `p-${i}`)}
      </p>
    );
  }
  flushList('end');

  return <div className="space-y-2 text-[15px] text-slate-300">{blocks}</div>;
}
