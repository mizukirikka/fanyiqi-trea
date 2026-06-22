import { NextRequest } from 'next/server';
import { TranslationService } from '@/services/translation';
import { getDb, translationHistory } from '@/storage/database/drizzle-client';
import { TranslationError, TranslationErrorType } from '@/services/translation/providers/base';
import type { TranslationRequest } from '@/services/translation/providers/base';

export async function POST(request: NextRequest) {
  const { text, direction = 'ja2zh' } = await request.json();

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return new Response(JSON.stringify({ error: '请输入要翻译的文本' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const service = new TranslationService();
  const encoder = new TextEncoder();
  let fullContent = '';

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const translationRequest: TranslationRequest = {
          text: text.trim(),
          direction: direction as 'ja2zh' | 'zh2ja',
        };

        for await (const chunk of service.translateStream(translationRequest)) {
          fullContent += chunk;
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`));
        }

        try {
          const db = getDb();
          let translation = fullContent;
          let reading: string | null = null;

          try {
            const parsed = JSON.parse(fullContent);
            translation = parsed.translation || fullContent;
            reading = parsed.reading || null;
          } catch {
            // Keep raw content if parsing fails
          }

          await db.insert(translationHistory).values({
            source_text: text.trim(),
            translated_text: translation,
            reading,
            direction,
          });
        } catch {
          // Silently fail - history save should not block the response
        }

        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
        controller.close();

      } catch (error) {
        let errorMessage = '翻译请求失败';
        let statusCode = 500;

        if (error instanceof TranslationError) {
          switch (error.type) {
            case TranslationErrorType.UNAUTHORIZED:
              errorMessage = 'API 密钥无效，请检查配置';
              statusCode = 401;
              break;
            case TranslationErrorType.FORBIDDEN:
              errorMessage = '无权限访问该资源';
              statusCode = 403;
              break;
            case TranslationErrorType.RATE_LIMITED:
              errorMessage = '请求过于频繁，请稍后重试';
              statusCode = 429;
              break;
            case TranslationErrorType.TIMEOUT:
              errorMessage = '请求超时，请稍后重试';
              statusCode = 408;
              break;
            case TranslationErrorType.SERVER_ERROR:
              errorMessage = '服务端错误，请稍后重试';
              statusCode = 503;
              break;
            default:
              errorMessage = error.message;
          }
        } else if (error instanceof Error) {
          errorMessage = error.message;
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}