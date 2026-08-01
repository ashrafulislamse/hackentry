"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Copy, ExternalLink, Globe, Search, Trash2 } from "lucide-react";
import { loadDiscovered, clearDiscovered, loadDiscoveriesFromDB, type DiscoveredHackathon } from "@/lib/mission-store";

const ease: [number, number, number, number] = [0.16, 1, 0.3, 1];

export default function DiscoveriesPage() {
  const [items, setItems] = useState<DiscoveredHackathon[] | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [cleared, setCleared] = useState(false);

  useEffect(() => {
    const load = async () => {
      const local = loadDiscovered();
      const fromDb = await loadDiscoveriesFromDB();
      // Merge: DB first, then local items not already in DB
      const seen = new Set(fromDb.map((h) => h.name.toLowerCase()));
      const merged = [...fromDb];
      for (const h of local) {
        if (!seen.has(h.name.toLowerCase())) {
          merged.push(h);
          seen.add(h.name.toLowerCase());
        }
      }
      setItems(merged);
    };
    load();
  }, []);

  const copyUrl = (url: string, idx: number) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  };

  const handleClear = () => {
    clearDiscovered();
    setItems([]);
    setCleared(true);
  };

  // Loading
  if (items === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <span className="size-8 rounded-full border-2 border-ink-1 border-t-transparent animate-spin-slow" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-14 sm:px-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="press flex size-9 items-center justify-center rounded-btn border border-line bg-surface-1 text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-1"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Discoveries</h1>
            <p className="mt-0.5 font-mono text-[11px] text-ink-3">
              {items.length} hackathon{items.length !== 1 ? "s" : ""} saved across all missions
            </p>
          </div>
        </div>
        {items.length > 0 && (
          <button
            onClick={handleClear}
            className="press inline-flex items-center gap-1.5 rounded-btn border border-line px-3 py-2 font-mono text-[11px] text-ink-3 transition-colors hover:border-warn/30 hover:bg-warn/5 hover:text-warn"
          >
            <Trash2 className="size-3" />
            {cleared ? "cleared" : "clear all"}
          </button>
        )}
      </div>

      {/* Empty state */}
      {items.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease }}
          className="mt-16 flex flex-col items-center text-center"
        >
          <div className="flex size-14 items-center justify-center rounded-full border border-line bg-surface-1">
            <Search className="size-6 text-ink-3" />
          </div>
          <h2 className="mt-5 font-display text-lg font-bold">No discoveries yet</h2>
          <p className="mt-2 max-w-xs text-[13px] leading-6 text-ink-3">
            Run a discovery mission and the hackathons your AI employee finds will be saved here with direct links.
          </p>
          <Link
            href="/mission"
            className="press mt-6 inline-flex items-center gap-2 rounded-btn bg-ink-1 px-5 py-2.5 text-sm font-semibold text-canvas"
          >
            Start a mission
          </Link>
        </motion.div>
      )}

      {/* Hackathon cards */}
      {items.length > 0 && (
        <div className="mt-8 space-y-3">
          {items.map((h, i) => (
            <motion.div
              key={`${h.name}-${i}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(i * 0.06, 0.4), ease }}
              className="rounded-card border border-line bg-surface-1 px-5 py-4 transition-colors hover:bg-surface-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Globe className="size-3.5 shrink-0 text-info" />
                    <span className="truncate text-[14px] font-semibold text-ink-1">{h.name}</span>
                  </div>
                  {h.url && (
                    <div className="mt-2 flex items-center gap-2">
                      <a
                        href={h.url.startsWith("http") ? h.url : `https://${h.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-info underline decoration-info/30 underline-offset-2 transition-colors hover:text-ink-1"
                      >
                        <ExternalLink className="size-3" />
                        {h.url.replace(/^https?:\/\//, "").slice(0, 55)}
                      </a>
                      <button
                        onClick={() => copyUrl(h.url!, i)}
                        className="press inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-ink-3 transition-colors hover:bg-surface-1 hover:text-ink-1"
                        title="Copy URL"
                      >
                        {copiedIdx === i ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
                        {copiedIdx === i ? "copied" : "copy"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {/* Badges */}
              {(h.prize || h.deadline || (h.status && h.status !== "unknown")) && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {h.prize && (
                    <span className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 font-mono text-[10px] text-ink-1">
                      {h.prize}
                    </span>
                  )}
                  {h.deadline && (
                    <span className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 font-mono text-[10px] text-ink-2">
                      {h.deadline}
                    </span>
                  )}
                  {h.status && h.status !== "unknown" && (
                    <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
                      h.status === "eligible"
                        ? "border-line bg-surface-2 text-success"
                        : "border-line bg-surface-2 text-warn"
                    }`}>
                      {h.status}
                    </span>
                  )}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="mt-12 border-t border-line pt-5 text-center">
        <p className="font-mono text-[10px] text-ink-3">
          discoveries are stored locally on this device
        </p>
      </div>
    </div>
  );
}
