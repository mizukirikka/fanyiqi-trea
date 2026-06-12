"use client";

import { useState, useCallback } from "react";
import { useTranslation } from "./use-translation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ThumbsUp, ThumbsDown, ArrowRightLeft, Loader2, Sparkles, Volume2, VolumeX } from "lucide-react";

interface QuickTranslation {
  translation: string;
  reading: string;
  direction: "ja2zh" | "zh2ja";
  sourceText: string;
  feedback: "good" | "bad" | null;
}

export function QuickTranslator() {
  const [input, setInput] = useState("");
  const [direction, setDirection] = useState<"ja2zh" | "zh2ja">("ja2zh");
  const [result, setResult] = useState<QuickTranslation | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const { translate, isTranslating, streamingText, abort } = useTranslation();

  const handleSpeak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;

    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "ja-JP";

    // 温柔女声参数：稍慢语速，稍高音调
    utterance.rate = 0.85;
    utterance.pitch = 1.1;

    // 优先选择日语女声
    const voices = window.speechSynthesis.getVoices();
    const jaVoices = voices.filter((v) => v.lang.startsWith("ja"));

    // 女声关键词匹配（按优先级排序）
    const femaleKeywords = [
      "女", "Female", "haruka", "kyoko", "sakura",
      "mei", "yui", "himari", "femi", "aqui"
    ];

    // 尝试按关键词找女声
    let femaleVoice = jaVoices.find((v) =>
      femaleKeywords.some((kw) => v.name.toLowerCase().includes(kw.toLowerCase()))
    );

    // 如果没找到，尝试找 Google 日语语音
    if (!femaleVoice) {
      femaleVoice = jaVoices.find((v) =>
        v.name.toLowerCase().includes("google") && v.lang.includes("ja")
      );
    }

    // 最后降级为任意日语语音
    if (!femaleVoice && jaVoices.length > 0) {
      femaleVoice = jaVoices[0];
    }

    if (femaleVoice) {
      utterance.voice = femaleVoice;
    }

    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    setIsPlaying(true);
    window.speechSynthesis.speak(utterance);
  }, [isPlaying]);

  const handleTranslate = useCallback(async () => {
    if (!input.trim()) return;

    setResult(null);

    try {
      const translationResult = await translate(input, direction);
      if (translationResult) {
        setResult({
          ...translationResult,
          direction,
          sourceText: input,
          feedback: null,
        });
      }
    } catch (error) {
      console.error("Translation failed:", error);
    }
  }, [input, direction, translate]);

  const toggleDirection = useCallback(() => {
    setDirection((prev) => (prev === "ja2zh" ? "zh2ja" : "ja2zh"));
    setResult(null);
  }, []);

  const handleFeedback = useCallback(
    async (feedbackType: "good" | "bad") => {
      if (!result) return;

      setResult((prev) =>
        prev ? { ...prev, feedback: feedbackType } : null
      );

      // 点击靠谱时保存到数据库
      if (feedbackType === "good") {
        try {
          await fetch("/api/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              source_text: result.sourceText,
              translated_text: result.translation,
              reading: result.reading,
              direction: result.direction,
            }),
          });
        } catch (error) {
          console.error("保存靠谱记录失败:", error);
        }
      }
    },
    [result]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleTranslate();
      }
    },
    [handleTranslate]
  );

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Direction toggle */}
      <div className="flex items-center justify-center gap-4 py-2">
        <span
          className={`text-sm font-medium transition-colors ${
            direction === "ja2zh" ? "text-neon neon-text" : "text-muted-foreground"
          }`}
        >
          日本語
        </span>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleDirection}
          className="rounded-full border border-neon/30 text-neon hover:bg-neon/10 hover:text-neon"
        >
          <ArrowRightLeft className="h-4 w-4" />
        </Button>
        <span
          className={`text-sm font-medium transition-colors ${
            direction === "zh2ja" ? "text-neon neon-text" : "text-muted-foreground"
          }`}
        >
          中文
        </span>
      </div>

      {/* Input area */}
      <div className="flex-1 flex flex-col gap-3 min-h-0">
        <div className="relative flex-1">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              direction === "ja2zh"
                ? "输入日文，按 Enter 翻译..."
                : "输入中文，按 Enter 翻译..."
            }
            className="h-full resize-none bg-surface border-border/50 text-foreground placeholder:text-muted-foreground/50 focus:border-neon/50 focus:ring-neon/20 text-base"
          />
        </div>

        {/* Translate button */}
        <Button
          onClick={handleTranslate}
          disabled={isTranslating || !input.trim()}
          className="w-full bg-neon/20 border border-neon/40 text-neon hover:bg-neon/30 transition-all neon-glow"
        >
          {isTranslating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              翻译中...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4 mr-2" />
              翻译
            </>
          )}
        </Button>

        {/* Result area */}
        {(result || isTranslating) && (
          <div className="rounded-lg bg-surface border border-neon/20 overflow-hidden">
            <div className="px-4 py-2 bg-neon/10 border-b border-neon/20">
              <span className="text-xs text-neon font-medium">翻译结果</span>
            </div>
            <div className="p-4 space-y-3">
              {isTranslating && !result ? (
                <div className="flex items-center gap-2 text-neon text-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {streamingText ? (
                    <span className="whitespace-pre-wrap">{streamingText}</span>
                  ) : (
                    "正在生成翻译..."
                  )}
                </div>
              ) : result ? (
                <>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">翻译</p>
                    <p className="text-foreground text-base leading-relaxed">
                      {result.translation}
                    </p>
                  </div>
                  {result.reading && (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs text-muted-foreground">读音</p>
                        <button
                          onClick={() => handleSpeak(direction === "ja2zh" ? result.sourceText : result.translation)}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-full border border-neon/30 text-neon hover:bg-neon/10 transition-colors"
                          title={isPlaying ? "停止播放" : "播放日文语音"}
                        >
                          {isPlaying ? (
                            <VolumeX className="h-3 w-3" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                        </button>
                      </div>
                      <p className="text-neon-dim text-sm">{result.reading}</p>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-2 border-t border-border/30">
                    <button
                      onClick={() => handleFeedback("good")}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                        result.feedback === "good"
                          ? "text-green-400 bg-green-400/10"
                          : "text-muted-foreground hover:text-green-400"
                      }`}
                    >
                      <ThumbsUp className="h-3 w-3" /> 靠谱
                    </button>
                    <button
                      onClick={() => handleFeedback("bad")}
                      className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                        result.feedback === "bad"
                          ? "text-red-400 bg-red-400/10"
                          : "text-muted-foreground hover:text-red-400"
                      }`}
                    >
                      <ThumbsDown className="h-3 w-3" /> 不靠谱
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
