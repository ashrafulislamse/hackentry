"use client";

import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";

/* Browser left, reasoning right. Draggable resizer on desktop
   (35–75%, double-click resets); stacked with a sticky-ish browser
   on tablet/mobile. */

export function SplitPane({ left, right }: { left: ReactNode; right: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [pct, setPct] = useState(60);

  const onMove = useCallback((e: ReactPointerEvent) => {
    if (!dragging.current || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    setPct(Math.min(75, Math.max(35, ((e.clientX - r.left) / r.width) * 100)));
  }, []);

  const stopDrag = useCallback(() => {
    dragging.current = false;
  }, []);

  return (
    <div
      ref={ref}
      className="flex h-full min-h-0 flex-col gap-3 lg:flex-row lg:gap-0"
      style={{ "--pane": `${pct}%` } as CSSProperties}
    >
      <div className="h-[45vh] min-h-0 shrink-0 lg:h-auto lg:w-[var(--pane)]">{left}</div>
      <div
        role="separator"
        aria-label="Resize panes"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={stopDrag}
        onPointerMove={onMove}
        onDoubleClick={() => setPct(60)}
        className="hidden w-2 shrink-0 cursor-col-resize items-center justify-center lg:flex"
      >
        <span className="h-10 w-px bg-line-strong transition-colors group-hover:bg-accent" />
      </div>
      <div className="min-h-0 flex-1 lg:min-w-0">{right}</div>
    </div>
  );
}
