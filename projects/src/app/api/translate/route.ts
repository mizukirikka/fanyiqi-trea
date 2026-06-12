import { NextRequest } from "next/server";
import { LLMClient, Config, HeaderUtils } from "coze-coding-dev-sdk";
import { getSupabaseClient } from "@/storage/database/supabase-client";

const SYSTEM_PROMPT_JA2ZH = `你是一个专业的日语翻译助手。用户会给你一段日文文本，你需要：

1. 将日文翻译成自然流畅的中文
2. 为日文文本提供假名注音（振り仮名），用括号标注在汉字后面，例如：日本語（にほんご）

请严格按照以下 JSON 格式输出，不要输出任何其他内容：
{"translation":"中文翻译","reading":"假名注音版本"}`;

const SYSTEM_PROMPT_ZH2JA = `你是一个专业的中文到日语翻译助手。用户会给你一段中文文本，你需要：

1. 将中文翻译成自然流畅的日语
2. 为日语翻译提供假名注音（振り仮名），用括号标注在汉字后面，例如：日本語（にほんご）

请严格按照以下 JSON 格式输出，不要输出任何其他内容：
{"translation":"日语翻译","reading":"假名注音版本"}`;

export async function POST(request: NextRequest) {
  const { text, direction = "ja2zh" } = await request.json();

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return new Response(JSON.stringify({ error: "请输入要翻译的文本" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
  const config = new Config();
  const client = new LLMClient(config, customHeaders);

  const systemPrompt =
    direction === "zh2ja" ? SYSTEM_PROMPT_ZH2JA : SYSTEM_PROMPT_JA2ZH;
  const messages = [
    { role: "system" as const, content: systemPrompt },
    { role: "user" as const, content: text.trim() },
  ];

  const encoder = new TextEncoder();
  let fullContent = "";

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const llmStream = client.stream(messages, {
          model: "doubao-seed-2-0-pro-260215",
          temperature: 0.3,
        });

        for await (const chunk of llmStream) {
          if (chunk.content) {
            const text = chunk.content.toString();
            fullContent += text;
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ content: text })}\n\n`)
            );
          }
        }

        // Try to save to history after streaming completes
        try {
          const parsed = JSON.parse(fullContent);
          const supabase = getSupabaseClient();
          await supabase.from("translation_history").insert({
            source_text: text.trim(),
            translated_text: parsed.translation || fullContent,
            reading: parsed.reading || null,
            direction,
          });
        } catch {
          // If parsing fails, save raw content
          try {
            const supabase = getSupabaseClient();
            await supabase.from("translation_history").insert({
              source_text: text.trim(),
              translated_text: fullContent,
              reading: null,
              direction,
            });
          } catch {
            // Silently fail - history save should not block the response
          }
        }

        controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
        controller.close();
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "翻译请求失败";
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
