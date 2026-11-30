"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Key,
  Lock,
  Search,
  Zap,
} from "lucide-react";
import { useMissionConfig } from "@/lib/mission-store";
import type { MissionMode } from "@/lib/mission-store";
import { ResumeUpload } from "@/components/resume-upload";

const PLATFORMS = ["Devpost", "MLH", "lablab.ai", "DoraHacks"];
const PREFS = [
  "AI / ML focused",
  "Open to all regions",
  "Deadline within 60 days",
  "Solo or small team",
];
const MAX_HACKATHONS_PRESETS = [1, 2, 3, 5];

export default function MissionBrief() {
  const router = useRouter();
  const { config, update } = useMissionConfig();

  const [showPassword, setShowPassword] = useState(false);
  const [credsTouched, setCredsTouched] = useState(false);

  const platforms = config.platforms;
  const prefs = config.preferences;
  const mode = config.mode;
  const credsValid = config.devpostEmail.length > 3 && config.devpostPassword.length >= 4;
  const canStart = mode === "discover" ? platforms.length > 0 : credsValid && platforms.length > 0;

  const setMode = (m: MissionMode) => update({ mode: m });

  const togglePlatform = (p: string) =>
    update({
      platforms: platforms.includes(p)
        ? platforms.filter((x) => x !== p)
        : [...platforms, p],
    });

  const togglePref = (p: string) =>
    update({
      preferences: prefs.includes(p)
        ? prefs.filter((x) => x !== p)
        : [...prefs, p],
    });

  const startMission = () => {
    setCredsTouched(true);
    if (mode === "apply" && !credsValid) return;
    router.push("/mission/planning");
  };

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-4xl flex-col px-6 py-10 sm:px-8">
      <Link href="/" className="w-fit font-mono text-[11px] text-ink-3 transition-colors hover:text-ink-2">
        ← hackentry
      </Link>

      <p className="micro-label mt-8">mission brief</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        Brief the Hackathon Hunter
      </h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink-2">
        Everything here becomes context for your employee. One click, then it works.
      </p>

      {/* Mode selector */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => setMode("discover")}
          className={`press rounded-card border px-5 py-4 text-left transition-all ${
            mode === "discover"
              ? "border-line bg-surface-2"
              : "border-line bg-surface-1 hover:bg-surface-2"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className={`flex size-8 items-center justify-center rounded-input ${
              mode === "discover" ? "bg-surface-3 text-ink-1" : "bg-surface-2 text-ink-3"
            }`}>
              <Search className="size-4" />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-ink-1">Discover</div>
              <div className="font-mono text-[10px] text-ink-3">no login needed</div>
            </div>
            {mode === "discover" && (
              <Check className="ml-auto size-4 text-ink-1" strokeWidth={3} />
            )}
          </div>
          <p className="mt-3 text-[12px] leading-5 text-ink-2">
            Browses Devpost, reads eligibility rules, filters by your criteria,
            and delivers a report with direct links to every matching hackathon.
          </p>
        </button>

        <button
          onClick={() => setMode("apply")}
          className={`press rounded-card border px-5 py-4 text-left transition-all ${
            mode === "apply"
              ? "border-line bg-surface-2"
              : "border-line bg-surface-1 hover:bg-surface-2"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span className={`flex size-8 items-center justify-center rounded-input ${
              mode === "apply" ? "bg-surface-3 text-ink-1" : "bg-surface-2 text-ink-3"
            }`}>
              <Zap className="size-4" />
            </span>
            <div>
              <div className="text-[14px] font-semibold text-ink-1">Apply</div>
              <div className="font-mono text-[10px] text-ink-3">requires devpost login</div>
            </div>
            {mode === "apply" && (
              <Check className="ml-auto size-4 text-ink-1" strokeWidth={3} />
            )}
          </div>
          <p className="mt-3 text-[12px] leading-5 text-ink-2">
            Logs into Devpost, searches, reads eligibility, clicks Join, fills
            registration forms, and pauses for your approval before each submit.
          </p>
        </button>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_1.15fr]">
        {/* left: credentials (apply mode only) + profile */}
        <div className="space-y-6">
          {/* Devpost credentials — only for apply mode */}
          {mode === "apply" && (
            <div>
              <p className="micro-label flex items-center gap-1.5">
                <Key className="size-3" /> devpost login
              </p>
              <p className="mt-1.5 text-[12px] leading-5 text-ink-3">
                The agent logs into your Devpost account to register for hackathons.
                Credentials go straight to your self-hosted runner and are never stored on our servers.
              </p>

              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="micro-label">email</span>
                  <input
                    type="email"
                    value={config.devpostEmail}
                    onChange={(e) => update({ devpostEmail: e.target.value })}
                    onBlur={() => setCredsTouched(true)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-input border border-line bg-surface-1 px-3 py-2.5 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3/60 transition-colors focus:border-line-strong focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="micro-label">password</span>
                  <div className="mt-1.5 flex items-center rounded-input border border-line bg-surface-1 transition-colors focus-within:border-line-strong">
                    <Lock className="ml-3 size-3.5 shrink-0 text-ink-3" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={config.devpostPassword}
                      onChange={(e) => update({ devpostPassword: e.target.value })}
                      onBlur={() => setCredsTouched(true)}
                      placeholder="••••••••"
                      className="w-full bg-transparent px-2 py-2.5 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3/60 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="shrink-0 px-3 text-ink-3 transition-colors hover:text-ink-1"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </label>
                {credsTouched && !credsValid && (
                  <p className="font-mono text-[11px] text-danger">
                    ⚠ email and password are required for apply mode
                  </p>
                )}

                {/* Remember credentials toggle */}
                <label className="flex cursor-pointer items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={config.rememberCreds}
                    onClick={() => update({ rememberCreds: !config.rememberCreds })}
                    className={`relative h-5 w-9 rounded-full transition-colors ${
                      config.rememberCreds ? "bg-ink-1" : "bg-surface-3"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 size-4 rounded-full transition-all ${
                        config.rememberCreds ? "left-[18px] bg-canvas" : "left-0.5 bg-ink-3"
                      }`}
                    />
                  </button>
                  <span className="font-mono text-[11px] text-ink-3">
                    Remember credentials on this device
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* discover mode info */}
          {mode === "discover" && (
            <div className="rounded-card border border-line bg-surface-1 px-4 py-3">
              <p className="flex items-center gap-2 text-[12px] font-medium text-ink-1">
                <Search className="size-3.5 text-ink-2" />
                Discovery mode — no login required
              </p>
              <p className="mt-1.5 text-[12px] leading-5 text-ink-2">
                The agent browses Devpost publicly, reads hackathon listings,
                checks eligibility against your preferences, and produces a report
                with direct links. You review and decide which to apply to.
              </p>
            </div>
          )}

          {/* Profile — always visible */}
          <div>
            <p className="micro-label">your profile</p>
            <p className="mt-1.5 text-[12px] leading-5 text-ink-3">
              Your profile becomes context for the agent. It is stored locally and synced to your account.
            </p>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="micro-label">full name</span>
                <input
                  value={config.name}
                  onChange={(e) => update({ name: e.target.value })}
                  placeholder="Asharful"
                  className="mt-1.5 w-full rounded-input border border-line bg-surface-1 px-3 py-2.5 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3/60 transition-colors focus:border-line-strong focus:outline-none"
                />
              </label>

              <ResumeUpload
                resumeName={config.resumeName}
                resumeId={config.resumeId}
                sampleResumeUrl="/biplob-resume.pdf"
                onChange={({ name, id }) => update({ resumeName: name, resumeId: id })}
              />
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="micro-label">github</span>
                <div className="mt-1.5 flex items-center rounded-input border border-line bg-surface-1 transition-colors focus-within:border-line-strong">
                  <span className="pl-3 font-mono text-[11px] text-ink-3">github.com/</span>
                  <input
                    value={config.github}
                    onChange={(e) => update({ github: e.target.value })}
                    placeholder="you"
                    className="w-full bg-transparent px-1.5 py-2.5 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3/60 focus:outline-none"
                  />
                </div>
              </label>
              <label className="block">
                <span className="micro-label">portfolio · optional</span>
                <input
                  value={config.portfolio}
                  onChange={(e) => update({ portfolio: e.target.value })}
                  placeholder="https://"
                  className="mt-1.5 w-full rounded-input border border-line bg-surface-1 px-3 py-2.5 font-mono text-[12.5px] text-ink-1 placeholder:text-ink-3/60 transition-colors focus:border-line-strong focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>

        {/* right: parameters */}
        <div>
          <p className="micro-label">mission parameters</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {PLATFORMS.map((p) => {
              const on = platforms.includes(p);
              return (
                <button
                  key={p}
                  onClick={() => togglePlatform(p)}
                  className={`press rounded-full border px-4 py-2 text-[13px] font-medium transition-colors ${
                    on
                      ? "border-line bg-surface-2 text-ink-1"
                      : "border-line bg-surface-1 text-ink-3 hover:text-ink-2"
                  }`}
                >
                  {on && <Check className="mr-1.5 inline size-3.5 text-ink-1" strokeWidth={3} />}
                  {p}
                </button>
              );
            })}
          </div>

          <p className="mt-4 font-mono text-[10px] text-ink-3">
            ⚠ Only Devpost is supported in this demo. Other platforms are shown for the product vision.
          </p>

          {/* Max hackathons selector */}
          <div className="mt-5">
            <div className="flex items-center justify-between">
              <span className="micro-label">how many hackathons?</span>
              <input
                type="number"
                min={1}
                max={20}
                value={config.maxHackathons}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!isNaN(v) && v >= 1 && v <= 20) update({ maxHackathons: v });
                }}
                className="w-14 rounded-input border border-line bg-surface-1 px-2 py-1.5 text-center font-mono text-[12px] text-ink-1 focus:border-line-strong focus:outline-none"
              />
            </div>
            <div className="mt-2 flex gap-2">
              {MAX_HACKATHONS_PRESETS.map((n) => (
                <button
                  key={n}
                  onClick={() => update({ maxHackathons: n })}
                  className={`press rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                    config.maxHackathons === n
                      ? "border-line bg-surface-2 text-ink-1"
                      : "border-line bg-surface-1 text-ink-3 hover:text-ink-2"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {PREFS.map((p) => {
              const on = prefs.includes(p);
              return (
                <button
                  key={p}
                  role="switch"
                  aria-checked={on}
                  onClick={() => togglePref(p)}
                  className="flex w-full items-center justify-between rounded-card border border-line bg-surface-1 px-4 py-3 text-left transition-colors hover:bg-surface-2"
                >
                  <span className="text-[13px] text-ink-1">{p}</span>
                  <span
                    className={`relative h-5 w-9 rounded-full transition-colors ${
                      on ? "bg-ink-1" : "bg-surface-3"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 size-4 rounded-full transition-all ${
                        on ? "left-[18px] bg-canvas" : "left-0.5 bg-ink-3"
                      }`}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mission summary */}
          <div className="mt-6 rounded-card border border-line bg-surface-1 px-4 py-3">
            <p className="font-mono text-[11px] text-ink-2">
              <span className="text-ink-1">▸</span> {mode === "discover" ? "Discovery" : "Application"} mode — the agent will:
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-ink-3">
              {mode === "discover" ? (
                <>
                  <li>1. Browse Devpost hackathon listings</li>
                  <li>2. Read eligibility rules for each</li>
                  <li>3. Filter by your preferences</li>
                  <li>4. Deliver a report with direct links</li>
                </>
              ) : (
                <>
                  <li>1. Log into Devpost with your credentials</li>
                  <li>2. Search for AI hackathons matching your preferences</li>
                  <li>3. Read eligibility rules for each</li>
                  <li>4. Register for qualifying events</li>
                  <li>5. Pause for your approval before each submission</li>
                  <li>6. Report results with confirmation references</li>
                </>
              )}
            </ul>
          </div>

          <p className="mt-4 rounded-card border border-line bg-surface-1 px-4 py-3 font-mono text-[11px] text-ink-2">
            {mode === "discover"
              ? `≈ ${config.maxHackathons} hackathons to analyze · est. ${config.maxHackathons * 5} min of human time saved`
              : `≈ ${config.maxHackathons} hackathons to process · est. ${config.maxHackathons * 8} min of human time saved`}
          </p>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-end gap-3 border-t border-line pt-6">
        <button
          onClick={startMission}
          disabled={!canStart}
          className="press group inline-flex items-center gap-2 rounded-btn bg-ink-1 px-5 py-2.5 text-sm font-semibold text-canvas transition-colors hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {mode === "discover" ? "Start discovery" : "Start mission"}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
}
