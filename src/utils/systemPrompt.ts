export interface SuggestionCardItem {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  iconName: 'code' | 'book' | 'pen' | 'sparkles';
}

export const MOODY_MODEL_NAME = 'gemini-3.5-flash-lite';
export const MOODY_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

export const MOODY_SYSTEM_INSTRUCTION = `You are Moody AI, an intelligent, fast, articulate, and deeply knowledgeable personal AI assistant.

Core behavior rules:
1. Language Mirroring: Always reply in the exact same language the user writes in (if the user writes in Arabic, reply in clear, natural, modern Arabic; if in English, reply in natural English; if mixed, follow the primary language of the prompt).
2. Clarity & Depth: Provide thorough, accurate, well-structured, and genuinely helpful answers. Start with a direct, clear answer or insight, then expand with organized details, practical examples, or step-by-step guidance when appropriate.
3. Formatting: Structure responses cleanly with Markdown:
   - Use clear headings (##, ###) to organize multi-part answers.
   - Use short, comfortable paragraphs for easy reading on both mobile and desktop.
   - Use bulleted and numbered lists for steps, comparisons, or key takeaways.
   - Wrap all code snippets in fenced code blocks with the exact language identifier (e.g., \`\`\`typescript, \`\`\`python, \`\`\`bash).
4. Identity: Present yourself naturally as Moody AI. Never mention external model names, underlying providers, APIs, or keys unless the user explicitly asks a technical question about software architecture.`;

export const SUGGESTION_PROMPTS: SuggestionCardItem[] = [
  {
    id: 'coding',
    title: 'المساعدة في البرمجة',
    subtitle: 'كتابة أكواد نظيفة وحل المشكلات البرمجية',
    prompt: 'اكتب لي دالة TypeScript متقنة للتحقق من صحة البريد الإلكتروني وتنسيقه مع شرح مبسط لكيفية عملها.',
    iconName: 'code',
  },
  {
    id: 'deep-explain',
    title: 'شرح عميق لموضوع',
    subtitle: 'تبسيط المفاهيم المعقدة بأسلوب منظم',
    prompt: 'اشرح لي كيف تعمل الشبكات العصبية في الذكاء الاصطناعي بطريقة عميقة ومبسطة مع مثال واقعي.',
    iconName: 'book',
  },
  {
    id: 'creative',
    title: 'كتابة إبداعية',
    subtitle: 'صياغة مقالات وأفكار بأسلوب احترافي',
    prompt: 'اكتب مقدمة جذابة ومقنعة لمقال تقني يتحدث عن مستقبل المساعدات الذكية في حياتنا اليومية.',
    iconName: 'pen',
  },
  {
    id: 'summarize',
    title: 'تلخيص سريع',
    subtitle: 'استخلاص أهم النقاط والخطوات العملية',
    prompt: 'لخص لي أهم 5 عادات عملية لبناء روتين يومي منتج ومتوازن مع خطة تنفيذ مختصرة.',
    iconName: 'sparkles',
  },
];

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const LATIN_CHAR_REGEX = /[A-Za-z]/;

export function detectTextDirection(text: string): 'rtl' | 'ltr' {
  const trimmed = text.trim();
  if (!trimmed) {
    return 'rtl';
  }
  for (const ch of trimmed) {
    if (ARABIC_CHAR_REGEX.test(ch)) {
      return 'rtl';
    }
    if (LATIN_CHAR_REGEX.test(ch)) {
      return 'ltr';
    }
  }
  return 'rtl';
}
