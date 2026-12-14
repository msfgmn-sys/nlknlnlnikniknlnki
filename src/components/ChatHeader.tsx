import React from 'react';
import { Plus } from 'lucide-react';
import { MoodyLogo } from './MoodyLogo';

interface ChatHeaderProps {
  onNewChat: () => void;
  hasMessages: boolean;
}

export function ChatHeader({ onNewChat, hasMessages }: ChatHeaderProps) {
  return (
    <header className="sticky top-0 z-30 shrink-0 bg-white/95 backdrop-blur-md border-b border-zinc-200/80">
      <div className="max-w-4xl mx-auto h-12 sm:h-14 px-3 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <MoodyLogo size={30} />
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0">
              Moody AI
            </span>
            <span className="text-zinc-300 select-none" aria-hidden="true">
              ·
            </span>
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600 whitespace-nowrap shrink-0">
              <span
                className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                aria-hidden="true"
              />
              <span>متصل الآن</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          aria-label="محادثة جديدة"
          title="محادثة جديدة"
          className={`min-h-[40px] sm:min-h-[40px] px-3 sm:px-3.5 rounded-xl border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            hasMessages
              ? 'border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50 hover:border-zinc-300 active:bg-zinc-100'
              : 'border-zinc-200/80 bg-zinc-50/60 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>محادثة جديدة</span>
        </button>
      </div>
    </header>
  );
}
