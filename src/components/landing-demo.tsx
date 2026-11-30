"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/* Self-contained looping mini-demo: the product demonstrating itself
   on the landing page. Pure CSS/JS animation — no API needed. */

const FIELDS = ["Full name", "Email", "Primary track"];
const VALUES = ["Ashraf Rahman", "ashraf@hackentry.dev", "AI agents"];

export function LandingDemo() {
  /* 0 empty · 1–3 filling · 4 submitting · 5 done · 6 reset */
  const [step, setStep] = useState(0);

  useEffect(() => {
    const delay = step === 5 ? 2600 : step === 6 ? 700 : step === 4 ? 1500 : 1100;
    const t = setTimeout(() => setStep((s) => (s >= 6 ? 0 : s + 1)), delay);
    return () => clearTimeout(t);
  }, [step]);

  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-10 rounded-full bg-accent/10 blur-3xl" />

      <div className="relative overflow-hidden rounded-panel border border-line bg-surface-1 shadow-floating">
        <div className="flex items-center gap-2 border-b border-line bg-surface-2/80 px-3 py-2">
          <span className="flex gap-1.5">
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
            <span className="size-2 rounded-full bg-line-strong" />
          </span>
          <span className="ml-2 flex min-w-0 flex-1 items-center rounded-input border border-line bg-canvas px-2.5 py-1">
            <span className="truncate font-mono text-[10.5px] text-ink-2">
              devpost.com/hackathons?search=AI
            </span>
          </span>
        </div>

        <div className="space-y-2.5 p-4">
          <div className="flex items-baseline justify-between">
            <span className="micro-label">registration</span>
            <span className="font-mono text-[10px] text-ink-3">page 1/2</span>
          </div>

          {FIELDS.map((f, i) => {
            const filled = step >= i + 1;
            const active = step === i + 1;
            return (
              <div key={f} className="rounded-input border border-line bg-canvas px-2.5 py-2">
                <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">{f}</div>
                <div
                  className={`mt-0.5 flex items-center text-[12px] transition-colors ${
                    filled ? "text-ink-1" : "text-ink-3"
                  }`}
                >
                  {filled ? VALUES[i] : "—"}
                  {active && <span className="ml-0.5 h-3 w-px bg-accent animate-caret" />}
                </div>
              </div>
            );
          })}

          <div
            className={`mt-1 flex items-center justify-center gap-2 rounded-btn py-2 text-[12px] font-semibold transition-colors duration-300 ${
              step >= 4 ? "bg-accent text-on-accent" : "border border-line-strong bg-surface-2 text-ink-3"
            }`}
          >
            {step < 4 ? (
              "Submit registration"
            ) : step === 4 ? (
              <>
                <span className="size-3 rounded-full border-2 border-on-accent/60 border-t-transparent animate-spin-slow" />
                Submitting…
              </>
            ) : (
              <>
                <Check className="size-3.5" strokeWidth={3} />
                Registered — ref #GH-2481
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 px-1">
        <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" />
        <span className="font-mono text-[11px] italic text-ink-3">
          live — hackentry/hackathon-hunter · run #47
        </span>
      </div>
    </div>
  );
}
