"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight, Calendar, Globe, Search, Shield, Sparkles, Zap } from "lucide-react";
import { Kbd, StatusBadge } from "@/components/ui";
import { DiscoveriesLink } from "@/components/discoveries-link";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

const steps = [
  {
    icon: Sparkles,
    title: "Brief",
    desc: "Pick the employee and upload your context.",
  },
  {
    icon: Zap,
    title: "Start",
    desc: "One click. The AI plans the mission and opens a real browser.",
  },
  {
    icon: Globe,
    title: "Work",
    desc: "It searches, reads, fills forms, and asks only when it must.",
  },
  {
    icon: Calendar,
    title: "Done",
    desc: "Get a report with links, confirmations, and calendar reminders.",
  },
];

const features = [
  {
    icon: Search,
    title: "Discovers",
    desc: "Reads eligibility, prizes, and deadlines across hackathon platforms.",
  },
  {
    icon: Shield,
    title: "Asks first",
    desc: "Pauses before CAPTCHA, payments, and sensitive confirmations.",
  },
  {
    icon: Zap,
    title: "Applies",
    desc: "Logs in, fills forms, uploads your resume, and submits with approval.",
  },
];

export default function Landing() {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between border-b border-line px-5 py-3 sm:px-10">
        <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <img src="/relayo-logo.svg" alt="Relayo" className="size-6" />
          <span className="font-display text-[16px] font-semibold tracking-tight">Relayo</span>
        </Link>
        <span className="hidden items-center gap-2 font-mono text-[11px] text-ink-2 sm:flex">
          <span className="size-1.5 rounded-full bg-success animate-pulse-dot" />
          systems nominal — 1 employee ready
        </span>
      </div>

      <main className="flex-1">
        {/* Hero — mobile-first */}
        <section className="mx-auto w-full max-w-6xl px-5 pb-16 pt-12 sm:px-10 sm:pb-20 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease }}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-1 px-3 py-1.5 font-mono text-[10px] text-ink-3"
            >
              <Sparkles className="size-3 text-ink-1" />
              built for the Coasty Computer-Use Workflow Challenge
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08, ease }}
              className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl"
            >
              Delegate your{" "}
              <span className="text-ink-1">digital work.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16, ease }}
              className="mx-auto mt-5 max-w-xl text-[15px] leading-7 text-ink-2 sm:text-base sm:leading-8"
            >
              Relayo hires AI employees that do real computer work — searching, reading eligibility,
              filling forms, and filing confirmations. You brief them. They work. They only ask when they
              must.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24, ease }}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Link
                href="/mission"
                className="press group inline-flex w-full items-center justify-center gap-2 rounded-btn bg-ink-1 px-6 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-ink-2 sm:w-auto"
              >
                Deploy Hackathon Hunter
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <span className="hidden items-center gap-1.5 font-mono text-[10px] text-ink-3 sm:flex">
                <Kbd>⏎</Kbd> start
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.32 }}
              className="mt-4"
            >
              <DiscoveriesLink />
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.38 }}
              className="mt-3 font-mono text-[11px] text-ink-3"
            >
              no config · no selectors · one click
            </motion.p>
          </div>

          {/* Live preview card */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35, ease }}
            className="mx-auto mt-12 w-full max-w-4xl rounded-panel border border-line bg-surface-1 p-1 shadow-[0_24px_80px_rgb(0_0_0/0.45)] sm:mt-16"
          >
            <div className="flex items-center justify-between rounded-t-[14px] bg-surface-2 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="size-2.5 rounded-full bg-danger/80" />
                <span className="size-2.5 rounded-full bg-warn/80" />
                <span className="size-2.5 rounded-full bg-success/80" />
              </div>
              <span className="font-mono text-[10px] text-ink-3">coasty vm · live browser</span>
            </div>
            <div className="grid gap-4 rounded-b-[14px] p-4 sm:grid-cols-[1.4fr_1fr] sm:p-5">
              <div className="aspect-[16/10] overflow-hidden rounded-card border border-line bg-canvas">
                <div className="flex h-full items-center justify-center">
                  <div className="text-center">
                    <Globe className="mx-auto size-8 text-ink-3" />
                    <p className="mt-2 font-mono text-[10px] text-ink-3">VM screenshot appears here</p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 rounded-card border border-line bg-surface-2 px-3 py-2">
                  <span className="size-1.5 rounded-full bg-ink-1 animate-pulse-dot" />
                  <span className="font-mono text-[10px] text-ink-2">Searching Devpost for AI hackathons</span>
                </div>
                <div className="flex items-center gap-2 rounded-card border border-line bg-surface-2 px-3 py-2">
                  <span className="font-mono text-[10px] text-ink-3">1.</span>
                  <span className="text-[11px] text-ink-2">Read eligibility for AceSAT AI-Agent</span>
                </div>
                <div className="flex items-center gap-2 rounded-card border border-line bg-surface-2 px-3 py-2">
                  <span className="font-mono text-[10px] text-ink-3">2.</span>
                  <span className="text-[11px] text-ink-2">Click Join hackathon</span>
                </div>
                <div className="flex items-center gap-2 rounded-card border border-line bg-surface-2 px-3 py-2">
                  <span className="font-mono text-[10px] text-ink-3">3.</span>
                  <span className="text-[11px] text-ink-2">Pause for human approval</span>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Features */}
        <section className="border-y border-line bg-surface-1/50 px-5 py-14 sm:px-10 sm:py-20">
          <div className="mx-auto w-full max-w-6xl">
            <p className="micro-label text-center">what it does</p>
            <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">
              One employee. One complete workflow.
            </h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.08, ease }}
                  className="rounded-card border border-line bg-surface-1 p-5 transition-colors hover:bg-surface-2"
                >
                  <span className="flex size-9 items-center justify-center rounded-input bg-surface-2 text-ink-1">
                    <f.icon className="size-4" />
                  </span>
                  <h3 className="mt-4 font-display text-lg font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-ink-2">{f.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-10 sm:py-20">
          <p className="micro-label text-center">how it works</p>
          <h2 className="mt-2 text-center font-display text-2xl font-bold tracking-tight sm:text-3xl">
            From brief to done in four steps
          </h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08, ease }}
                className="relative rounded-card border border-line bg-surface-1 p-5"
              >
                <span className="absolute right-4 top-4 font-mono text-[11px] text-ink-3">0{i + 1}</span>
                <span className="flex size-9 items-center justify-center rounded-input bg-surface-2 text-ink-1">
                  <s.icon className="size-4" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold">{s.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-ink-2">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto w-full max-w-4xl px-5 pb-16 pt-4 text-center sm:px-10 sm:pb-20">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to delegate your first mission?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[14px] leading-6 text-ink-2">
            The Hackathon Hunter is already on standby. One click and it starts working.
          </p>
          <Link
            href="/mission"
            className="press group mt-6 inline-flex items-center gap-2 rounded-btn bg-ink-1 px-6 py-3.5 text-sm font-semibold text-canvas transition-colors hover:bg-ink-2"
          >
            Deploy Hackathon Hunter
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </section>
      </main>

      {/* Footer */}
      <div className="border-t border-line px-5 py-5 sm:px-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 sm:flex-row">
          <span className="font-mono text-[11px] text-ink-3">
            Built by Asharful · Coasty Challenge 2026
          </span>
          <a
            href="https://github.com/ashrafulislamse/relayo"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-input border border-line bg-surface-1 px-3 py-1.5 font-mono text-[11px] text-ink-2 transition-colors hover:border-line-strong hover:text-ink-1"
          >
            <svg viewBox="0 0 24 24" className="size-3.5" fill="currentColor" aria-hidden="true">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.38.6.11.82-.26.82-.58v-2.03c-3.34.72-4.04-1.43-4.04-1.43-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.3.76-1.6-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.17 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.66 1.65.24 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.8 5.63-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.82.58C20.56 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z" />
            </svg>
            github.com/ashrafulislamse/relayo
          </a>
        </div>
      </div>
    </div>
  );
}
