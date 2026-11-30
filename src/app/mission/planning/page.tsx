"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader } from "lucide-react";
import { useMissionConfig } from "@/lib/mission-store";

export default function Planning() {
  const router = useRouter();
  const { config, ready } = useMissionConfig();
  const [done, setDone] = useState(0);

  const isDiscover = config.mode === "discover";

  const STEPS = isDiscover
    ? [
        { label: "Connecting to Coasty cloud", detail: "provisioning Linux desktop VM" },
        { label: "Preparing search strategy", detail: "AI hackathons · open · all regions" },
        { label: "Loading eligibility filters", detail: "deadline < 60d · solo or small team" },
        { label: "Agent ready to deploy", detail: "will browse Devpost and analyze listings" },
      ]
    : [
        { label: "Connecting to Coasty cloud", detail: "provisioning Linux desktop VM" },
        { label: "Preparing Devpost login", detail: "credentials verified · logging in first" },
        { label: "Planning search strategy", detail: "AI hackathons · open · all regions" },
        { label: "Loading eligibility filters", detail: "deadline < 60d · solo or small team" },
        { label: "Agent ready to deploy", detail: "will log in → search → register with approval" },
      ];

  useEffect(() => {
    if (!ready) return; // wait for localStorage config to load
    if (done >= STEPS.length) {
      const t = setTimeout(() => router.push("/mission/live"), 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setDone((d) => d + 1), done === 0 ? 500 : 620);
    return () => clearTimeout(t);
  }, [done, router, ready]);

  const email = config.devpostEmail;

  return (
    <div className="flex min-h-dvh flex-col items-start justify-center px-6 sm:px-8">
      <div className="w-full max-w-xl">
        <p className="micro-label">mission planning</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Briefing the Hunter
        </h1>
        <p className="font-mono text-[11px] text-ink-2">
          {done < STEPS.length ? STEPS[done]?.detail + "…" : "ready to deploy…"}
        </p>

        {/* Mission summary */}
        <div className="mt-6 rounded-card border border-line bg-surface-1 px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="micro-label">mode</span>
            <span className="font-mono text-[11px] text-ink-2">
              {isDiscover ? "discover" : "apply"}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="micro-label">target</span>
            <span className="font-mono text-[11px] text-ink-2">Devpost</span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="micro-label">hackathons</span>
            <span className="font-mono text-[11px] text-ink-1">{config.maxHackathons}</span>
          </div>
          {!isDiscover && (
            <div className="mt-2 flex items-center justify-between">
              <span className="micro-label">account</span>
              <span className="font-mono text-[11px] text-ink-2">{email || "—"}</span>
            </div>
          )}
          <div className="mt-2 flex items-center justify-between">
            <span className="micro-label">preferences</span>
            <span className="font-mono text-[11px] text-ink-2">
              {config.preferences.length} filters active
            </span>
          </div>
        </div>

        <ul className="mt-8 space-y-3">
          {STEPS.map((s, i) => {
            const isDone = i < done;
            const isActive = i === done;
            return (
              <li key={s.label} className="flex items-start gap-3">
                {isDone ? (
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-success/40 bg-success/10">
                    <Check className="size-3 text-success" strokeWidth={3.5} />
                  </span>
                ) : isActive ? (
                  <span className="flex size-5 shrink-0 items-center justify-center">
                    <Loader className="size-3.5 text-ink-1 animate-spin-slow" />
                  </span>
                ) : (
                  <span className="flex size-5 shrink-0 items-center justify-center">
                    <span className="size-2 rounded-full border border-ink-3/50" />
                  </span>
                )}
                <div>
                  <span
                    className={`text-[14px] leading-5 transition-colors ${
                      isDone || isActive ? "text-ink-1" : "text-ink-3"
                    }`}
                  >
                    {s.label}
                  </span>
                  {isDone && (
                    <p className="reasoning mt-0.5">{s.detail}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 h-px w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full bg-ink-1 transition-all duration-500 ease-out"
            style={{ width: `${(done / STEPS.length) * 100}%` }}
          />
        </div>
        <p className="mt-3 font-mono text-[10px] text-ink-3">
          {done}/{STEPS.length} briefing steps · deploying to Coasty VM next
        </p>
      </div>
    </div>
  );
}
