/* ── Mission data + simulated run ─────────────────────────────────
   The UI currently replays this scripted mission so the whole demo
   flow works without the Coasty API. Swap for live run data by
   mapping Coasty run events → TimelineEntry in lib/coasty.ts. */

export type EntryKind =
  | "navigate"
  | "read"
  | "decide"
  | "action"
  | "upload"
  | "wait"
  | "verify";

export type FakePage =
  | { kind: "search"; url: string; highlight: number }
  | { kind: "rules"; site: string; url: string; line: string; skip: boolean }
  | {
      kind: "form";
      site: string;
      url: string;
      fill: number;
      pageNum: number;
      pageCount: number;
      resume?: "idle" | "uploading" | "done";
      captcha?: boolean;
      submitting?: boolean;
    }
  | { kind: "done"; site: string; url: string; ref: string }
  | { kind: "report"; url: string };

export interface TimelineEntry {
  kind: EntryKind;
  label: string;
  reasoning?: string;
  dwell: number;
  requiresApproval?: boolean;
  warn?: boolean;
  page: FakePage;
}

export type ItemStatus = "done" | "active" | "pending" | "warn";

export interface TimelineItem {
  time: string;
  kind: EntryKind;
  label: string;
  reasoning?: string;
  status: ItemStatus;
}

export const FORM_FIELDS = [
  { label: "Full name", value: "Ashraf Rahman" },
  { label: "Email", value: "ashraf@hackentry.dev" },
  { label: "Experience", value: "4 yrs · full-stack + AI" },
  { label: "Primary track", value: "AI agents" },
];

const GAIH_FORM = "devpost.dev/h/global-ai-hack/register";

const form = (p: {
  fill: number;
  pageNum?: number;
  pageCount?: number;
  resume?: "idle" | "uploading" | "done";
  captcha?: boolean;
  submitting?: boolean;
}): FakePage => ({
  kind: "form",
  site: "Global AI Hack",
  url: GAIH_FORM,
  pageNum: 1,
  pageCount: 2,
  resume: "idle",
  ...p,
});

