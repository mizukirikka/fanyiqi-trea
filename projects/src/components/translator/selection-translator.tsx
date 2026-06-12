"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useTranslation } from "./use-translation";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  MousePointerClick,
  Hand,
  Type,
  Maximize2,
  Minimize2,
  X,
  ThumbsUp,
  ThumbsDown,
  Loader2,
} from "lucide-react";

interface BubbleState {
  visible: boolean;
  x: number;
  y: number;
  translation: string;
  reading: string;
  expanded: boolean;
  recordId: string | null;
  feedback: "good" | "bad" | null;
}

export function SelectionTranslator() {
  const [content, setContent] = useState("");
  const [autoTrigger, setAutoTrigger] = useState(true);
  const [preciseMode, setPreciseMode] = useState(false);
  const [bubble, setBubble] = useState<BubbleState>({
    visible: false,
    x: 0,
    y: 0,
    translation: "",
    reading: "",
    expanded: false,
    recordId: null,
    feedback: null,
  });
  const { translate, isTranslating, streamingText, abort } = useTranslation();
  const readingAreaRef = useRef<HTMLDivElement>(null);
  const bubbleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [selectedText, setSelectedText] = useState("");

  const handleSelectionChange = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      return;
    }

    const text = selection.toString().trim();

    // Check if selection is within reading area
    const readingArea = readingAreaRef.current;
    if (!readingArea) return;

    const range = selection.getRangeAt(0);
    if (!readingArea.contains(range.commonAncestorContainer)) return;

    setSelectedText(text);

    if (autoTrigger) {
      // Get position for bubble
      const rect = range.getBoundingClientRect();
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;

      const bubbleX = rect.left + scrollX + rect.width / 2;
      const bubbleY = rect.bottom + scrollY + 8;

      setBubble((prev) => ({
        ...prev,
        visible: true,
        x: bubbleX,
        y: bubbleY,
        translation: "",
        reading: "",
        expanded: false,
        recordId: null,
        feedback: null,
      }));

      // Determine direction: if text contains Japanese characters, translate to Chinese
      const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF\u4e00-\u9faf]/.test(
        text
      );
      const direction = hasJapanese ? "ja2zh" : "zh2ja";

      translate(text, direction, (streamed) => {
        try {
          const parsed = JSON.parse(streamed);
          setBubble((prev) => ({
            ...prev,
            translation: parsed.translation || streamed,
            reading: parsed.reading || "",
          }));
        } catch {
          setBubble((prev) => ({
            ...prev,
            translation: streamed,
            reading: "",
          }));
        }
      });
    }
  }, [autoTrigger, translate]);

  const handleManualTranslate = useCallback(() => {
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    const text = selection.toString().trim();
    if (!text) return;

    setSelectedText(text);

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const bubbleX = rect.left + scrollX + rect.width / 2;
    const bubbleY = rect.bottom + scrollY + 8;

    setBubble((prev) => ({
      ...prev,
      visible: true,
      x: bubbleX,
      y: bubbleY,
      translation: "",
      reading: "",
      expanded: false,
      recordId: null,
      feedback: null,
    }));

    const hasJapanese = /[\u3040-\u309F\u30A0-\u30FF]/.test(text);
    const direction = hasJapanese ? "ja2zh" : "zh2ja";

    translate(text, direction, (streamed) => {
      try {
        const parsed = JSON.parse(streamed);
        setBubble((prev) => ({
          ...prev,
          translation: parsed.translation || streamed,
          reading: parsed.reading || "",
        }));
      } catch {
        setBubble((prev) => ({
          ...prev,
          translation: streamed,
          reading: "",
        }));
      }
    });
  }, [translate]);

  const closeBubble = useCallback(() => {
    abort();
    setBubble((prev) => ({
      ...prev,
      visible: false,
      expanded: false,
    }));
  }, [abort]);

  const handleFeedback = useCallback(
    async (feedbackType: "good" | "bad") => {
      setBubble((prev) => ({ ...prev, feedback: feedbackType }));
    },
    []
  );

  // Smart sentence detection: if not in precise mode, expand selection to full sentence
  useEffect(() => {
    if (preciseMode) return;

    const handleMouseUp = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.toString().trim())
        return;

      const readingArea = readingAreaRef.current;
      if (!readingArea) return;

      const range = selection.getRangeAt(0);
      if (!readingArea.contains(range.commonAncestorContainer)) return;

      // Try to expand to full sentence
      const text = selection.toString();
      const containerText =
        range.commonAncestorContainer.textContent || "";

      // Find sentence boundaries (Japanese sentence endings: 。！？)
      const startOffset = range.startOffset;
      const endOffset = range.endOffset;

      let sentenceStart = startOffset;
      let sentenceEnd = endOffset;

      // Look backwards for sentence start
      for (let i = startOffset - 1; i >= 0; i--) {
        const char = containerText[i];
        if (char === "。" || char === "！" || char === "？" || char === "\n") {
          sentenceStart = i + 1;
          break;
        }
        if (i === 0) sentenceStart = 0;
      }

      // Look forwards for sentence end
      for (let i = endOffset; i < containerText.length; i++) {
        const char = containerText[i];
        if (char === "。" || char === "！" || char === "？" || char === "\n") {
          sentenceEnd = i + 1;
          break;
        }
        if (i === containerText.length - 1)
          sentenceEnd = containerText.length;
      }

      // Only expand if it makes sense (not too much text)
      const expandedText = containerText
        .substring(sentenceStart, sentenceEnd)
        .trim();
      if (
        expandedText.length > text.length &&
        expandedText.length < text.length * 5
      ) {
        try {
          const newRange = document.createRange();
          const textNode = range.commonAncestorContainer;
          if (textNode.nodeType === Node.TEXT_NODE) {
            newRange.setStart(textNode, sentenceStart);
            newRange.setEnd(textNode, Math.min(sentenceEnd, textNode.textContent?.length || 0));
            selection.removeAllRanges();
            selection.addRange(newRange);
          }
        } catch {
          // If range manipulation fails, just use original selection
        }
      }
    };

    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [preciseMode]);

  useEffect(() => {
    if (autoTrigger) {
      document.addEventListener("mouseup", handleSelectionChange);
      return () =>
        document.removeEventListener("mouseup", handleSelectionChange);
    }
  }, [autoTrigger, handleSelectionChange]);

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (bubbleTimeoutRef.current) {
        clearTimeout(bubbleTimeoutRef.current);
      }
    };
  }, []);

  const TRUNCATE_LENGTH = 80;

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Controls bar */}
      <div className="flex items-center justify-between px-4 py-3 rounded-lg bg-surface-light border border-border/50">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="auto-trigger"
              checked={autoTrigger}
              onCheckedChange={setAutoTrigger}
            />
            <Label htmlFor="auto-trigger" className="text-sm text-muted-foreground flex items-center gap-1.5 cursor-pointer">
              {autoTrigger ? (
                <MousePointerClick className="h-3.5 w-3.5 text-neon" />
              ) : (
                <Hand className="h-3.5 w-3.5" />
              )}
              {autoTrigger ? "划选即译" : "手动触发"}
            </Label>
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="precise-mode"
              checked={preciseMode}
              onCheckedChange={setPreciseMode}
            />
            <Label htmlFor="precise-mode" className="text-sm text-muted-foreground flex items-center gap-1.5 cursor-pointer">
              <Type className="h-3.5 w-3.5" />
              {preciseMode ? "精确模式" : "整句模式"}
            </Label>
          </div>
        </div>

        {!autoTrigger && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleManualTranslate}
            disabled={isTranslating}
            className="border-neon/30 text-neon hover:bg-neon/10"
          >
            <MousePointerClick className="h-3.5 w-3.5 mr-1.5" />
            翻译选区
          </Button>
        )}
      </div>

      {/* Reading area */}
      <div
        ref={readingAreaRef}
        className="reading-area flex-1 rounded-lg bg-surface border border-border/50 p-6 overflow-auto text-lg leading-relaxed cursor-text min-h-[300px]"
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => {
          setContent((e.target as HTMLDivElement).innerText);
        }}
        data-placeholder="在此粘贴日文内容，划选文本即可翻译..."
        style={{ whiteSpace: "pre-wrap" }}
      />

      {/* Floating bubble */}
      {bubble.visible && (
        <div
          className="fixed z-50 bubble-enter"
          style={{
            left: `${Math.min(bubble.x, window.innerWidth - 320)}px`,
            top: `${bubble.y}px`,
            transform: "translateX(-50%)",
            maxWidth: "320px",
          }}
        >
          <div className="bg-card border border-neon/30 rounded-lg shadow-lg shadow-neon/10 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 bg-neon/10 border-b border-neon/20">
              <span className="text-xs text-neon font-medium">翻译结果</span>
              <button
                onClick={closeBubble}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-3 space-y-2">
              {isTranslating && !bubble.translation ? (
                <div className="flex items-center gap-2 text-neon text-sm">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  翻译中...
                </div>
              ) : (
                <>
                  <p className="text-sm text-foreground">
                    {bubble.expanded
                      ? bubble.translation
                      : bubble.translation.length > TRUNCATE_LENGTH
                        ? bubble.translation.slice(0, TRUNCATE_LENGTH) + "..."
                        : bubble.translation}
                  </p>
                  {bubble.reading && (
                    <p className="text-xs text-neon-dim">
                      {bubble.expanded
                        ? bubble.reading
                        : bubble.reading.length > TRUNCATE_LENGTH
                          ? bubble.reading.slice(0, TRUNCATE_LENGTH) + "..."
                          : bubble.reading}
                    </p>
                  )}
                  {(bubble.translation.length > TRUNCATE_LENGTH ||
                    (bubble.reading &&
                      bubble.reading.length > TRUNCATE_LENGTH)) && (
                    <button
                      onClick={() =>
                        setBubble((prev) => ({
                          ...prev,
                          expanded: !prev.expanded,
                        }))
                      }
                      className="text-xs text-neon hover:text-neon/80 transition-colors flex items-center gap-1"
                    >
                      {bubble.expanded ? (
                        <>
                          <Minimize2 className="h-3 w-3" /> 收起
                        </>
                      ) : (
                        <>
                          <Maximize2 className="h-3 w-3" /> 展开
                        </>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Footer with feedback */}
            {!isTranslating && bubble.translation && (
              <div className="flex items-center gap-2 px-3 py-2 border-t border-border/30">
                <button
                  onClick={() => handleFeedback("good")}
                  className={`p-1 rounded transition-colors ${
                    bubble.feedback === "good"
                      ? "text-green-400 bg-green-400/10"
                      : "text-muted-foreground hover:text-green-400"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleFeedback("bad")}
                  className={`p-1 rounded transition-colors ${
                    bubble.feedback === "bad"
                      ? "text-red-400 bg-red-400/10"
                      : "text-muted-foreground hover:text-red-400"
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
