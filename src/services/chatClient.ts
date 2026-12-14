import {
  ChatMessage,
  formatConversationPayload,
  loadSavedToken,
  parseSseEventLine,
} from '../utils/chatHelpers';
import { MOODY_MODEL_NAME, MOODY_SYSTEM_INSTRUCTION } from '../utils/systemPrompt';

export interface StreamChatOptions {
  messages: ChatMessage[];
  signal?: AbortSignal;
  onChunk: (text: string) => void;
  onNeedsSetup?: () => void;
}

export class ChatConnectionError extends Error {
  code: string;
  needsSetup: boolean;

  constructor(message: string, code = 'CONNECTION_ERROR', needsSetup = false) {
    super(message);
    this.name = 'ChatConnectionError';
    this.code = code;
    this.needsSetup = needsSetup;
  }
}

async function consumeSseResponse(
  response: Response,
  onChunk: (text: string) => void
): Promise<void> {
  if (!response.body) {
    throw new ChatConnectionError('تعذر فتح قناة البث المباشر للردود.', 'NO_STREAM');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const event = parseSseEventLine(line);
      if (!event) {
        continue;
      }
      if (event.type === 'done') {
        return;
      }
      if (event.type === 'error') {
        throw new ChatConnectionError(
          event.error,
          event.code ?? 'STREAM_ERROR',
          event.code === 'MISSING_SERVER_KEY' || event.code === 'AUTH_ERROR'
        );
      }
      onChunk(event.text);
    }
  }

  if (buffer.trim()) {
    const tailEvent = parseSseEventLine(buffer);
    if (tailEvent?.type === 'text') {
      onChunk(tailEvent.text);
    } else if (tailEvent?.type === 'error') {
      throw new ChatConnectionError(tailEvent.error, tailEvent.code ?? 'STREAM_ERROR');
    }
  }
}

async function streamStaticDirectFallback(
  payload: Array<{ role: 'user' | 'assistant'; content: string }>,
  token: string,
  signal: AbortSignal | undefined,
  onChunk: (text: string) => void
): Promise<void> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${MOODY_MODEL_NAME}:streamGenerateContent?alt=sse&key=${encodeURIComponent(token)}`;
  const body = {
    system_instruction: {
      parts: [{ text: MOODY_SYSTEM_INSTRUCTION }],
    },
    contents: payload.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
  };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new ChatConnectionError(
        'رمز التفعيل المدخل غير صالح أو منتهي الصلاحية. يرجى التحقق منه وإعادة إدخاله.',
        'INVALID_TOKEN',
        true
      );
    }
    if (response.status === 429) {
      throw new ChatConnectionError(
        'تم تجاوز حد الطلبات المؤقت. يرجى الانتظار لحظات والمحاولة مجدداً.',
        'RATE_LIMIT',
        false
      );
    }
    throw new ChatConnectionError(
      'تعذر إتمام الاتصال بالخدمة السحابية. يرجى المحاولة لاحقاً.',
      'STATIC_HTTP_ERROR',
      false
    );
  }

  await consumeSseResponse(response, onChunk);
}

export async function streamMoodyResponse({
  messages,
  signal,
  onChunk,
}: StreamChatOptions): Promise<void> {
  const payload = formatConversationPayload(messages);
  if (payload.length === 0) {
    throw new ChatConnectionError('يرجى كتابة رسالة أولاً.', 'EMPTY_MESSAGE');
  }

  const localToken = loadSavedToken(
    typeof window !== 'undefined' ? window.localStorage : null
  );

  let shouldTryStaticFallback = false;

  try {
    const response = await fetch('./api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: payload }),
      signal,
    });

    if (response.ok) {
      await consumeSseResponse(response, onChunk);
      return;
    }

    // Static hosts (e.g. GitHub Pages) return 404 or 405 for /api/chat
    if (response.status === 404 || response.status === 405) {
      shouldTryStaticFallback = true;
    } else {
      const errJson = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
      };
      if (errJson.code === 'MISSING_SERVER_KEY') {
        shouldTryStaticFallback = true;
      } else {
        throw new ChatConnectionError(
          errJson.error || 'تعذر الحصول على رد من الخادم حالياً.',
          errJson.code || 'SERVER_ERROR',
          false
        );
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (err instanceof ChatConnectionError) {
      if (!err.needsSetup) {
        throw err;
      }
      shouldTryStaticFallback = true;
    } else {
      // Network error or static host without backend API route
      shouldTryStaticFallback = true;
    }
  }

  if (shouldTryStaticFallback) {
    if (!localToken) {
      throw new ChatConnectionError(
        'لتشغيل المحادثة على الاستضافة الثابتة، يرجى إدخال رمز التفعيل الخاص بك لمرة واحدة وسيتم حفظه محلياً على جهازك.',
        'NEEDS_STATIC_TOKEN',
        true
      );
    }
    await streamStaticDirectFallback(payload, localToken, signal, onChunk);
  }
}

export async function checkBackendConnection(): Promise<'server' | 'local-token' | 'setup-required'> {
  const localToken = loadSavedToken(
    typeof window !== 'undefined' ? window.localStorage : null
  );
  try {
    const res = await fetch('./api/health', { method: 'GET' });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as { ready?: boolean };
        if (data.ready) {
          return 'server';
        }
      }
    }
  } catch {
    // Ignore network failures on static hosts
  }
  return localToken ? 'local-token' : 'setup-required';
}
