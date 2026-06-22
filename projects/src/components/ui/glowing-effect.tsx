"use client";

import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

interface GlowingEffectProps {
  spread?: number;
  glow?: boolean;
  disabled?: boolean;
  proximity?: number;
  inactiveZone?: number;
  borderWidth?: number;
}

export function GlowingEffect({
  spread = 40,
  glow = true,
  disabled = false,
  proximity = 64,
  inactiveZone = 0.01,
  borderWidth = 3,
}: GlowingEffectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setPosition({ x, y });
    };

    const handleMouseEnter = () => setIsHovered(true);
    const handleMouseLeave = () => setIsHovered(false);

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
    >
      <div
        className={cn(
          "absolute inset-0 rounded-[inherit] transition-opacity duration-300",
          isHovered ? "opacity-100" : "opacity-0"
        )}
        style={{
          background: glow
            ? `radial-gradient(${spread}px circle at ${position.x}px ${position.y}px, hsl(var(--neon) / 0.15), transparent 80%)`
            : "transparent",
        }}
      />
      <div
        className="absolute inset-0 rounded-[inherit]"
        style={{
          maskImage: `linear-gradient(#fff 0 0) content-content, linear-gradient(#fff 0 0)`,
          WebkitMaskImage: `linear-gradient(#fff 0 0) content-content, linear-gradient(#fff 0 0)`,
          maskComposite: "exclude",
          WebkitMaskComposite: "xor",
          padding: `${borderWidth}px`,
        }}
      >
        <div
          className={cn(
            "absolute inset-0 rounded-[inherit] transition-opacity duration-300",
            isHovered ? "opacity-100" : "opacity-0"
          )}
          style={{
            background: `radial-gradient(${spread * 2}px circle at ${position.x}px ${position.y}px, hsl(var(--neon) / 0.4), transparent 80%)`,
          }}
        />
      </div>
    </div>
  );
}
