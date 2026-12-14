import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendStreamChunk,
  clearSavedMessages,
  createChatMessage,
  finalizeAssistantMessage,
  formatConversationPayload,
  loadSavedMessages,
  parseSseEventLine,
  saveMessages,
  StorageLike,
} from './chatHelpers';
import { detectTextDirection } from './systemPrompt';

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

test('streaming message accumulation and finalization', () => {
  const userMsg = createChatMessage('user', 'مرحباً');
  const aiMsg = createChatMessage('assistant', '', { isStreaming: true, id: 'ai-1' });
  let list = [userMsg, aiMsg];

  list = appendStreamChunk(list, 'ai-1', 'أهلاً ');
  list = appendStreamChunk(list, 'ai-1', 'بك!');
  assert.equal(list[1].content, 'أهلاً بك!');
  assert.equal(list[1].isStreaming, true);

  list = finalizeAssistantMessage(list, 'ai-1');
  assert.equal(list[1].isStreaming, false);
  assert.equal(list[1].isError, false);
});

test('parseSseEventLine parses text, done, error, and direct SSE shapes', () => {
  assert.deepEqual(parseSseEventLine('data: {"text":"مرحبا"}'), {
    type: 'text',
    text: 'مرحبا',
  });
  assert.deepEqual(parseSseEventLine('data: [DONE]'), { type: 'done' });
  assert.deepEqual(parseSseEventLine('data: {"error":"فشل","code":"ERR"}'), {
    type: 'error',
    error: 'فشل',
    code: 'ERR',
  });
  assert.deepEqual(
    parseSseEventLine('data: {"candidates":[{"content":{"parts":[{"text":"Hello"}]}}]}'),
    { type: 'text', text: 'Hello' }
  );
  assert.equal(parseSseEventLine(': heartbeat'), null);
});

test('localStorage persistence and payload formatting filter error and empty items', () => {
  const storage = createMemoryStorage();
  const messages = [
    createChatMessage('user', 'سؤال أول', { id: 'u1' }),
    createChatMessage('assistant', 'إجابة مفيدة', { id: 'a1' }),
    createChatMessage('assistant', 'خطأ مؤقت', { id: 'a2', isError: true }),
  ];

  saveMessages(storage, messages);
  const loaded = loadSavedMessages(storage);
  assert.equal(loaded.length, 3);
  assert.equal(loaded[0].content, 'سؤال أول');

  const payload = formatConversationPayload(loaded);
  assert.deepEqual(payload, [
    { role: 'user', content: 'سؤال أول' },
    { role: 'assistant', content: 'إجابة مفيدة' },
  ]);

  clearSavedMessages(storage);
  assert.deepEqual(loadSavedMessages(storage), []);
});

test('detectTextDirection distinguishes Arabic RTL and English LTR accurately', () => {
  assert.equal(detectTextDirection('كيف حالك اليوم؟'), 'rtl');
  assert.equal(detectTextDirection('Explain TypeScript generics'), 'ltr');
  assert.equal(detectTextDirection('12345'), 'rtl');
});
