// Adapted from liqui's Tabs (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
"use client";

import * as React from "react";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { NavLink, useIsCurrent } from "@/components/nav-link";
import { cn } from "@/lib/utils";

/**
 * liqui's Tabs: the strip is a plain groove and the indicator that travels in it
 * is the surface. Ours are links between routes and not tabs with panels, so
 * the indicator stands behind the current link, in the same item: it is in place
 * in the server's HTML and has its exact size, and on a change of route it
 * slides over from the link that was current.
 *
 * Only its position is animated. The kernel keys a lens on size, so a pill that
 * resized as it went would ask for a new one on every frame.
 */

/** The indicator's corner, as written; see the groove below. */
const INDICATOR_RADIUS = 11;
/** Of one line, as the classes below draw it. */
const TAB_H = "1.875rem";

const INDICATOR_GLASS = {
  // The groove lies on the page's flat grey, so there is nothing to bend, and
  // the default is all but invisible on it in Chromium.
  material: "clear",
  radius: INDICATOR_RADIUS,
  blur: 1,
  refraction: 44,
  bezel: 11,
} satisfies Partial<LiquiGlassProps>;

/**
 * The groove's corners are concentric with the indicator's. The groove is CSS
 * and cannot measure, so it repeats the kernel's decision from the tab's
 * height: the drawn radius, capped at half of it, on round corners from there.
 */
const CORNER_VARS = {
  "--lq-tab-drawn": `calc(${INDICATOR_RADIUS}px * var(--lq-corner-k))`,
  "--lq-tab-r": `min(var(--lq-tab-drawn), ${TAB_H} / 2)`,
  "--lq-tab-corner": `superellipse(calc(1.5 + 0.5 * sign(${TAB_H} / 2 - 0.5px - var(--lq-tab-drawn))))`,
} as React.CSSProperties;

interface Place {
  x: number;
  y: number;
}

/** Tells the list where the indicator now stands, for where it stood before. */
const MoveContext = React.createContext<(to: Place) => Place | null>(
  () => null
);

export function TabsList({
  className,
  style,
  ...props
}: React.ComponentProps<"ul">) {
  const last = React.useRef<Place>(null);
  const move = React.useCallback((to: Place) => {
    const from = last.current;
    last.current = to;
    return from;
  }, []);
  return (
    <MoveContext value={move}>
      <ul
        {...props}
        style={{ ...CORNER_VARS, ...style }}
        className={cn(
          "relative isolate flex w-full p-[3px]",
          "rounded-[calc(var(--lq-tab-r)+3px)] [corner-shape:var(--lq-tab-corner)]",
          "bg-[color-mix(in_srgb,var(--lq-text)_10%,transparent)]",
          "shadow-[inset_0_1px_2px_color-mix(in_srgb,var(--lq-text)_12%,transparent),inset_0_0_0_0.5px_var(--lq-rim-lo)]",
          className
        )}
      />
    </MoveContext>
  );
}

/**
 * Its width follows its words, where liqui's tabs are equal: thirds of a narrow
 * phone would break the longest name.
 */
export function TabsTab({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavLink>) {
  const isCurrent = useIsCurrent(props.href, props.exact);
  return (
    <li className="relative flex flex-auto">
      {isCurrent && <TabsIndicator />}
      <NavLink
        {...props}
        className={cn(
          "tap relative z-1 flex w-full cursor-default touch-manipulation items-center justify-center",
          "rounded-[var(--lq-tab-r)] px-3.5 py-[0.4375rem] [corner-shape:var(--lq-tab-corner)]",
          "text-center text-[0.8125rem] leading-tight font-medium wrap-anywhere normal-nums",
          "text-[var(--lq-text-dim)] transition-colors duration-150 outline-none select-none",
          "hover:text-[var(--lq-text)] aria-[current=page]:text-[var(--lq-text)]",
          "focus-visible:shadow-[inset_0_0_0_2px_var(--lq-accent)]",
          className
        )}
      >
        {children}
      </NavLink>
    </li>
  );
}

function TabsIndicator() {
  const ref = React.useRef<HTMLDivElement>(null);
  const move = React.useContext(MoveContext);
  React.useLayoutEffect(() => {
    const tab = ref.current?.closest("li");
    if (!tab) return;
    const from = move({ x: tab.offsetLeft, y: tab.offsetTop });
    if (!from) return;
    const x = from.x - tab.offsetLeft;
    const y = from.y - tab.offsetTop;
    // Not moved: React runs this twice while developing, and the second time
    // would call off the slide.
    if (!x && !y) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ref.current?.animate(
      { translate: [`${x}px ${y}px`, "0px 0px"] },
      { duration: 220, easing: "cubic-bezier(0.3, 1.05, 0.35, 1)" }
    );
  }, [move]);
  return (
    <LiquiGlass
      {...INDICATOR_GLASS}
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-0"
    />
  );
}
