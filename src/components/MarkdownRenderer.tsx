import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  InlineToken,
  MarkdownBlock,
  parseInlineTokens,
  parseMarkdownBlocks,
} from '../utils/markdown';
import { detectTextDirection } from '../utils/systemPrompt';

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function CodeBlockCard({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      dir="ltr"
      className="my-3.5 rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900 text-zinc-100 max-w-full"
    >
      <div className="flex items-center justify-between px-3.5 py-2 bg-zinc-800/90 border-b border-zinc-700/80 text-xs">
        <span className="font-mono-code text-zinc-300 lowercase select-none">
          {language || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'تم نسخ الكود' : 'نسخ الكود'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-200 hover:text-white hover:bg-zinc-700/80 transition-colors cursor-pointer min-h-[28px] whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-emerald-300">تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>نسخ</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3.5 sm:p-4 overflow-x-auto chat-scroll text-[13px] sm:text-sm leading-relaxed font-mono-code m-0">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInlineTokens(tokens: InlineToken[]) {
  return tokens.map((token, idx) => {
    switch (token.type) {
      case 'bold':
        return (
          <strong key={idx} className="font-bold text-zinc-950">
            {token.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={idx} className="italic text-zinc-800">
            {token.value}
          </em>
        );
      case 'code':
        return (
          <code
            key={idx}
            dir="ltr"
            className="font-mono-code text-[0.86em] px-1.5 py-0.5 mx-0.5 rounded-md bg-zinc-100 border border-zinc-200/80 text-zinc-900 inline-block align-baseline"
          >
            {token.value}
          </code>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={token.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 underline underline-offset-2 font-medium"
          >
            {token.label}
          </a>
        );
      case 'text':
      default:
        return <React.Fragment key={idx}>{token.value}</React.Fragment>;
    }
  });
}

function renderMarkdownBlock(block: MarkdownBlock, idx: number) {
  switch (block.type) {
    case 'heading': {
      const dir = detectTextDirection(block.content);
      const tokens = parseInlineTokens(block.content);
      if (block.level === 1) {
        return (
          <h1
            key={idx}
            dir={dir}
            className="text-lg sm:text-xl font-bold text-zinc-950 mt-5 mb-2.5 first:mt-0 leading-snug"
          >
            {renderInlineTokens(tokens)}
          </h1>
        );
      }
      if (block.level === 2) {
        return (
          <h2
            key={idx}
            dir={dir}
            className="text-base sm:text-lg font-bold text-zinc-900 mt-4 mb-2 first:mt-0 leading-snug"
          >
            {renderInlineTokens(tokens)}
          </h2>
        );
      }
      return (
        <h3
          key={idx}
          dir={dir}
          className="text-[15px] sm:text-base font-semibold text-zinc-900 mt-3.5 mb-1.5 first:mt-0 leading-snug"
        >
          {renderInlineTokens(tokens)}
        </h3>
      );
    }

    case 'paragraph': {
      const dir = detectTextDirection(block.content);
      const lines = block.content.split('\n');
      return (
        <p
          key={idx}
          dir={dir}
          className="text-[15px] sm:text-base leading-7 text-zinc-800 my-2.5 first:mt-0 last:mb-0 break-words"
        >
          {lines.map((line, lineIdx) => (
            <React.Fragment key={lineIdx}>
              {renderInlineTokens(parseInlineTokens(line))}
              {lineIdx < lines.length - 1 && <br />}
            </React.Fragment>
          ))}
        </p>
      );
    }

    case 'unordered-list': {
      const dir = detectTextDirection(block.items[0] ?? '');
      return (
        <ul
          key={idx}
          dir={dir}
          className="my-2.5 ps-5 space-y-1.5 list-disc marker:text-zinc-400 text-[15px] sm:text-base leading-7 text-zinc-800"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="break-words">
              {renderInlineTokens(parseInlineTokens(item))}
            </li>
          ))}
        </ul>
      );
    }

    case 'ordered-list': {
      const dir = detectTextDirection(block.items[0] ?? '');
      return (
        <ol
          key={idx}
          dir={dir}
          className="my-2.5 ps-5 space-y-1.5 list-decimal marker:text-zinc-500 marker:font-medium text-[15px] sm:text-base leading-7 text-zinc-800"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="break-words">
              {renderInlineTokens(parseInlineTokens(item))}
            </li>
          ))}
        </ol>
      );
    }

    case 'blockquote': {
      const dir = detectTextDirection(block.content);
      return (
        <blockquote
          key={idx}
          dir={dir}
          className="my-3 rounded-xl border border-zinc-200 bg-zinc-50/80 px-4 py-3 text-sm sm:text-[15px] leading-relaxed text-zinc-700"
        >
          {renderInlineTokens(parseInlineTokens(block.content))}
        </blockquote>
      );
    }

    case 'table': {
      const dir = detectTextDirection(block.headers[0] ?? '');
      return (
        <div
          key={idx}
          dir={dir}
          className="my-3.5 overflow-x-auto rounded-xl border border-zinc-200 bg-white max-w-full"
        >
          <table className="w-full text-sm text-start border-collapse">
            <thead className="bg-zinc-50 border-b border-zinc-200">
              <tr>
                {block.headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-3.5 py-2.5 font-semibold text-zinc-900 whitespace-nowrap text-start"
                  >
                    {renderInlineTokens(parseInlineTokens(header))}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-zinc-50/50">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2 text-zinc-700">
                      {renderInlineTokens(parseInlineTokens(cell))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case 'code':
      return <CodeBlockCard key={idx} language={block.language} code={block.code} />;

    case 'hr':
      return <hr key={idx} className="my-4 border-zinc-200" />;

    default:
      return null;
  }
}

export function MarkdownRenderer({ content }: { content: string }) {
  const blocks = parseMarkdownBlocks(content);
  return <div className="min-w-0 max-w-full">{blocks.map(renderMarkdownBlock)}</div>;
}

export { copyTextToClipboard };
