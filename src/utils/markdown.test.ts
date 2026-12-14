import test from 'node:test';
import assert from 'node:assert/strict';
import { parseInlineTokens, parseMarkdownBlocks, sanitizeUrl } from './markdown';

test('parseMarkdownBlocks parses headings, paragraphs, and lists accurately', () => {
  const md = `# عنوان رئيسي

هذا نص توضيحي بسيط.

- عنصر أول
- عنصر ثاني

1. خطوة أولى
2. خطوة ثانية`;

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 4);
  assert.deepEqual(blocks[0], { type: 'heading', level: 1, content: 'عنوان رئيسي' });
  assert.deepEqual(blocks[1], { type: 'paragraph', content: 'هذا نص توضيحي بسيط.' });
  assert.deepEqual(blocks[2], { type: 'unordered-list', items: ['عنصر أول', 'عنصر ثاني'] });
  assert.deepEqual(blocks[3], { type: 'ordered-list', items: ['خطوة أولى', 'خطوة ثانية'] });
});

test('parseMarkdownBlocks handles closed and unclosed streaming fenced code blocks', () => {
  const closedMd = '```typescript\nconst x = 42;\n```';
  const closedBlocks = parseMarkdownBlocks(closedMd);
  assert.deepEqual(closedBlocks, [
    { type: 'code', language: 'typescript', code: 'const x = 42;', isStreamingOpen: false },
  ]);

  const streamingMd = '```python\ndef greet():\n  print("hi")';
  const streamingBlocks = parseMarkdownBlocks(streamingMd);
  assert.deepEqual(streamingBlocks, [
    {
      type: 'code',
      language: 'python',
      code: 'def greet():\n  print("hi")',
      isStreamingOpen: true,
    },
  ]);
});

test('parseMarkdownBlocks parses markdown tables', () => {
  const md = `| اللغة | الاستخدام |
| --- | --- |
| TypeScript | الويب |
| Python | الذكاء الاصطناعي |`;

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks.length, 1);
  assert.deepEqual(blocks[0], {
    type: 'table',
    headers: ['اللغة', 'الاستخدام'],
    rows: [
      ['TypeScript', 'الويب'],
      ['Python', 'الذكاء الاصطناعي'],
    ],
  });
});

test('parseInlineTokens parses bold, italic, code, and safe links while blocking unsafe URLs', () => {
  const tokens = parseInlineTokens(
    'استخدم `npm run build` مع **Moody AI** و *سرعة* عبر [الموقع](https://example.com) و [خطر](javascript:alert(1))'
  );
  assert.equal(tokens.some((t) => t.type === 'code' && t.value === 'npm run build'), true);
  assert.equal(tokens.some((t) => t.type === 'bold' && t.value === 'Moody AI'), true);
  assert.equal(tokens.some((t) => t.type === 'italic' && t.value === 'سرعة'), true);
  assert.equal(
    tokens.some((t) => t.type === 'link' && t.href === 'https://example.com'),
    true
  );
  assert.equal(
    tokens.some((t) => t.type === 'link' && t.href.includes('javascript:')),
    false
  );
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('https://moody.ai'), 'https://moody.ai');
});
