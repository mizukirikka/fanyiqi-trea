"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SelectionTranslator } from "@/components/translator/selection-translator";
import { QuickTranslator } from "@/components/translator/quick-translator";
import { HistoryTab } from "@/components/translator/history-tab";
import { Languages, Zap, BookOpen, Clock } from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState("selection");

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 bg-surface/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Languages className="h-7 w-7 text-neon" />
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-neon rounded-full animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground tracking-tight">
                和訳
              </h1>
              <p className="text-[10px] text-neon-dim tracking-widest uppercase">
                Immersive Japanese Translator
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
            <Zap className="h-3 w-3 text-neon" />
            <span>Powered by LLM</span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex flex-col h-full"
        >
          <TabsList className="w-full grid grid-cols-3 bg-surface-light border border-border/50 rounded-lg h-11">
            <TabsTrigger
              value="selection"
              className="data-[state=active]:bg-neon/15 data-[state=active]:text-neon data-[state=active]:shadow-none rounded-md transition-all flex items-center gap-1.5 text-sm"
            >
              <BookOpen className="h-3.5 w-3.5" />
              划选翻译
            </TabsTrigger>
            <TabsTrigger
              value="quick"
              className="data-[state=active]:bg-neon/15 data-[state=active]:text-neon data-[state=active]:shadow-none rounded-md transition-all flex items-center gap-1.5 text-sm"
            >
              <Zap className="h-3.5 w-3.5" />
              快速翻译
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="data-[state=active]:bg-neon/15 data-[state=active]:text-neon data-[state=active]:shadow-none rounded-md transition-all flex items-center gap-1.5 text-sm"
            >
              <Clock className="h-3.5 w-3.5" />
              历史记录
            </TabsTrigger>
          </TabsList>

          <div className="mt-4 flex-1" style={{ minHeight: "calc(100vh - 180px)" }}>
            <TabsContent value="selection" className="h-full m-0">
              <SelectionTranslator />
            </TabsContent>
            <TabsContent value="quick" className="h-full m-0">
              <QuickTranslator />
            </TabsContent>
            <TabsContent value="history" className="h-full m-0">
              <HistoryTab />
            </TabsContent>
          </div>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/30 py-3">
        <div className="max-w-4xl mx-auto px-4 text-center text-[10px] text-muted-foreground/50">
          划选即译 · 假名注音 · 中日双向
        </div>
      </footer>
    </div>
  );
}
