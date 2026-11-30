"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Lock } from "lucide-react";
import { FORM_FIELDS, STATS, type FakePage } from "@/lib/mission";

/* Renders the agent's live VM screen. In the demo these are scripted
   pages; with Coasty wired up, replace <FakePageView/> with an <img>
   fed by getRun().screenshot_url. */

function SearchView({ page }: { page: Extract<FakePage, { kind: "search" }> }) {
  const results = [
    { name: "Global AI Hack", meta: "$12K prizes · closes Sep 12" },
    { name: "Hack North", meta: "$8K prizes · closes Sep 20" },
    { name: "Hack West", meta: "$15K prizes · closes Sep 30" },
    { name: "DevCup ’26", meta: "$20K prizes · closes Oct 3" },
  ];
  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="micro-label">devpost — hackathon search</div>
      <div className="flex items-center gap-2 rounded-input border border-line-strong bg-surface-2 px-3 py-2">
        <span className="font-mono text-xs text-ink-1">ai</span>
        <span className="h-3.5 w-px bg-accent animate-caret" />
        <span className="ml-auto font-mono text-[10px] text-ink-3">4 results</span>
      </div>
      <div className="flex flex-col gap-1.5">
        {results.map((r, i) => (
          <div
            key={r.name}
            className={`rounded-card border px-3 py-2.5 transition-colors ${
              i === page.highlight
                ? "border-accent/30 border-l-2 border-l-accent bg-accent-dim"
                : "border-line bg-surface-1"
            }`}
          >
            <div className="flex items-baseline justify-between">
              <span className="text-[13px] font-semibold text-ink-1">{r.name}</span>
              {i === page.highlight && (
                <span className="font-mono text-[10px] text-accent">opening…</span>
              )}
            </div>
            <div className="font-mono text-[10.5px] text-ink-3">{r.meta}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RulesView({ page }: { page: Extract<FakePage, { kind: "rules" }> }) {
  return (
    <div className="relative flex h-full flex-col p-4">
      <div className="micro-label">{page.site} — rules</div>
      <div className="mt-2 space-y-2.5 rounded-card border border-line bg-surface-1 p-4">
        <div className="text-xs leading-5 text-ink-2">1. Submissions must be original work created during the event.</div>
        <div
          className={`rounded-input px-2 py-1 text-xs font-semibold leading-5 ${
            page.skip ? "bg-warn/10 text-warn" : "bg-success/10 text-success"
          }`}
        >
          {page.line}
        </div>
        <div className="text-xs leading-5 text-ink-2">3. All code must be written during the event window.</div>
      </div>
      <span
        className={`absolute right-6 top-16 -rotate-12 rounded-input border-2 px-2.5 py-1 font-mono text-[11px] font-semibold tracking-[0.12em] ${
          page.skip ? "border-warn/60 text-warn" : "border-success/60 text-success"
        }`}
      >
        {page.skip ? "SKIPPED" : "ELIGIBLE"}
      </span>
    </div>
  );
}

function FormView({ page }: { page: Extract<FakePage, { kind: "form" }> }) {
  const lastPage = page.pageNum === page.pageCount;
  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex items-baseline justify-between">
        <div className="micro-label">{page.site} — registration</div>
        <div className="font-mono text-[10px] text-ink-3">
          page {page.pageNum}/{page.pageCount}
        </div>
      </div>

      {!lastPage || page.pageCount === 1 ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {FORM_FIELDS.map((f, i) => {
            const filled = page.fill > i;
            const active = page.fill === i && !page.captcha;
            return (
              <div key={f.label} className="rounded-input border border-line bg-surface-1 px-2.5 py-2">
                <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">{f.label}</div>
                <div className={`mt-0.5 flex items-center text-[12px] ${filled ? "text-ink-1" : "text-ink-3"}`}>
                  {filled ? f.value : "—"}
                  {active && <span className="ml-0.5 h-3 w-px bg-accent animate-caret" />}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="rounded-input border border-line bg-surface-1 px-2.5 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">Team size</div>
            <div className="mt-1 flex gap-1.5">
              {["Solo", "2–4", "5+"].map((t) => (
                <span
                  key={t}
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                    t === "Solo" ? "border-accent/40 bg-accent-dim text-ink-1" : "border-line text-ink-3"
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
          <div className="rounded-input border border-line bg-surface-1 px-2.5 py-2">
            <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">Project intent</div>
            <div className="mt-0.5 text-[12px] leading-4 text-ink-1">
              An AI agent that triages support tickets end-to-end…
            </div>
          </div>
        </div>
      )}

      <div className="mt-2.5">
        {page.resume === "idle" && (
          <div className="flex items-center justify-center rounded-input border border-dashed border-line-strong px-3 py-2 font-mono text-[10.5px] text-ink-3">
            Upload CV (PDF) — max 5 MB
          </div>
        )}
        {page.resume === "uploading" && (
          <div className="rounded-input border border-line bg-surface-1 px-3 py-2">
            <div className="flex justify-between font-mono text-[10.5px] text-ink-2">
              <span>resume.pdf</span>
              <span className="text-accent">68%</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full w-2/3 animate-shimmer rounded-full"
                style={{
                  backgroundSize: "200% 100%",
                  backgroundImage:
                    "linear-gradient(90deg, rgb(201 169 97) 25%, rgb(237 233 224 / 0.75) 50%, rgb(201 169 97) 75%)",
                }}
              />
            </div>
          </div>
        )}
        {page.resume === "done" && (
          <div className="flex items-center gap-1.5 rounded-input border border-success/25 bg-success/10 px-3 py-1.5 font-mono text-[10.5px] text-success">
            <Check className="size-3" strokeWidth={3} /> resume.pdf · 184 KB
          </div>
        )}
      </div>

      {page.captcha && (
        <div className="mt-2.5 flex items-center gap-3 rounded-card border border-warn/40 bg-[#f7f5f0] p-2.5 shadow-[0_0_0_3px_rgb(224_136_78/0.15)]">
          <span className="size-5 rounded-[4px] border-2 border-[#b8b2a4] bg-white" />
          <span className="text-[12px] text-[#3d3a33]">I&apos;m not a robot</span>
          <span className="ml-auto flex flex-col items-end gap-0.5">
            <span className="flex gap-1">
              <i className="size-1.5 rounded-full bg-accent" />
              <i className="size-1.5 rounded-full bg-warn" />
              <i className="size-1.5 rounded-full bg-info" />
            </span>
            <span className="font-mono text-[7px] tracking-wide text-[#8a8478]">CAPTCHA</span>
          </span>
        </div>
      )}

      <div className="mt-auto pt-2.5">
        {!lastPage ? (
          <div className="flex justify-end">
            <span className="rounded-btn border border-line-strong bg-surface-2 px-4 py-1.5 text-[12px] font-semibold text-ink-2">
              Next →
            </span>
          </div>
        ) : (
          <div
            className={`flex items-center justify-center gap-2 rounded-btn py-2 text-[12px] font-semibold transition-colors ${
              page.submitting ? "bg-accent text-on-accent" : "border border-line-strong bg-surface-2 text-ink-3"
            }`}
          >
            {page.submitting ? (
              <>
                <span className="size-3 rounded-full border-2 border-on-accent/60 border-t-transparent animate-spin-slow" />
                Submitting…
              </>
            ) : (
              "Submit registration"
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function DoneView({ page }: { page: Extract<FakePage, { kind: "done" }> }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="flex size-12 items-center justify-center rounded-full border-2 border-success/50 bg-success/10">
        <Check className="size-6 text-success" strokeWidth={3} />
      </span>
      <div>
        <div className="font-display text-[17px] font-semibold text-ink-1">Registration confirmed</div>
        <div className="mt-1 font-mono text-[11px] text-ink-3">
          {page.site} · ref {page.ref}
        </div>
      </div>
      <div className="rounded-card border border-line bg-surface-1 px-3 py-2 font-mono text-[10.5px] text-ink-2">
        confirmation email sent to ashraf@hackentry.dev
      </div>
    </div>
  );
}

function ReportView() {
  return (
    <div className="flex h-full flex-col p-4">
      <div className="micro-label">mission #47 — report</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[
          { v: "4", l: "applied", c: "text-success" },
          { v: "2", l: "skipped", c: "text-warn" },
          { v: "95m", l: "saved", c: "text-accent" },
        ].map((s) => (
          <div key={s.l} className="rounded-card border border-line bg-surface-1 px-3 py-2.5 text-center">
            <div className={`font-display text-lg font-bold ${s.c}`}>{s.v}</div>
            <div className="font-mono text-[9px] uppercase tracking-[0.08em] text-ink-3">{s.l}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {STATS.applied.map((a) => (
          <div
            key={a.ref}
            className="flex items-center justify-between rounded-input border border-line bg-surface-1 px-2.5 py-1.5"
          >
            <span className="text-[11.5px] text-ink-1">{a.name}</span>
            <span className="flex items-center gap-1 font-mono text-[10px] text-success">
              <Check className="size-2.5" strokeWidth={3.5} />
              {a.ref}
            </span>
          </div>
        ))}
        {STATS.skipped.map((s) => (
          <div
            key={s.name}
            className="flex items-center justify-between rounded-input border border-line bg-surface-1 px-2.5 py-1.5"
          >
            <span className="text-[11.5px] text-ink-2">{s.name}</span>
            <span className="font-mono text-[10px] italic text-warn">{s.reason}</span>
          </div>
        ))}
      </div>
      <div className="mt-auto flex gap-2 pt-3">
        <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-ink-2">
          report.pdf
        </span>
        <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[10px] text-ink-2">
          4 × .ics invites
        </span>
      </div>
    </div>
  );
}

function FakePageView({ page }: { page: FakePage }) {
  switch (page.kind) {
    case "search":
      return <SearchView page={page} />;
    case "rules":
      return <RulesView page={page} />;
    case "form":
      return <FormView page={page} />;
    case "done":
      return <DoneView page={page} />;
    case "report":
      return <ReportView />;
  }
}

export function BrowserPane({
  page,
  action,
  live = false,
}: {
  page: FakePage;
  action?: string;
  live?: boolean;
}) {
  const key = JSON.stringify(page);
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-line bg-surface-1">
      <div className="flex items-center gap-2 border-b border-line bg-surface-2/80 px-3 py-2">
        <span className="flex gap-1.5">
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        <span className="ml-2 flex min-w-0 flex-1 items-center gap-1.5 rounded-input border border-line bg-canvas px-2.5 py-1">
          <Lock className="size-2.5 shrink-0 text-success" />
          <span className="truncate font-mono text-[11px] text-ink-2">{page.url}</span>
        </span>
        {live && (
          <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-accent">
            <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" />
            live vm
          </span>
        )}
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-canvas">
        <AnimatePresence mode="wait">
          <motion.div
            key={key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-0 overflow-hidden"
          >
            <FakePageView page={page} />
          </motion.div>
        </AnimatePresence>

        {live && (
          <span
            key={`${key}-scan`}
            className="pointer-events-none absolute inset-x-0 h-14 animate-[scan_0.6s_linear_forwards] bg-gradient-to-b from-transparent via-ink-1/5 to-transparent"
            style={{ top: "-14%" }}
          />
        )}

        {action && (
          <div className="absolute bottom-3 left-3 flex max-w-[85%] items-center gap-2 rounded-btn border border-line border-l-2 border-l-accent bg-surface-3/95 px-3 py-1.5">
            <span className="size-2.5 shrink-0 rounded-full border border-accent border-t-transparent animate-spin-slow" />
            <span className="truncate font-mono text-[11px] text-ink-1">{action}</span>
          </div>
        )}
      </div>
    </div>
  );
}

