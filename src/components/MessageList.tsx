import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, KeyRound, RotateCcw } from 'lucide-react';
import { ChatMessage } from '../utils/chatHelpers';
import { detectTextDirection } from '../utils/systemPrompt';
import { copyTextToClipboard, MarkdownRenderer } from './MarkdownRenderer';
import { MoodyLogo } from './MoodyLogo';

interface MessageListProps {
  messages: ChatMessage[];
  onRetryLast: () => void;
  onOpenStaticSetup?: () => void;
  showStaticSetupButton?: boolean;
}

function CopyResponseButton({ content }: { content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'تم نسخ الرد' : 'نسخ الرد'}
      className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer min-h-[32px]"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span className="text-emerald-700">تم النسخ</span>
        </>
      ) : (
        <>
          <Copy className="w-3.5 h-3.5" />
          <span>نسخ</span>
        </>
      )}
    </button>
  );
}

export function MessageList({
  messages,
  onRetryLast,
  onOpenStaticSetup,
  showStaticSetupButton = false,
}: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const lastContentLength = messages[messages.length - 1]?.content.length ?? 0;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, lastContentLength]);

  return (
    <div
      data-testid="message-list"
      className="flex-1 w-full max-w-3xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6"
    >
      {messages.map((msg, idx) => {
        const isLast = idx === messages.length - 1;

        if (msg.role === 'user') {
          const dir = detectTextDirection(msg.content);
          return (
            <div key={msg.id} className="flex justify-start">
              <div
                dir={dir}
                className="max-w-[88%] sm:max-w-[78%] rounded-2xl bg-zinc-100 border border-zinc-200/70 px-4 py-3 text-[15px] sm:text-base leading-7 text-zinc-900 whitespace-pre-wrap break-words"
              >
                {msg.content}
              </div>
            </div>
          );
        }

        return (
          <article key={msg.id} className="flex items-start gap-3 sm:gap-3.5">
            <div className="mt-0.5 shrink-0">
              <MoodyLogo size={28} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-zinc-500 mb-1.5 select-none">
                Moody AI
              </div>

              {msg.isStreaming && !msg.content.trim() ? (
                <div
                  aria-label="Moody AI يكتب الآن"
                  className="inline-flex items-center gap-1.5 py-2.5 px-1"
                >
                  <span className="w-2 h-2 rounded-full bg-zinc-400 moody-typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-zinc-400 moody-typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-zinc-400 moody-typing-dot" />
                </div>
              ) : msg.isError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-900 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isLast && (
                      <button
                        type="button"
                        onClick={onRetryLast}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100/60 transition-colors cursor-pointer min-h-[38px]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>إعادة المحاولة</span>
                      </button>
                    )}
                    {showStaticSetupButton && onOpenStaticSetup && (
                      <button
                        type="button"
                        onClick={onOpenStaticSetup}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer min-h-[38px]"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        <span>تفعيل الاتصال</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <MarkdownRenderer content={msg.content} />
                  {msg.isStreaming && (
                    <span
                      aria-hidden="true"
                      className="inline-block w-1.5 h-4 bg-blue-600 rounded-sm align-middle ms-1 animate-pulse"
                    />
                  )}
                  {!msg.isStreaming && msg.content.trim().length > 0 && (
                    <CopyResponseButton content={msg.content} />
                  )}
                </>
              )}
            </div>
          </article>
        );
      })}
      <div ref={bottomRef} className="h-2" />
    </div>
  );
}
