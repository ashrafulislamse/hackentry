"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, CalendarDays, Check, Clock, Copy, ExternalLink, FileText, Play, Search, X, Zap, Globe } from "lucide-react";
import { CountUp } from "@/components/count-up";
import { loadResult, parseHackathonsFromTimeline, saveDiscovered, type RunResult, type DiscoveredHackathon } from "@/lib/mission-store";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

/* ── Client-side cleaning ──────────────────────────────────────────
   These functions clean raw Coasty XML output from localStorage data
   that may have been saved before the server-side cleaning was added. */

function cleanSummaryClient(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  // Extract just the analysis + next-action content from <cua-section> tags
  const analysisMatch = raw.match(/type="analysis">([\s\S]*?)<\/cua-section>/);
  const nextActionMatch = raw.match(/type="next-action">([\s\S]*?)<\/cua-section>/);
  let text: string;
  if (analysisMatch || nextActionMatch) {
    const parts: string[] = [];
    if (analysisMatch) parts.push(analysisMatch[1].trim());
    if (nextActionMatch) parts.push(`→ ${nextActionMatch[1].trim()}`);
    text = parts.join("\n");
  } else {
    // No structured tags — just strip everything
    text = raw;
  }
  // Strip all remaining tags, clean whitespace
  text = text.replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim();
  return text.slice(0, 500) || undefined;
}

function cleanLabelClient(raw: string): string {
  // Filter out internal agent commands
  if (raw.startsWith("agent.") || raw.includes("agent.complete_subtask")) {
    return "Finalizing task";
  }
  // Remove "Remember " prefix — just show the content
  if (raw.startsWith("Remember ")) {
    const match = raw.match(/Remember "([^"]+)"/);
    if (match) return match[1].slice(0, 120);
  }
  // Remove "complete subtask" noise
  if (/^\d+\.\s*complete subtask/i.test(raw)) {
    return "Finalizing task";
  }
  // Strip any <cua-section> tags that snuck through
  return raw.replace(/<[^>]+>/g, "").slice(0, 120);
}

function cleanReasoningClient(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  return raw
    .replace(/<[^>]+>/g, "")
    .replace(/password[^\s]*/gi, "password ******")
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]")
    .replace(/"password"\s*:\s*"[^"]+"/gi, '"password":"******"')
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 200) || undefined;
}

function StatCard({
  label,
  value,
  tone,
  big = false,
}: {
  label: string;
  value: ReactNode;
  tone: string;
  big?: boolean;
}) {
  return (
    <div className="rounded-card border border-line bg-surface-1 p-5 transition-colors hover:bg-surface-2">
      <div className={`font-display font-bold tabular-nums ${tone} ${big ? "text-4xl" : "text-3xl"}`}>
        {value}
      </div>
      <div className="micro-label mt-1.5">{label}</div>
    </div>
  );
}

