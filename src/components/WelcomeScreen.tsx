import React from 'react';
import { BookOpen, Code2, PenLine, Sparkles } from 'lucide-react';
import { SUGGESTION_PROMPTS, SuggestionCardItem } from '../utils/systemPrompt';
import { MoodyLogo } from './MoodyLogo';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

function SuggestionIcon({ iconName }: { iconName: SuggestionCardItem['iconName'] }) {
  switch (iconName) {
    case 'code':
      return <Code2 className="w-4 h-4 text-blue-600 shrink-0" />;
    case 'book':
      return <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />;
    case 'pen':
      return <PenLine className="w-4 h-4 text-blue-600 shrink-0" />;
    case 'sparkles':
      return <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />;
  }
}

export function WelcomeScreen({ onSelectPrompt, disabled = false }: WelcomeScreenProps) {
  return (
    <section
      aria-label="شاشة الترحيب"
      className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 py-8 sm:py-12 max-w-3xl w-full mx-auto"
    >
      <div className="mb-5 shadow-sm rounded-2xl">
        <MoodyLogo size={52} />
      </div>

      <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-zinc-900 text-center leading-snug mb-2 text-balance max-w-xl">
        أهلاً بك في Moody AI، كيف يمكنني مساعدتك اليوم؟
      </h1>

      <p className="text-sm text-zinc-500 text-center mb-7 sm:mb-9 max-w-md leading-relaxed">
        اسأل عن أي موضوع بالعربية أو الإنجليزية للحصول على إجابات عميقة، منظمة، وفورية.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
        {SUGGESTION_PROMPTS.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPrompt(item.prompt)}
            className="group text-start p-4 rounded-2xl border border-zinc-200 bg-white hover:bg-zinc-50 hover:border-zinc-300 active:scale-[0.99] transition-all duration-150 min-h-[76px] flex items-start gap-3.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50/80 border border-blue-100 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-blue-100/70 transition-colors">
              <SuggestionIcon iconName={item.iconName} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-zinc-900 leading-snug mb-1">
                {item.title}
              </div>
              <div className="text-xs text-zinc-500 leading-relaxed line-clamp-2">
                {item.subtitle}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
