import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  MOODY_FALLBACK_MODELS,
  MOODY_SYSTEM_INSTRUCTION,
} from './src/utils/systemPrompt.ts';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

function getFriendlyError(error: unknown): { status: number; code: string; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('401') || lower.includes('403')) {
    return {
      status: 401,
      code: 'AUTH_ERROR',
      message: 'تعذر التحقق من صلاحية الاتصال بالخدمة في الخادم.',
    };
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      code: 'RATE_LIMIT',
      message: 'تم الوصول للحد المؤقت للطلبات، يرجى الانتظار قليلاً والمحاولة مرة أخرى.',
    };
  }
  if (lower.includes('503') || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 503,
      code: 'SERVICE_BUSY',
      message: 'الخدمة مزدحمة مؤقتاً، يرجى المحاولة بعد لحظات.',
    };
  }
  if (lower.includes('404') || lower.includes('not_found')) {
    return {
      status: 404,
      code: 'MODEL_UNAVAILABLE',
      message: 'الخدمة الذكية غير متاحة مؤقتاً، يرجى المحاولة لاحقاً.',
    };
  }
  return {
    status: 500,
    code: 'STREAM_ERROR',
    message: 'حدث خطأ غير متوقع أثناء توليد الرد. يرجى المحاولة مرة أخرى.',
  };
}

function isRetryableModelError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = raw.toLowerCase();
  return (
    lower.includes('404') ||
    lower.includes('not_found') ||
    lower.includes('503') ||
    lower.includes('unavailable')
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
    res.json({ ok: true, ready: hasKey });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        code: 'MISSING_SERVER_KEY',
        error: 'الخادم غير متصل بمصدر الذكاء الاصطناعي حالياً.',
      });
      return;
    }

    const body = req.body as { messages?: unknown };
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({
        code: 'INVALID_REQUEST',
        error: 'يرجى إرسال رسالة صالحة.',
      });
      return;
    }

    const validMessages: ChatMessageInput[] = body.messages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          typeof m === 'object' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0
      )
      .slice(-30);

    if (validMessages.length === 0 || validMessages[validMessages.length - 1].role !== 'user') {
      res.status(400).json({
        code: 'INVALID_MESSAGES',
        error: 'يجب أن تنتهي المحادثة برسالة من المستخدم.',
      });
      return;
    }

    const contents = validMessages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let clientClosed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let lastError: unknown = null;
    let emittedAnyChunk = false;

    for (const modelName of MOODY_FALLBACK_MODELS) {
      if (clientClosed) {
        break;
      }
      try {
        const config =
          modelName === 'gemini-4-hydrogen'
            ? {
                systemInstruction: MOODY_SYSTEM_INSTRUCTION,
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              }
            : {
                systemInstruction: MOODY_SYSTEM_INSTRUCTION,
              };

        const stream = await ai.models.generateContentStream({
          model: modelName,
          contents,
          config,
        });

        for await (const chunk of stream) {
          if (clientClosed) {
            break;
          }
          const text = chunk.text;
          if (text) {
            emittedAnyChunk = true;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }

        if (!clientClosed) {
          res.write('data: [DONE]\n\n');
          res.end();
        }
        return;
      } catch (error) {
        lastError = error;
        console.error(`Moody AI stream error on ${modelName}:`, error);
        if (emittedAnyChunk || !isRetryableModelError(error)) {
          break;
        }
      }
    }

    if (!clientClosed) {
      const friendly = getFriendlyError(lastError);
      res.write(`data: ${JSON.stringify({ error: friendly.message, code: friendly.code })}\n\n`);
      res.end();
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Moody AI server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Moody AI server:', err);
  process.exit(1);
});