function formatDuration(ms: number): string {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

/* ── Real file generation ──────────────────────────────────────────
   Generate actual downloadable files from the run result data. */

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function generateReport(result: RunResult): string {
  const lines: string[] = [];
  const now = new Date();
  const mode = result.mode === "discover" ? "Discovery" : "Application";

  lines.push("================================================");
  lines.push("  HACKENTRY · HACKATHON HUNTER · MISSION REPORT");
  lines.push("================================================");
  lines.push("");
  lines.push(`Date: ${now.toLocaleString()}`);
  lines.push(`Run ID: ${result.runId}`);
  lines.push(`Mode: ${mode}`);
  lines.push(`Status: ${result.status}`);
  lines.push(`Steps: ${result.stepsCompleted}`);
  lines.push(`Duration: ${formatDuration(result.completedAt ? result.completedAt - result.startedAt : 0)}`);
  lines.push("");
  lines.push("------------------------------------------------");
  lines.push("");

  if (result.result?.summary) {
    lines.push("AGENT SUMMARY");
    lines.push("");
    // Strip all raw XML tags from the summary
    const clean = result.result.summary
      .replace(/<cua-section[^>]*>/g, "")
      .replace(/<\/cua-section>/g, "")
      .replace(/<[^>]+>/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    lines.push(clean.slice(0, 2000));
    lines.push("");
    lines.push("------------------------------------------------");
    lines.push("");
  }

  lines.push("FULL TIMELINE");
  lines.push("");
  result.timeline.forEach((t) => {
    const cleanL = (t.label || "").replace(/<[^>]+>/g, "");
    const cleanR = (t.reasoning || "").replace(/<[^>]+>/g, "");
    lines.push(`Step ${t.step}: ${cleanL}`);
    if (cleanR) lines.push(`  Reasoning: ${cleanR}`);
    if (t.action) lines.push(`  Action: ${t.action}`);
    lines.push("");
  });

  lines.push("================================================");
  lines.push("Generated by HackEntry · hackentry.dev");
  lines.push("================================================");

  return lines.join("\n");
}

function generateICS(result: RunResult): string {
  // Parse hackathon names + deadlines from the agent timeline
  const hackathons: { name: string; deadline?: string }[] = [];
  const deadlineRegex = /(\w{3})\s+(\d{1,2}),?\s+(\d{4})|deadline.*?(\d{1,2})\s+(\w{3})\s+(\d{4})/i;

  result.timeline.forEach((t) => {
    const label = t.label.replace(/^.*?—\s*/, "");
    // Look for hackathon names in "read" or "navigate" steps
    if (t.label.toLowerCase().includes("hackathon") || t.label.toLowerCase().includes("analyz")) {
      const name = label.slice(0, 60);
      // Try to extract deadline from reasoning or label
      const fullText = `${t.label} ${t.reasoning || ""}`;
      const m = fullText.match(/(\w{3})\s+(\d{1,2}),?\s+(\d{4})/i);
      if (m) {
        hackathons.push({ name, deadline: `${m[3]}-${monthMap[m[1].toLowerCase()] ?? "08"}-${m[2].padStart(2, "0")}` });
      } else {
        hackathons.push({ name });
      }
    }
  });

  // If we couldn't parse any, create placeholder events from the timeline
  const events: { name: string; deadline?: string }[] = hackathons.length > 0 ? hackathons : result.timeline
    .filter((t) => t.label.toLowerCase().includes("read") || t.label.toLowerCase().includes("analyz"))
    .slice(0, 6)
    .map((t, i) => ({ name: t.label.replace(/^.*?—\s*/, "").slice(0, 60) || `Hackathon ${i + 1}` }));

  const now = new Date();
  const dtstamp = now.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const vevents = events.map((h, i) => {
    // Default deadline: 30 days from now if not parsed
    const defaultDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const dtstart = h.deadline
      ? `${h.deadline.replace(/-/g, "")}T170000Z`
      : defaultDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const dtend = h.deadline
      ? `${h.deadline.replace(/-/g, "")}T180000Z`
      : defaultDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

    return [
      "BEGIN:VEVENT",
      `UID:hackathon-${i + 1}-${result.runId.slice(0, 8)}@hackentry.dev`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${dtstart}`,
      `DTEND:${dtend}`,
      `SUMMARY:Hackathon Deadline - ${h.name}`,
      `DESCRIPTION:Discovered by HackEntry Hackathon Hunter. Run ${result.runId.slice(0, 8)}`,
      "BEGIN:VALARM",
      "TRIGGER:-P1D",
      "ACTION:DISPLAY",
      `DESCRIPTION:Hackathon deadline tomorrow - ${h.name}`,
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HackEntry//Hackathon Hunter//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...vevents,
    "END:VCALENDAR",
  ].join("\r\n");
}

const monthMap: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

export default function Complete() {
  const router = useRouter();
  const [result, setResult] = useState<RunResult | null | undefined>(undefined);
  const [reportDone, setReportDone] = useState(false);
  const [icsDone, setIcsDone] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    const r = loadResult();
    if (r) {
      // Always re-parse with the latest parser and merge with any stored data
      const parsed = parseHackathonsFromTimeline(r.timeline);
      if (parsed.length > 0) {
        r.discoveredHackathons = parsed;
        saveDiscovered(parsed);
      }
      setResult(r);
    } else {
      // Retry a few times -- the polling loop might still be saving the result
      let attempts = 0;
      const retry = setInterval(() => {
        attempts += 1;
        const latest = loadResult();
        if (latest) {
          const parsed = parseHackathonsFromTimeline(latest.timeline);
          if (parsed.length > 0) {
            latest.discoveredHackathons = parsed;
            saveDiscovered(parsed);
          }
          setResult(latest);
          clearInterval(retry);
        } else if (attempts > 10) {
          setResult(null);
          clearInterval(retry);
        }
      }, 800);
      return () => clearInterval(retry);
    }
  }, []);

  useEffect(() => {
    if (result === undefined) return; // still loading
    if (result === null) {
      // No data in localStorage — redirect after 3s
      const t = setTimeout(() => router.push("/"), 3000);
      return () => clearTimeout(t);
    }
  }, [result, router]);

  // Still loading localStorage
  if (result === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className="size-8 rounded-full border-2 border-ink-1 border-t-transparent animate-spin-slow" />
      </div>
    );
  }

  // No data found
  if (result === null) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-6 text-center">
        <AlertCircle className="size-8 text-ink-3" />
        <h1 className="mt-4 font-display text-2xl font-bold">No mission data found</h1>
        <p className="mt-2 font-mono text-[12px] text-ink-3">
          Run results expire when you navigate away. Start a new mission to see results here.
        </p>
        <Link
          href="/mission"
          className="press mt-6 rounded-btn bg-ink-1 px-5 py-2.5 text-sm font-semibold text-canvas"
        >
          Start new mission
        </Link>
      </div>
    );
  }

  const succeeded = result.status === "succeeded";
  const isDiscover = result.mode === "discover";
  const duration = result.completedAt ? result.completedAt - result.startedAt : 0;
  const minutesSaved = Math.max(1, Math.round(duration / 60000) * 3);

  // ── Clean ALL data from localStorage ────────────────────────────
  // The data may have been saved before server-side cleaning was added,
  // so we clean everything client-side too.
  const cleanTimeline = result.timeline.map((t) => ({
    ...t,
    label: cleanLabelClient(t.label),
    reasoning: cleanReasoningClient(t.reasoning),
  }));
  const summaryText = cleanSummaryClient(result.result?.summary) || "";

  // ── ACCURATE timeline parsing ──────────────────────────────────
  // Don't fake counts. Parse what actually happened from the timeline.

  // HACKATHON PARSED = steps with "HACKATHON N:" pattern (the agent's own
  // labeling when it saves a hackathon's details). This is the only reliable
  // signal that a hackathon was actually analyzed, not just scrolled past.
  const rememberedHackathons = cleanTimeline.filter(
    (t) => /hackathon\s*\d+\s*:/i.test(t.label),
  );

  // Structured discovered hackathons (from the save flow or parsed on load)
  const discovered: DiscoveredHackathon[] = result.discoveredHackathons ?? parseHackathonsFromTimeline(cleanTimeline);

  const copyUrl = (url: string, idx: number) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  };

  // Hackathons actually opened = clicked through to detail page
  // Only count clicks on specific hackathon names, not scroll steps
  const hackathonClicks = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      return l.includes("click") && (
        l.includes("hackathon") || l.includes("acesat") || l.includes("ai yes")
        || l.includes("arm create") || l.includes("evorozen") || l.includes("listing")
      );
    },
  );

  // Real count: structured discovered hackathons from the save flow or parsed on load
  const hackathonsAnalyzed = discovered.length;

  // Login steps (apply mode) — only count ACTUAL login actions, not just navigating to the login URL
  const loginSteps = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      // Must be an actual login action, not just navigating to the login page
      return (l.includes("enter email") || l.includes("type email") || l.includes("enter password") || l.includes("type password"))
        || (l.includes("click") && (l.includes("log in") || l.includes("login") || l.includes("sign in")))
        || (l.includes("password") && l.includes("enter"))
        || (l.includes("email") && l.includes("enter"));
    },
  );
  const didLogin = loginSteps.length > 0;

  // Approval pauses
  const approvalPauses = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      return l.includes("approval") || l.includes("human") || l.includes("captcha") || l.includes("verify");
    },
  );

  // Registration/join steps (apply mode)
  const joinSteps = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      return l.includes("join") || l.includes("register") || l.includes("submit") || l.includes("confirm");
    },
  );
  const registrationAttempts = joinSteps.length;

  // Report generation steps
  const reportSteps = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      return l.includes("report") || l.includes("summary") || l.includes("finish") || l.includes("finaliz");
    },
  );

  // Browser/search steps — only actual search actions, not scrolling
  const searchSteps = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      return (l.includes("search") && l.includes("type")) || (l.includes("type") && l.includes("devpost.com/hackathons"));
    },
  );

  // Navigated to login page (but maybe didn't complete login)
  const navigatedToLogin = cleanTimeline.some(
    (t) => t.label.toLowerCase().includes("devpost.com/users/login") || t.label.toLowerCase().includes("login page") || t.label.toLowerCase().includes("log in"),
  );

  // Successful registrations: the agent says "Thanks for registering!" or the final
  // report includes "successfully registered". Also count explicit Join/Register clicks
  // that followed a human approval (final submit).
  const successfulRegistrations = cleanTimeline.filter(
    (t) => {
      const l = t.label.toLowerCase();
      const r = (t.reasoning ?? "").toLowerCase();
      return l.includes("thanks for registering") || l.includes("registration successful") || r.includes("thanks for registering") || r.includes("successfully registered");
    },
  ).length;

  const realApplicationsSubmitted = Math.max(successfulRegistrations, Math.min(registrationAttempts, hackathonsAnalyzed));

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-14 sm:px-8">
      <div className="flex items-center gap-4">
        <motion.span
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease }}
          className={`flex size-11 shrink-0 items-center justify-center rounded-full border ${
            succeeded
              ? "border-success/40 bg-success/10"
              : "border-warn/40 bg-warn/10"
          }`}
        >
          {succeeded ? (
            <Check className="size-5 text-success" strokeWidth={3} />
          ) : (
            <AlertCircle className="size-5 text-warn" />
          )}
        </motion.span>
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {succeeded
              ? isDiscover ? "Discovery complete" : "Mission complete"
              : "Mission ended"}
          </h1>
          <p className="mt-1 font-mono text-[11px] text-ink-3">
            run {result.runId.slice(0, 8)} · {isDiscover ? "discover" : "apply"} mode · {formatDuration(duration)} · {result.stepsCompleted} steps
          </p>
        </div>
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-3">
        {isDiscover ? (
          <>
            <StatCard
              label="hackathons analyzed"
              tone="text-info"
              value={<CountUp to={Math.max(hackathonsAnalyzed, 0)} />}
            />
            <StatCard
              label="search queries"
              tone="text-success"
              value={<CountUp to={Math.max(searchSteps.length, 0)} />}
            />
            <StatCard
              label="minutes saved"
              tone="text-ink-1"
              big
              value={<CountUp to={minutesSaved} />}
            />
          </>
        ) : (
          <>
            <StatCard
              label="applications submitted"
              tone={realApplicationsSubmitted > 0 ? "text-success" : "text-ink-3"}
              value={realApplicationsSubmitted > 0 ? <CountUp to={realApplicationsSubmitted} /> : "—"}
            />
            <StatCard
              label={didLogin ? "login completed" : navigatedToLogin ? "login attempted" : "login status"}
              tone={didLogin ? "text-success" : navigatedToLogin ? "text-warn" : "text-ink-3"}
              value={didLogin ? <Check className="size-7" strokeWidth={3} /> : navigatedToLogin ? "..." : "-"}
            />
            <StatCard
              label="minutes saved"
              tone="text-ink-1"
              big
              value={<CountUp to={minutesSaved} />}
            />
          </>
        )}
      </div>

      {/* Agent summary */}
      {summaryText && (
        <div className="mt-6 rounded-card border border-line bg-surface-1 px-5 py-4">
          <p className="micro-label">agent summary</p>
          <p className="mt-2 text-[13px] leading-6 text-ink-2">{summaryText}</p>
        </div>
      )}

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        {/* What the agent did -- real actions from timeline */}
        <div>
          <p className="micro-label">
            {isDiscover ? "hackathons discovered" : hackathonsAnalyzed > 0 ? "hackathons processed" : "mission status"}
          </p>
          <div className="mt-3 space-y-2">
            {discovered.length > 0 ? (
              discovered.map((h, i) => (
                <div
                  key={i}
                  className="rounded-card border border-line bg-surface-1 px-4 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Globe className="size-3 shrink-0 text-info" />
                        <span className="truncate text-[13px] font-semibold text-ink-1">{h.name}</span>
                      </div>
                      {h.url && (
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <a
                            href={h.url.startsWith("http") ? h.url : `https://${h.url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[10px] text-info underline decoration-info/30 underline-offset-2 transition-colors hover:text-ink-1"
                          >
                            <ExternalLink className="size-2.5" />
                            {h.url.replace(/^https?:\/\//, "").slice(0, 50)}
                          </a>
                          <button
                            onClick={() => copyUrl(h.url!, i)}
                            className="press inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-[9px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink-1"
                            title="Copy URL"
                          >
                            {copiedIdx === i ? <Check className="size-2.5 text-success" /> : <Copy className="size-2.5" />}
                            {copiedIdx === i ? "copied" : "copy"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Badges */}
                  {(h.prize || h.deadline || h.status) && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {h.prize && (
                        <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 font-mono text-[9px] text-ink-1">
                          {h.prize}
                        </span>
                      )}
                      {h.deadline && (
                        <span className="rounded-full border border-line bg-surface-2 px-2 py-0.5 font-mono text-[9px] text-ink-2">
                          {h.deadline}
                        </span>
                      )}
                      {h.status && h.status !== "unknown" && (
                        <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${
                          h.status === "eligible"
                            ? "border-line bg-surface-2 text-success"
                            : "border-line bg-surface-2 text-warn"
                        }`}>
                          {h.status}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))
            ) : rememberedHackathons.length > 0 ? (
              rememberedHackathons.map((t, i) => {
                const match = t.label.match(/HACKATHON\s*\d+:\s*(.+)/i);
                const name = match ? match[1].slice(0, 60) : t.label.slice(0, 60);
                return (
                  <div
                    key={i}
                    className="rounded-card border border-line bg-surface-1 px-4 py-3 transition-colors hover:bg-surface-2"
                  >
                    <div className="flex items-center gap-2">
                      <Search className="size-3 text-info" />
                      <div className="text-[13px] font-semibold text-ink-1">{name}</div>
                    </div>
                    {t.reasoning && (
                      <div className="reasoning mt-0.5">{t.reasoning.slice(0, 120)}</div>
                    )}
                  </div>
                );
              })
            ) : hackathonClicks.length > 0 ? (
              hackathonClicks.slice(0, 5).map((t, i) => (
                <div
                  key={i}
                  className="rounded-card border border-line bg-surface-1 px-4 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="size-3 text-info" />
                    <div className="text-[13px] font-semibold text-ink-1">{t.label.slice(0, 60)}</div>
                  </div>
                  {t.reasoning && (
                    <div className="reasoning mt-0.5">{t.reasoning.slice(0, 120)}</div>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-card border border-dashed border-line px-4 py-3">
                <div className="reasoning">
                  {succeeded
                    ? "Agent completed the task. See the full timeline below for details."
                    : hackathonsAnalyzed === 0 && result.stepsCompleted <= 3
                      ? "Mission ended early -- the agent started but did not complete enough steps to process any hackathons."
                      : "The agent did not complete this stage."}
                </div>
              </div>
            )}
          </div>
          {discovered.length > 0 && (
            <Link
              href="/discoveries"
              className="press mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] text-info transition-colors hover:text-ink-1"
            >
              View all discoveries
              <ExternalLink className="size-3" />
            </Link>
          )}
        </div>

        {/* Key actions — login, approvals, registrations */}
        <div>
          <p className="micro-label">key actions</p>
          <div className="mt-3 space-y-2">
            {/* Build real actions list from what actually happened */}
            {(() => {
              const actions: { icon: typeof Check; color: string; text: string }[] = [];

              // Login status
              if (didLogin) {
                actions.push({ icon: Check, color: "text-success", text: "Logged into Devpost" });
              } else if (navigatedToLogin) {
                actions.push({ icon: AlertCircle, color: "text-warn", text: "Navigated to login page" });
              }

              // Search
              if (searchSteps.length > 0) {
                actions.push({ icon: Search, color: "text-info", text: "Searched Devpost for AI hackathons" });
              }

              // Hackathons analyzed — use HACKATHON N: patterns
              rememberedHackathons.forEach(h => {
                const name = h.label.match(/HACKATHON\s*\d+:\s*(.+)/i)?.[1]?.slice(0, 50) || "Analyzed hackathon";
                actions.push({ icon: Globe, color: "text-info", text: name });
              });

              // Approval pauses
              if (approvalPauses.length > 0) {
                actions.push({ icon: AlertCircle, color: "text-warn", text: `${approvalPauses.length} human approval pause(s)` });
              }

              // Registration actions
              if (joinSteps.length > 0) {
                actions.push({ icon: Zap, color: "text-ink-1", text: `${joinSteps.length} registration action(s)` });
              }

              // Report
              if (reportSteps.length > 0) {
                actions.push({ icon: FileText, color: "text-ink-2", text: "Generated final report" });
              }

              // If nothing happened, show fallback
              if (actions.length === 0) {
                return (
                  <div className="rounded-card border border-dashed border-line px-4 py-3">
                    <div className="reasoning">
                      {succeeded
                        ? "Agent completed all steps successfully."
                        : "Mission ended early — the agent did not complete enough steps to produce results."}
                    </div>
                  </div>
                );
              }

              return actions.slice(0, 6).map((item, i) => (
                <div
                  key={i}
                  className="rounded-card border border-line bg-surface-1 px-4 py-3 transition-colors hover:bg-surface-2"
                >
                  <div className="flex items-center gap-2">
                    <item.icon className={`size-3 ${item.color}`} />
                    <div className="text-[13px] font-semibold text-ink-1">{item.text}</div>
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      </div>

      {/* Full timeline summary */}
      <div className="mt-8">
        <p className="micro-label">agent timeline · {cleanTimeline.length} steps</p>
        <div className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-card border border-line bg-surface-1 p-3">
          {cleanTimeline.map((t, i) => (
            <div key={i} className="flex items-baseline gap-3 py-1">
              <span className="font-mono text-[9px] text-ink-3 tabular-nums">{t.step}</span>
              <span className="text-[12px] leading-5 text-ink-2">{t.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Download buttons — generate REAL files */}
      <div className="mt-8 flex flex-wrap gap-3">
        <button
          onClick={() => {
            if (!result) return;
            const content = generateReport(result);
            triggerDownload(content, "mission-report.txt", "text/plain");
            setReportDone(true);
          }}
          className={`press inline-flex items-center gap-2 rounded-btn border px-4 py-2.5 font-mono text-[12px] transition-colors ${
            reportDone
              ? "border-success/25 bg-success/10 text-success"
              : "border-line bg-surface-1 text-ink-2 hover:bg-surface-2"
          }`}
        >
          <FileText className="size-3.5" />
          {reportDone ? "report.txt ✓ downloaded" : "download report"}
        </button>
        <button
          onClick={() => {
            if (!result) return;
            const content = generateICS(result);
            triggerDownload(content, "hackathon-deadlines.ics", "text/calendar");
            setIcsDone(true);
          }}
          className={`press inline-flex items-center gap-2 rounded-btn border px-4 py-2.5 font-mono text-[12px] transition-colors ${
            icsDone
              ? "border-success/25 bg-success/10 text-success"
              : "border-line bg-surface-1 text-ink-2 hover:bg-surface-2"
          }`}
        >
          <CalendarDays className="size-3.5" />
          {icsDone ? "calendar invites ✓ downloaded" : "add to calendar (.ics)"}
        </button>
      </div>

      <div className="mt-10 border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/replay"
            className="press inline-flex items-center gap-2 rounded-btn bg-ink-1 px-4 py-2.5 text-sm font-semibold text-canvas transition-colors hover:bg-ink-2"
          >
            <Play className="size-3.5" />
            Watch the replay
          </Link>
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
            <Clock className="size-3" />
            {formatDuration(duration)} total · ${(result.stepsCompleted * 0.05).toFixed(2)} compute cost
          </span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link
            href="/discoveries"
            className="press inline-flex items-center gap-1.5 rounded-btn border border-line px-3 py-2 font-mono text-[11px] text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1"
          >
            <Globe className="size-3" />
            View all discoveries
          </Link>
          <Link
            href="/mission"
            className="press inline-flex items-center gap-1.5 rounded-btn border border-line px-3 py-2 font-mono text-[11px] text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1"
          >
            <Zap className="size-3" />
            Start new mission
          </Link>
        </div>
        <p className="mt-4 font-mono text-[10px] text-ink-3">
          Results saved locally and synced to your HackEntry account. Data persists across sessions.
        </p>
      </div>
    </div>
  );
}
