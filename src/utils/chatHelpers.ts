export type MessageRole = 'user' | 'assistant';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
  isStreaming?: boolean;
  isError?: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const CHAT_STORAGE_KEY = 'moody_ai_messages_v1';
export const TOKEN_STORAGE_KEY = 'moody_ai_access_token_v1';

export function createChatMessage(
  role: MessageRole,
  content: string,
  options: { isStreaming?: boolean; isError?: boolean; id?: string } = {}
): ChatMessage {
  return {
    id: options.id ?? `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    createdAt: Date.now(),
    isStreaming: options.isStreaming ?? false,
    isError: options.isError ?? false,
  };
}

export function appendStreamChunk(
  messages: ChatMessage[],
  assistantId: string,
  chunkText: string
): ChatMessage[] {
  if (!chunkText) {
    return messages;
  }
  return messages.map((msg) =>
    msg.id === assistantId ? { ...msg, content: msg.content + chunkText } : msg
  );
}

export function finalizeAssistantMessage(
  messages: ChatMessage[],
  assistantId: string,
  errorText?: string
): ChatMessage[] {
  return messages.map((msg) => {
    if (msg.id !== assistantId) {
      return msg;
    }
    if (errorText) {
      const nextContent = msg.content.trim()
        ? `${msg.content}\n\n${errorText}`
        : errorText;
      return {
        ...msg,
        content: nextContent,
        isStreaming: false,
        isError: true,
      };
    }
    return {
      ...msg,
      isStreaming: false,
    };
  });
}

export function formatConversationPayload(
  messages: ChatMessage[]
): Array<{ role: MessageRole; content: string }> {
  return messages
    .filter((m) => !m.isError && m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content }));
}

export function parseSseEventLine(
  line: string
): { type: 'done' } | { type: 'text'; text: string } | { type: 'error'; error: string; code?: string } | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) {
    return null;
  }
  const payload = trimmed.slice(5).trim();
  if (!payload) {
    return null;
  }
  if (payload === '[DONE]') {
    return { type: 'done' };
  }
  try {
    const parsed = JSON.parse(payload) as {
      text?: unknown;
      error?: unknown;
      code?: unknown;
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return {
        type: 'error',
        error: parsed.error,
        code: typeof parsed.code === 'string' ? parsed.code : undefined,
      };
    }

    if (typeof parsed.text === 'string' && parsed.text.length > 0) {
      return { type: 'text', text: parsed.text };
    }

    // Direct REST SSE response shape (used only in static GitHub Pages fallback)
    const candidateText = parsed.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('');
    if (candidateText) {
      return { type: 'text', text: candidateText };
    }

    return null;
  } catch {
    return null;
  }
}

export function loadSavedMessages(storage: StorageLike | null): ChatMessage[] {
  if (!storage) {
    return [];
  }
  try {
    const raw = storage.getItem(CHAT_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is ChatMessage =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as ChatMessage).id === 'string' &&
          ((item as ChatMessage).role === 'user' || (item as ChatMessage).role === 'assistant') &&
          typeof (item as ChatMessage).content === 'string'
      )
      .map((item) => ({
        ...item,
        isStreaming: false,
      }));
  } catch {
    return [];
  }
}

export function saveMessages(storage: StorageLike | null, messages: ChatMessage[]): void {
  if (!storage) {
    return;
  }
  try {
    const persistable = messages
      .filter((m) => m.content.trim().length > 0)
      .map((m) => ({ ...m, isStreaming: false }))
      .slice(-50);
    storage.setItem(CHAT_STORAGE_KEY, JSON.stringify(persistable));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function clearSavedMessages(storage: StorageLike | null): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(CHAT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadSavedToken(storage: StorageLike | null): string {
  if (!storage) {
    return '';
  }
  try {
    return (storage.getItem(TOKEN_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveToken(storage: StorageLike | null, token: string): void {
  if (!storage) {
    return;
  }
  try {
    const clean = token.trim();
    if (clean) {
      storage.setItem(TOKEN_STORAGE_KEY, clean);
    } else {
      storage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedToken(storage: StorageLike | null): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