export const RUN: TimelineEntry[] = [
  {
    kind: "navigate",
    label: "Opening devpost.dev/hackathons",
    reasoning: "2 applications filed earlier — scanning for remaining matches",
    dwell: 1600,
    page: { kind: "search", url: "devpost.dev/hackathons/search?query=ai", highlight: 0 },
  },
  {
    kind: "read",
    label: "Reading “Global AI Hack” rules",
    reasoning: "checking region · team size · deadline",
    dwell: 1400,
    page: {
      kind: "rules",
      site: "Global AI Hack",
      url: "devpost.dev/h/global-ai-hack/rules",
      line: "Open to individuals and teams worldwide.",
      skip: false,
    },
  },
  {
    kind: "action",
    label: "Opening registration form",
    dwell: 1000,
    page: form({ fill: 0 }),
  },
  {
    kind: "action",
    label: "Filling name — Ashraf Rahman",
    dwell: 1200,
    page: form({ fill: 1 }),
  },
  {
    kind: "action",
    label: "Filling email + experience",
    dwell: 1200,
    page: form({ fill: 2 }),
  },
  {
    kind: "action",
    label: "Selecting track: AI agents",
    dwell: 1100,
    page: form({ fill: 3 }),
  },
  {
    kind: "wait",
    label: "CAPTCHA detected — handing control to you",
    reasoning: "reCAPTCHA challenge — policy: never guess, always ask",
    dwell: 600,
    requiresApproval: true,
    page: form({ fill: 3, captcha: true }),
  },
  {
    kind: "action",
    label: "Resuming — attaching resume",
    dwell: 1000,
    page: form({ fill: 3, resume: "uploading" }),
  },
  {
    kind: "upload",
    label: "resume.pdf uploaded · 184 KB",
    reasoning: "checksum verified",
    dwell: 1100,
    page: form({ fill: 3, resume: "done" }),
  },
  {
    kind: "action",
    label: "Next → page 2 of 2",
    dwell: 1100,
    page: form({ fill: 4, pageNum: 2 }),
  },
  {
    kind: "action",
    label: "Submitting registration",
    dwell: 1400,
    page: form({ fill: 4, pageNum: 2, submitting: true }),
  },
  {
    kind: "verify",
    label: "Confirmation detected — ref #GH-2481",
    reasoning: "screenshot saved to mission log",
    dwell: 1400,
    page: { kind: "done", site: "Global AI Hack", url: GAIH_FORM, ref: "#GH-2481" },
  },
  {
    kind: "navigate",
    label: "Opening register.mlh.io — Hack North",
    dwell: 1100,
    page: { kind: "search", url: "mlh.io/seasons/2026/events", highlight: 1 },
  },
  {
    kind: "action",
    label: "Filling 3-page form · uploading resume",
    reasoning: "pages 1–3 · fields matched from profile",
    dwell: 1600,
    page: {
      kind: "form",
      site: "Hack North",
      url: "register.mlh.io/hack-north",
      fill: 4,
      pageNum: 3,
      pageCount: 3,
      resume: "done",
    },
  },
  {
    kind: "verify",
    label: "Registered ✓ — confirmation email queued",
    dwell: 1400,
    page: { kind: "done", site: "Hack North", url: "register.mlh.io/hack-north", ref: "#HN-1102" },
  },
  {
    kind: "read",
    label: "Reading “Hack West” rules",
    dwell: 1000,
    page: {
      kind: "rules",
      site: "Hack West",
      url: "hackwest.io/rules",
      line: "Participants must register as a company team.",
      skip: true,
    },
  },
  {
    kind: "decide",
    label: "Company teams only — skipping Hack West",
    reasoning: "you register as an individual",
    dwell: 1300,
    warn: true,
    page: {
      kind: "rules",
      site: "Hack West",
      url: "hackwest.io/rules",
      line: "Participants must register as a company team.",
      skip: true,
    },
  },
  {
    kind: "decide",
    label: "DevCup ’26 needs a US university — skipping",
    reasoning: "not in eligibility set",
    dwell: 1300,
    warn: true,
    page: {
      kind: "rules",
      site: "DevCup ’26",
      url: "devcup.dev/eligibility",
      line: "Open to students enrolled at US universities only.",
      skip: true,
    },
  },
  {
    kind: "action",
    label: "Compiling mission report",
    reasoning: "4 applied · 2 skipped · writing calendar invites",
    dwell: 1500,
    page: { kind: "report", url: "hackentry.local/missions/47/report" },
  },
  {
    kind: "verify",
    label: "Mission complete",
    reasoning: "report.pdf + 4 calendar invites saved",
    dwell: 1500,
    page: { kind: "report", url: "hackentry.local/missions/47/report" },
  },
];

export const STATS = {
  applied: [
    { name: "Global AI Hack", site: "devpost.dev", ref: "#GH-2481" },
    { name: "Hack North", site: "mlh.io", ref: "#HN-1102" },
    { name: "AgentCraft Jam", site: "lablab.ai", ref: "#AJ-0087" },
    { name: "Open Models Sprint", site: "dorahacks.io", ref: "#OM-3319" },
  ],
  skipped: [
    { name: "Hack West", reason: "company teams only" },
    { name: "DevCup ’26", reason: "requires US university" },
  ],
  minutesSaved: 95,
};

/* ── helpers ── */

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function entryTimes(run: TimelineEntry[]): string[] {
  let s = 0;
  return run.map((e) => {
    const t = fmt(s);
    s += Math.round(e.dwell / 1000);
    return t;
  });
}

export function missionDuration(run: TimelineEntry[]): string {
  const total = run.reduce((acc, e) => acc + Math.round(e.dwell / 1000), 0);
  return fmt(total);
}

export function buildItems(
  run: TimelineEntry[],
  head: number,
  times: string[]
): TimelineItem[] {
  return run.map((e, i) => ({
    time: times[i],
    kind: e.kind,
    label: e.label,
    reasoning: e.reasoning,
    status: i > head ? "pending" : i === head ? "active" : e.warn ? "warn" : "done",
  }));
}
