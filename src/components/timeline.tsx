"use client";

import { useEffect, useRef } from "react";
import { Check, TriangleAlert } from "lucide-react";
import type { TimelineItem } from "@/lib/mission";

const kindColor: Record<string, string> = {
  navigate: "text-info",
  read: "text-info",
  action: "text-ink-2",
  upload: "text-info",
  decide: "text-warn",
  wait: "text-warn",
  verify: "text-success",
};

function Node({ status }: { status: TimelineItem["status"] }) {
  if (status === "active") {
    return (
      <span className="mt-1 size-2 rounded-full bg-accent shadow-[0_0_10px_rgb(201_169_97/0.6)] animate-pulse-dot" />
    );
  }
  if (status === "done") return <Check className="mt-0.5 size-3 text-success" strokeWidth={3} />;
  if (status === "warn") return <TriangleAlert className="mt-0.5 size-3 text-warn" />;
  return <span className="mt-1 size-2 rounded-full border border-ink-3/50" />;
}

export function Timeline({
  items,
  onSelect,
  className,
}: {
  items: TimelineItem[];
  onSelect?: (i: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  /* auto-follow the latest entry — unless the user scrolled up */
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 140) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    }
  }, [items]);

  const doneCount = items.filter((i) => i.status !== "pending").length;

  return (
    <div className={`flex min-h-0 flex-col rounded-panel border border-line bg-surface-1 ${className ?? ""}`}>
      <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
        <span className="micro-label">reasoning</span>
        <span className="font-mono text-[10px] text-ink-3">
          {doneCount}/{items.length} steps
        </span>
      </div>
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="relative space-y-1.5">
          <span className="absolute bottom-3 left-[21px] top-3 w-px bg-line" />
          {items.map((item, i) => {
            const active = item.status === "active";
            const pending = item.status === "pending";
            const Tag = onSelect ? "button" : "div";
            return (
              <Tag
                key={`${item.time}-${i}`}
                onClick={onSelect ? () => onSelect(i) : undefined}
                className={`relative flex w-full gap-3 rounded-card border px-3 py-2 text-left transition-colors ${
                  active ? "border-accent/25 bg-accent-dim" : "border-transparent"
                } ${pending ? "opacity-40" : ""} ${
                  onSelect ? "cursor-pointer hover:border-line-strong hover:bg-surface-2" : ""
                }`}
              >
                <span className="relative z-10 flex w-5 shrink-0 justify-center pt-0.5">
                  <Node status={item.status} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="shrink-0 font-mono text-[10px] text-ink-3">{item.time}</span>
                    <span
                      className={`shrink-0 font-mono text-[9px] uppercase tracking-[0.08em] ${kindColor[item.kind]}`}
                    >
                      {item.kind}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-ink-1">{item.label}</span>
                  {item.reasoning && <span className="reasoning mt-0.5 block">{item.reasoning}</span>}
                </span>
              </Tag>
            );
          })}
        </div>
      </div>
    </div>
  );
}
