"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { loadDiscovered } from "@/lib/mission-store";

export function DiscoveriesLink() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    setCount(loadDiscovered().length);
  }, []);

  if (count === null || count === 0) return null;

  return (
    <Link
      href="/discoveries"
      className="press mt-3 inline-flex items-center gap-1.5 font-mono text-[11px] text-info transition-colors hover:text-ink-1"
    >
      View discoveries ({count} saved)
      <ExternalLink className="size-3" />
    </Link>
  );
}
