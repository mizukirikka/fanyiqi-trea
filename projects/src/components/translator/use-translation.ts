"use client";

import { useState, useCallback, useRef } from "react";

interface TranslationResult {
  translation: string;
  reading: string;
}

export function useTranslation() {
  const [isTranslating, setIsTranslating] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const translate = useCallback(
    async (
      text: string,
      direction: "ja2zh" | "zh2ja",
      onChunk?: (chunk: string) => void
    ): Promise<TranslationResult | null> => {
      if (!text.trim()) return null;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsTranslating(true);
      setStreamingText("");

      try {
        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, direction }),
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("翻译请求失败");
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("无法读取响应流");

        const decoder = new TextDecoder();
        let fullText = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6);
              if (data === "[DONE]") continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.error) {
                  throw new Error(parsed.error);
                }
                if (parsed.content) {
                  fullText += parsed.content;
                  setStreamingText(fullText);
                  onChunk?.(fullText);
                }
              } catch {
                // skip unparseable lines
              }
            }
          }
        }

        // Try to parse the final result as JSON
        try {
          const result = JSON.parse(fullText);
          const translationResult: TranslationResult = {
            translation: result.translation || fullText,
            reading: result.reading || "",
          };
          return translationResult;
        } catch {
          return { translation: fullText, reading: "" };
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          return null;
        }
        throw error;
      } finally {
        setIsTranslating(false);
      }
    },
    []
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setIsTranslating(false);
  }, []);

  return { translate, abort, isTranslating, streamingText };
}
