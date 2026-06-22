"use client";

import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ThumbsUp,
  ThumbsDown,
  Search,
  Clock,
  ArrowRightLeft,
  Loader2,
  X,
} from "lucide-react";

interface HistoryRecord {
  id: string;
  source_text: string;
  translated_text: string;
  reading: string | null;
  direction: string;
  feedback: string | null;
  created_at: string;
}

interface HistoryResponse {
  data: HistoryRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export function HistoryTab() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [keyword, setKeyword] = useState("");
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<HistoryRecord | null>(null);
  const [showModal, setShowModal] = useState(false);
  const pageSize = 20;

  const fetchHistory = useCallback(
    async (pageNum: number, searchKeyword: string, append = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          pageSize: pageSize.toString(),
        });
        if (searchKeyword) {
          params.set("keyword", searchKeyword);
        }

        const response = await fetch(`/api/history?${params}`);
        const data: HistoryResponse = await response.json();

        if (append) {
          setRecords((prev) => [...prev, ...data.data]);
        } else {
          setRecords(data.data);
        }
        setTotal(data.total);
        setHasMore(data.data.length === pageSize);
      } catch (error) {
        console.error("Failed to fetch history:", error);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    setPage(1);
    fetchHistory(1, keyword);
  }, [keyword, fetchHistory]);

  const loadMore = useCallback(() => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchHistory(nextPage, keyword, true);
  }, [page, keyword, fetchHistory]);

  const handleFeedback = useCallback(
    async (id: string, feedback: "good" | "bad") => {
      try {
        await fetch(`/api/history/${id}/feedback`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ feedback }),
        });
        setRecords((prev) =>
          prev.map((r) =>
            r.id === id ? { ...r, feedback } : r
          )
        );
      } catch (error) {
        console.error("Failed to update feedback:", error);
      }
    },
    []
  );

  const handleRecordClick = (record: HistoryRecord) => {
    setSelectedRecord(record);
    setShowModal(true);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "刚刚";
    if (diffMins < 60) return `${diffMins} 分钟前`;
    if (diffHours < 24) return `${diffHours} 小时前`;
    if (diffDays < 7) return `${diffDays} 天前`;
    return date.toLocaleDateString("zh-CN");
  };

  const truncateText = (text: string, maxLen: number) => {
    return text.length > maxLen ? text.slice(0, maxLen) + "..." : text;
  };

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索翻译记录..."
          className="pl-9 bg-surface border-border/50 focus:border-neon/50 focus:ring-neon/20"
        />
      </div>

      {/* Stats */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          共 {total} 条记录
        </span>
      </div>

      {/* Records list */}
      <ScrollArea className="flex-1">
        <div className="space-y-2 pr-4">
          {records.map((record) => (
            <div
              key={record.id}
              className="rounded-lg bg-surface border border-border/30 p-4 hover:border-neon/20 hover:bg-neon/5 transition-all cursor-pointer"
              onClick={() => handleRecordClick(record)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        record.direction === "ja2zh"
                          ? "bg-blue-500/10 text-blue-400"
                          : "bg-purple-500/10 text-purple-400"
                      }`}
                    >
                      <ArrowRightLeft className="h-2.5 w-2.5" />
                      {record.direction === "ja2zh" ? "日→中" : "中→日"}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatDate(record.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-foreground/80 truncate">
                    {truncateText(record.source_text, 60)}
                  </p>
                  <p className="text-sm text-foreground font-medium">
                    {truncateText(record.translated_text, 60)}
                  </p>
                  {record.reading && (
                    <p className="text-xs text-neon-dim truncate">
                      {truncateText(record.reading, 60)}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFeedback(record.id, "good");
                    }}
                    className={`p-1 rounded transition-colors ${
                      record.feedback === "good"
                        ? "text-green-400 bg-green-400/10"
                        : "text-muted-foreground/50 hover:text-green-400"
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFeedback(record.id, "bad");
                    }}
                    className={`p-1 rounded transition-colors ${
                      record.feedback === "bad"
                        ? "text-red-400 bg-red-400/10"
                        : "text-muted-foreground/50 hover:text-red-400"
                    }`}
                  >
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin mr-2" />
              加载中...
            </div>
          )}

          {!loading && records.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Clock className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm">暂无翻译记录</p>
              <p className="text-xs mt-1">开始翻译后，记录将自动保存</p>
            </div>
          )}

          {!loading && hasMore && records.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={loadMore}
              className="w-full text-muted-foreground hover:text-neon"
            >
              加载更多
            </Button>
          )}
        </div>
      </ScrollArea>

      {/* Modal */}
      {showModal && selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          />

          {/* Modal content */}
          <div className="relative w-full max-w-lg bg-background border border-border/50 rounded-xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border/50 bg-surface">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded font-medium ${
                    selectedRecord.direction === "ja2zh"
                      ? "bg-blue-500/10 text-blue-400"
                      : "bg-purple-500/10 text-purple-400"
                  }`}
                >
                  <ArrowRightLeft className="h-3 w-3" />
                  {selectedRecord.direction === "ja2zh" ? "日→中" : "中→日"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatDate(selectedRecord.created_at)}
                </span>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded hover:bg-muted transition-colors"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Source text (left) */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-medium ${
                        selectedRecord.direction === "ja2zh"
                          ? "text-blue-400"
                          : "text-purple-400"
                      }`}
                    >
                      {selectedRecord.direction === "ja2zh" ? "日文原文" : "中文原文"}
                    </span>
                  </div>
                  <div className="p-4 bg-surface rounded-lg min-h-[120px]">
                    <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">
                      {selectedRecord.source_text}
                    </p>
                  </div>
                </div>

                {/* Translated text (right) */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-xs font-medium ${
                        selectedRecord.direction === "ja2zh"
                          ? "text-purple-400"
                          : "text-blue-400"
                      }`}
                    >
                      {selectedRecord.direction === "ja2zh" ? "中文翻译" : "日文翻译"}
                    </span>
                  </div>
                  <div className="p-4 bg-neon/5 border border-neon/20 rounded-lg min-h-[120px]">
                    <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">
                      {selectedRecord.translated_text}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reading (if available) */}
              {selectedRecord.reading && (
                <div className="mt-4 space-y-2">
                  <span className="text-xs font-medium text-neon">读音</span>
                  <div className="p-3 bg-neon/5 rounded-lg">
                    <p className="text-neon-dim text-sm">{selectedRecord.reading}</p>
                  </div>
                </div>
              )}

              {/* Feedback buttons */}
              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-border/30">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFeedback(selectedRecord.id, "bad");
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors ${
                    selectedRecord.feedback === "bad"
                      ? "text-red-400 bg-red-400/10"
                      : "text-muted-foreground hover:text-red-400"
                  }`}
                >
                  <ThumbsDown className="h-4 w-4" />
                  不靠谱
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFeedback(selectedRecord.id, "good");
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors ${
                    selectedRecord.feedback === "good"
                      ? "text-green-400 bg-green-400/10"
                      : "text-muted-foreground hover:text-green-400"
                  }`}
                >
                  <ThumbsUp className="h-4 w-4" />
                  靠谱
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
