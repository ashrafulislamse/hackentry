"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Eye,
  FileText,
  Globe,
  Loader,
  MousePointer,
  Search,
  Shield,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { CoastyTimelineEntry } from "@/lib/use-coasty";

type StepKind = "navigate" | "read" | "search" | "click" | "type" | "verify" | "wait" | "report" | "submit" | "skip" | "other";

function classifyStep(label: string): StepKind {
  const l = label.toLowerCase();
  if (l.includes("skip") || l.includes("not eligible") || l.includes("ineligible")) return "skip";
  if (l.includes("verify") || l.includes("confirm") || l.includes("complete") || l.includes("success")) return "verify";
  if (l.includes("submit") || l.includes("register") || l.includes("join") || l.includes("apply")) return "submit";
  if (l.includes("report") || l.includes("compile") || l.includes("summary")) return "report";
  if (l.includes("wait") || l.includes("idle") || l.includes("pause") || l.includes("loading")) return "wait";
  if (l.includes("read") || l.includes("scan") || l.includes("analyze") || l.includes("eligibility")) return "read";
  if (l.includes("search")) return "search";
  if (l.includes("click") || l.includes("fill") || l.includes("enter") || l.includes("select")) {
    if (l.includes("type") || l.includes("fill") || l.includes("enter")) return "type";
    return "click";
  }
  if (l.includes("navigate") || l.includes("open") || l.includes("go to") || l.includes("url")) return "navigate";
  if (l.includes("captcha") || l.includes("human") || l.includes("approval")) return "wait";
  return "other";
}

function stepIcon(kind: StepKind): LucideIcon {
  switch (kind) {
    case "navigate": return ArrowRight;
    case "read": return Eye;
    case "click": return MousePointer;
    case "type": return Zap;
    case "verify": return Check;
    case "wait": return Clock;
    case "report": return FileText;
    case "submit": return Shield;
    case "skip": return Search;
    case "search": return Search;
    default: return Loader;
  }
}

function stepTone(kind: StepKind, isActive: boolean): string {
  if (isActive) return "text-ink-1";
  switch (kind) {
    case "verify": return "text-success";
    case "skip": return "text-warn";
    case "submit": return "text-ink-1";
    case "wait": return "text-warn";
    default: return "text-ink-3";
  }
}

export function RealTimeline({
  items,
  className,
}: {
  items: CoastyTimelineEntry[];
  className?: string;
}) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set());

  // Newest-first: the latest reasoning is always visible at the top, older
  // steps fall below. No forced scrolling, no fighting the user.
  const ordered = [...items].reverse();
  const latestOriginalIndex = items.length - 1;

  const toggleExpand = (i: number) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  };

  return (
    <div className={`flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface-1 ${className}`}>
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-ink-1 animate-pulse-dot" />
          <span className="micro-label">agent reasoning</span>
        </div>
        <span className="font-mono text-[10px] text-ink-3">
          {items.length > 0 ? `${items.length} steps` : "connecting"}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <span className="size-6 rounded-full border-2 border-ink-1 border-t-transparent animate-spin-slow" />
              <span className="font-mono text-[11px] text-ink-3">waiting for first step…</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col py-2">
            {ordered.map((item, reverseI) => {
              const originalIndex = items.length - 1 - reverseI;
              const isActive = originalIndex === latestOriginalIndex;
              const kind = classifyStep(item.label);
              const Icon = stepIcon(kind);
              const tone = stepTone(kind, isActive);
              const isExpanded = expanded.has(originalIndex) || isActive || kind === "verify" || kind === "skip";

              return (
                <motion.div
                  key={`${item.step}-${originalIndex}`}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: isActive ? 0.05 : 0 }}
                  onClick={() => !isActive && toggleExpand(originalIndex)}
                  className={`group relative flex gap-3 px-4 py-2.5 transition-colors ${
                    isActive ? "bg-surface-2/70" : "hover:bg-surface-2/40 cursor-pointer"
                  }`}
                >
                  {/* Step number */}
                  <span className="mt-0.5 w-5 shrink-0 text-right font-mono text-[9px] text-ink-3 tabular-nums">
                    {item.step}
                  </span>

                  {/* Icon */}
                  <span className={`mt-0.5 shrink-0 ${tone}`}>
                    <Icon className={`size-3.5 ${isActive ? "text-ink-1" : ""}`} />
                  </span>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className={`text-[12.5px] leading-5 ${isActive ? "text-ink-1 font-medium" : "text-ink-2"}`}>
                      {item.label}
                    </div>
                    {isExpanded && item.reasoning && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="mt-1.5 font-mono text-[11px] leading-5 text-ink-3/80"
                      >
                        {item.reasoning}
                      </motion.p>
                    )}
                    {isExpanded && item.action && (
                      <p className="mt-1.5 font-mono text-[10px] text-ink-3/70">
                        <span className="text-ink-2">→</span> {item.action}
                      </p>
                    )}
                  </div>

                  {/* Active dot */}
                  {isActive && (
                    <span className="absolute right-3 top-3.5 size-1.5 rounded-full bg-ink-1 animate-pulse-dot" />
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-line px-4 py-2">
        <span className="font-mono text-[10px] text-ink-3">
          {items.length > 0
            ? `${items.length} steps streamed · live`
            : "connecting to coasty vm…"}
        </span>
      </div>
    </div>
  );
}
