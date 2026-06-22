"use client";

import { GlowingEffectDemo } from "@/components/demo/glowing-effect-demo";
import { Languages, Zap } from "lucide-react";

export default function Home() {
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
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8">
        <GlowingEffectDemo />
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
