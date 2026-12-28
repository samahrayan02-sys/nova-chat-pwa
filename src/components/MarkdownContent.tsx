import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownContentProps {
  content: string;
  isStreaming?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
}

function isSafeUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function CodeBlock({
  language,
  code,
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
}: {
  language: string;
  code: string;
  copyLabel?: string;
  copiedLabel?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-white/10 bg-[#0E1116]">
      <div className="flex items-center justify-between border-b border-white/8 bg-[#151921] px-4 py-2 text-xs text-[#9AA0A6]">
        <span className="font-mono">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[#C4C9D0] transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? copiedLabel : copyLabel}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13.5px] leading-relaxed text-[#E6EDF3]" dir="ltr">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches: `code`, **bold**, *italic*, ~~strike~~, [label](url)
  const tokenRegex =
    /(`[^`\n]+`|\*\*[^\s*](?:[^*\n]*?[^\s*])?\*\*|\*[^\s*](?:[^*\n]*?[^\s*])?\*|~~[^\s~](?:[^~\n]*?[^\s~])?~~|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    keyIdx += 1;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={keyIdx}
          className="rounded-md bg-white/8 px-1.5 py-0.5 font-mono text-[0.87em] text-[#D8E2F3]"
          dir="ltr"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={keyIdx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={keyIdx} className="italic text-[#D8DCE2]">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      nodes.push(
        <del key={keyIdx} className="text-[#8B949E] line-through">
          {token.slice(2, -2)}
        </del>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2].trim())) {
        nodes.push(
          <a
            key={keyIdx}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#8AB4F8] underline decoration-[#8AB4F8]/40 underline-offset-4 transition-colors hover:text-[#B4D0FA]"
          >
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownContent({
  content,
  isStreaming = false,
  copyLabel = 'Copy',
  copiedLabel = 'Copied',
}: MarkdownContentProps) {
  const blocks: React.ReactNode[] = [];
  const parts = content.split(/```/);

  parts.forEach((part, partIdx) => {
    const isCodeBlock = partIdx % 2 === 1;
    if (isCodeBlock) {
      const firstNewline = part.indexOf('\n');
      const language = firstNewline === -1 ? '' : part.slice(0, firstNewline).trim();
      const code = firstNewline === -1 ? part : part.slice(firstNewline + 1).replace(/\n$/, '');
      blocks.push(
        <CodeBlock
          key={`code-${partIdx}`}
          language={language}
          code={code}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
        />,
      );
      return;
    }

    const lines = part.split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Headings
      const hMatch = /^(#{1,4})\s+(.*)$/.exec(trimmed);
      if (hMatch) {
        const level = hMatch[1].length;
        const headingText = hMatch[2];
        const cls =
          level === 1
            ? 'mt-5 mb-2.5 text-xl font-semibold text-white font-display'
            : level === 2
              ? 'mt-4 mb-2 text-lg font-semibold text-white font-display'
              : 'mt-3.5 mb-1.5 text-[15.5px] font-semibold text-[#F1F3F5]';
        blocks.push(
          <div key={`h-${partIdx}-${i}`} className={cls} dir="auto">
            {renderInline(headingText)}
          </div>,
        );
        i += 1;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed) || /^\*\*\*+$/.test(trimmed)) {
        blocks.push(<hr key={`hr-${partIdx}-${i}`} className="my-4 border-white/10" />);
        i += 1;
        continue;
      }

      // Blockquote
      if (trimmed.startsWith('>')) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith('>')) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
          i += 1;
        }
        blocks.push(
          <blockquote
            key={`q-${partIdx}-${i}`}
            className="my-3 rounded-lg bg-white/[0.03] px-4 py-2.5 text-[#C4C9D0] italic border border-white/8"
            dir="auto"
          >
            {quoteLines.map((ql, idx) => (
              <p key={idx} dir="auto">{renderInline(ql)}</p>
            ))}
          </blockquote>,
        );
        continue;
      }

      // Markdown table
      if (
        trimmed.includes('|') &&
        i + 1 < lines.length &&
        /^\|?[\s:|-]+\|[\s:|-]+\|?$/.test(lines[i + 1].trim())
      ) {
        const parseCells = (row: string) =>
          row
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());

        const headers = parseCells(line);
        i += 2;
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
          rows.push(parseCells(lines[i]));
          i += 1;
        }
        blocks.push(
          <div key={`tbl-${partIdx}-${i}`} className="my-4 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.04]">
                  {headers.map((h, idx) => (
                    <th key={idx} className="px-3.5 py-2.5 text-start font-semibold text-white" dir="auto">
                      {renderInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, rIdx) => (
                  <tr key={rIdx} className="border-b border-white/6 last:border-b-0">
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3.5 py-2 text-[#D2D6DC]" dir="auto">
                        {renderInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      // Bullet list
      if (/^[-*+]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
          i += 1;
        }
        blocks.push(
          <ul key={`ul-${partIdx}-${i}`} className="my-2.5 space-y-1.5 ps-5 list-disc marker:text-[#6E7681]" dir="auto">
            {items.map((item, idx) => (
              <li key={idx} className="leading-[1.68] text-[#E4E7EC]" dir="auto">
                {renderInline(item)}
              </li>
            ))}
          </ul>,
        );
        continue;
      }

      // Numbered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i += 1;
        }
        blocks.push(
          <ol key={`ol-${partIdx}-${i}`} className="my-2.5 space-y-1.5 ps-5 list-decimal marker:text-[#9AA0A6] tabular-nums" dir="auto">
            {items.map((item, idx) => (
              <li key={idx} className="leading-[1.68] text-[#E4E7EC]" dir="auto">
                {renderInline(item)}
              </li>
            ))}
          </ol>,
        );
        continue;
      }

      // Paragraph
      const paraLines: string[] = [];
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4}\s+|[-*+]\s+|\d+\.\s+|>|---+$)/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i]);
        i += 1;
      }
      blocks.push(
        <p key={`p-${partIdx}-${i}`} className="my-2.5 leading-[1.7] text-[#E4E7EC] whitespace-pre-wrap" dir="auto">
          {renderInline(paraLines.join('\n'))}
        </p>,
      );
    }
  });

  return (
    <div className="min-w-0 [overflow-wrap:break-word] text-[15.5px]" dir="auto">
      {blocks}
      {isStreaming && <span className="streaming-cursor" aria-hidden="true" />}
    </div>
  );
}
