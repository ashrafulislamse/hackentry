import type { ReactNode } from "react";

const tones = {
  gold: "border-accent/25 bg-accent-dim text-accent",
  success: "border-success/25 bg-success/10 text-success",
  warn: "border-warn/25 bg-warn/10 text-warn",
  danger: "border-danger/25 bg-danger/10 text-danger",
  idle: "border-line bg-surface-2 text-ink-3",
} as const;

export type Tone = keyof typeof tones;

export function StatusBadge({
  tone = "idle",
  live = false,
  children,
}: {
  tone?: Tone;
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${tones[tone]}`}
    >
      {live && <span className="size-1.5 rounded-full bg-current animate-pulse-dot" />}
      {children}
    </span>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded-input border border-line-strong bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-ink-2">
      {children}
    </kbd>
  );
}
