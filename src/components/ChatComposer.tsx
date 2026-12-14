import React, { useEffect, useRef } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { detectTextDirection } from '../utils/systemPrompt';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) {
      return;
    }
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 150);
    el.style.height = `${Math.max(nextHeight, 24)}px`;
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) {
        onSubmit();
      }
    }
  };

  const canSend = !isStreaming && value.trim().length > 0;
  const inputDirection = value.trim() ? detectTextDirection(value) : 'rtl';

  return (
    <div className="sticky bottom-0 z-20 shrink-0 bg-gradient-to-t from-white via-white to-white/85 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] px-3 sm:px-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isStreaming) {
            onStop();
          } else if (canSend) {
            onSubmit();
          }
        }}
        className="max-w-3xl mx-auto"
      >
        <div className="flex items-end gap-2 rounded-[26px] border border-zinc-200 bg-white px-3.5 py-1 shadow-[0_2px_14px_rgba(0,0,0,0.05)] focus-within:border-zinc-400 transition-colors">
          <textarea
            ref={textareaRef}
            rows={1}
            dir={inputDirection}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="اسأل Moody AI أي شيء..."
            aria-label="اكتب رسالتك"
            className="flex-1 resize-none bg-transparent py-2 px-1 text-[15px] sm:text-base leading-6 text-zinc-900 placeholder:text-zinc-400 focus:outline-none max-h-[150px] chat-scroll"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="إيقاف التوليد"
              title="إيقاف"
              className="w-10 h-10 min-w-[40px] min-h-[40px] sm:w-10 sm:h-10 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 active:scale-95 transition-all flex items-center justify-center shrink-0 mb-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="إرسال الرسالة"
              title="إرسال"
              className="w-10 h-10 min-w-[40px] min-h-[40px] sm:w-10 sm:h-10 rounded-full bg-zinc-900 text-white hover:bg-zinc-800 disabled:bg-zinc-200 disabled:text-zinc-400 active:scale-95 transition-all flex items-center justify-center shrink-0 mb-0.5 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
