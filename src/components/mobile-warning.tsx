"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Monitor, X } from "lucide-react";

const MOBILE_BREAKPOINT = 768;

export function MobileWarning() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const check = () => setShow(window.innerWidth < MOBILE_BREAKPOINT);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // The home page is mobile-friendly; only warn on other pages.
  if (!show || pathname === "/") return null;

  return (
    <div className="fixed inset-x-0 top-0 z-50 border-b border-line bg-surface-2 px-4 py-3 backdrop-blur-sm">
      <div className="mx-auto flex max-w-4xl items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Monitor className="mt-0.5 size-4 shrink-0 text-ink-3" />
          <div>
            <p className="text-[13px] font-semibold text-ink-1">Desktop experience recommended</p>
            <p className="text-[12px] leading-5 text-ink-2">
              Mission control is optimized for a wider screen. The home page is mobile-friendly, but
              live browser missions work best on desktop.
            </p>
          </div>
        </div>
        <button
          onClick={() => setShow(false)}
          className="shrink-0 rounded p-1 text-ink-3 transition-colors hover:bg-surface-3 hover:text-ink-1"
          aria-label="Dismiss"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
