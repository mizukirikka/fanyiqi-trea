"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Languages, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FunctionPageLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function FunctionPageLayout({ title, subtitle, children }: FunctionPageLayoutProps) {
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 bg-surface/50 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/")}
              className="mr-2 hover:bg-neon/10 hover:text-neon"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="relative">
              <Languages className="h-7 w-7 text-neon" />
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-neon rounded-full animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground tracking-tight">
                {title}
              </h1>
              <p className="text-[10px] text-neon-dim tracking-widest uppercase">
                {subtitle}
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
        {children}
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
