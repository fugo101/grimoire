// Adapted from liqui's Tab Bar (MIT, © 2026 Fan Li, see THIRD_PARTY_NOTICES.md).
// The springs live outside React, in refs, and are kept as liqui wrote them.
/* eslint-disable react-hooks/refs, react-hooks/set-state-in-effect, react-hooks/immutability */
"use client";

import * as React from "react";
import { LiquiGlass, type LiquiGlassProps } from "@liqui-design/glass";

import { NavLink } from "@/components/nav-link";
import {
  buildLensMaps,
  createSpringLoop,
  LensFilter,
  LIP,
  lerp,
  resolveLens,
  useLensLight,
  spring,
  supportsRefraction,
  type LensMaps,
  type LensOptics,
  type LensScale,
} from "@/lib/lens";
import { cn } from "@/lib/utils";

/**
 * liqui's TabBar, the iOS floating tab bar, holding links instead of tabs.
 *
 * The selection pill inside the bar is glass too. A lens on a *frosted* parent
 * has nothing but a wash to bend, so the bar runs at a low `frost`: the page
 * arrives behind the pill with its edges intact. At rest the pill is a soft
 * highlight. Pressed, it swells, its fill thins and the refraction opens up.
 *
 * What differs: ours switches routes, so it is a list of links, right in the
 * server's HTML and working before any script, with `aria-current` as the
 * state. Until the pill has been placed the current link draws its own
 * highlight. liqui's search button and badges are left out, and so are icons.
 */

/** The item's height at the usual size, until it has been measured. */
const ITEM_H = 46;

/**
 * A nearly clear pane, and the number that matters is `frost`: it buys tint and
 * blur together, and blur is what would take the edges out of the backdrop
 * before the pill gets to bend them.
 */
const BAR_GLASS = {
  // More than half of any height, so a capsule before it is measured too.
  radius: 999,
  blur: 0.2,
  frost: 0.16,
  refraction: 64,
  bezel: 17,
} satisfies Partial<LiquiGlassProps>;

/* -------------------------------------------------------------------------- */
/* Pill optics                                                                 */
/* -------------------------------------------------------------------------- */

/** Band width and edge displacement, as fractions of the pill's own box. */
const PILL_BEZEL = 0.413;
const PILL_PEAK = 0.3196;
/** Fraction of the peak the lens runs at, released and held. */
const REST_RATIO = 0.14;
const PRESS_RATIO = 1;
/**
 * The gentlest dome of the lens controls. The pill is wide and sits over the
 * item's own icon and label, so a strong dome would magnify the very content
 * you are pressing; this is enough to round the window into a drop.
 */
const PILL_OPTICS: Required<LensOptics> = { curvature: 0.2, dispersion: 0.12 };
/**
 * The highlight over the lens: a selected tab at rest, a window under a press.
 *
 * Full strength at rest, and it has to be. `--lq-highlight` is 0.5 white on a
 * light theme and 0.18 on a dark one, which is exactly the relationship the
 * platform uses — a white pill on a grey bar, a lighter grey pill on a dark
 * one. Taking a fraction of that, as this did, left 0.13 white on dark: a
 * selected tab you had to go looking for.
 */
const REST_FILL = 1;
const PRESS_FILL = 0.08;

const clamp = (value: number, min: number, max: number) =>
  value < min ? min : value > max ? max : value;
/**
 * Swell under a finger. Capped by the bar rather than by taste: at 1.16 a 46px
 * pill reaches 53px inside a 58px bar, so it grows visibly and still never
 * breaks the capsule it lives in.
 */
const PRESS_SCALE = 1.16;
/** How far a pressed item's contents sink. */
const PRESS_SINK = 0.1;

/**
 * How far the pill stretches at speed, and the speed that gets it there.
 *
 * Tied to the spring's own velocity rather than to a keyframe, so a hop between
 * neighbours barely deforms and a jump across the bar deforms a lot — which is
 * what the eye expects of something with mass.
 */
const STRETCH_MAX = 0.2;
const STRETCH_SPEED = 2600;

/* -------------------------------------------------------------------------- */
/* The pill                                                                    */
/* -------------------------------------------------------------------------- */

interface PillHandle {
  /** Move the pill's box. `jump` places it without travelling. */
  place(x: number, w: number, jump?: boolean): void;
  press(on: boolean): void;
}

/**
 * A lens that can be moved and pressed.
 *
 * It owns its own maps, filter and springs, so that a press or a slide never
 * renders the bar.
 */
interface PillProps {
  height: number;
  lens?: boolean | LensOptics;
}

const Pill = React.forwardRef<PillHandle, PillProps>(function Pill(
  { height, lens = true },
  forwarded
) {
  const optics = resolveLens(lens, PILL_OPTICS);
  const enabled = optics !== null;
  const curvature = optics?.curvature ?? 0;
  const dispersion = optics?.dispersion ?? 0;
  const lightAngle = useLensLight();
  const filterId = `lq-tabpill-${React.useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const elementRef = React.useRef<HTMLSpanElement | null>(null);
  const scaleRef = React.useRef<LensScale | null>(null);
  const hasLens = React.useRef(false);
  const [maps, setMaps] = React.useState<LensMaps | null>(null);
  /** The width the maps were built for; the pill only ever resizes on layout. */
  const [width, setWidth] = React.useState(0);

  const engine = React.useRef({
    x: spring(520, 40),
    w: spring(520, 40),
    /**
     * Softer than it wants to be, on purpose. A stiffer press spring covers a
     * quarter of its travel in the first frame, and a quarter of a 16% swell is
     * a scale jumping 4% between two frames with nothing in between — which
     * does not read as fast, it reads as a flash.
     */
    press: spring(900, 46),
    /**
     * The deformation follows the travel rather than being computed from it.
     *
     * Reading the stretch straight off the position spring's velocity was the
     * flicker: a spring released against a 200px target is already doing
     * 1700px/s one frame later, which saturates the mapping immediately, so the
     * pill snapped from round to fully stretched between two frames. Running it
     * through a spring of its own gives the deformation the ramp the motion
     * itself has.
     */
    stretch: spring(520, 44),
    placed: false,
  }).current;

  const paint = React.useCallback(() => {
    const { x, w, press, stretch } = engine;
    const el = elementRef.current;
    // Aimed here and integrated by the loop, so it can only ever ease toward
    // the speed the pill is actually doing.
    stretch.target = Math.min(
      Math.abs(x.velocity) / STRETCH_SPEED,
      STRETCH_MAX
    );
    if (el) {
      const s = stretch.value;
      const swell = lerp(1, PRESS_SCALE, press.value);
      el.style.translate = `${x.value}px 0`;
      el.style.width = `${w.value}px`;
      el.style.scale = `${(1 + s) * swell} ${(1 - s * 0.45) * swell}`;
      el.style.opacity = engine.placed ? "1" : "0";
      // Clamped, and it has to be.
      //
      // `press` is underdamped on purpose — the overshoot is what makes the
      // release feel sprung — so on the way back it goes a little past zero and
      // this lerp comes out just above `REST_FILL`. Every other consumer of an
      // overshooting spring absorbs that quietly: `scale` and the displacement
      // `scale` take any number, and CSS clamps `opacity` itself.
      // `color-mix()` is the one that does not. A percentage outside 0–100% is
      // not clamped, it is *invalid*, and an invalid value drops the whole
      // declaration — so the pill's fill vanished entirely for the ~165ms the
      // spring spent above 100%, then snapped back on the frame it crossed
      // under. That was the flicker, and it read as the dark half of the pill
      // blinking because losing the fill is what uncovers the bar behind it.
      const fill = clamp(lerp(REST_FILL, PRESS_FILL, press.value), 0, 1);
      el.style.backgroundColor = `color-mix(in srgb, var(--lq-highlight) ${fill * 100}%, transparent)`;
    }
    scaleRef.current?.set(
      PILL_PEAK * height * lerp(REST_RATIO, PRESS_RATIO, press.value)
    );
  }, [engine, height]);

  const paintRef = React.useRef(paint);
  paintRef.current = paint;
  const loopRef = React.useRef<ReturnType<typeof createSpringLoop> | null>(
    null
  );
  loopRef.current ??= createSpringLoop(
    [engine.x, engine.w, engine.press, engine.stretch],
    () => paintRef.current()
  );
  const loop = loopRef.current;

  // Maps are keyed on size, so they are built once per box the pill settles at.
  // Every item in a bar is the same width, so in practice that is once.
  React.useEffect(() => {
    if (!enabled || width === 0 || !supportsRefraction()) return;
    hasLens.current = true;
    setMaps(
      buildLensMaps({
        width,
        height,
        radius: height / 2,
        bezel: PILL_BEZEL * (height / 2),
        surface: LIP,
        curvature,
        lightAngle,
        dpr: Math.min(window.devicePixelRatio || 1, 3),
      })
    );
  }, [curvature, enabled, height, lightAngle, width]);

  React.useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    loop.reduced = motion.matches;
    const onMotion = () => (loop.reduced = motion.matches);
    motion.addEventListener("change", onMotion);
    return () => {
      motion.removeEventListener("change", onMotion);
      loop.stop();
    };
  }, [loop]);

  React.useImperativeHandle(
    forwarded,
    () => ({
      place(x, w, jump) {
        setWidth(w);
        if (jump || !engine.placed) {
          engine.placed = true;
          engine.x.value = engine.x.target = x;
          engine.w.value = engine.w.target = w;
          paint();
          return;
        }
        loop.settle(engine.x, x);
        loop.settle(engine.w, w);
      },
      press(on) {
        loop.settle(engine.press, on ? 1 : 0);
      },
    }),
    [engine, loop, paint]
  );

  return (
    <>
      {maps && (
        <LensFilter
          id={filterId}
          maps={maps}
          width={width}
          height={height}
          scale={PILL_PEAK * height * REST_RATIO}
          blur={0}
          specularOpacity={0.42}
          specularSaturation={5}
          dispersion={dispersion}
          scaleRef={scaleRef}
        />
      )}
      <span
        ref={elementRef}
        aria-hidden
        style={{
          height,
          borderRadius: height / 2,
          opacity: 0,
          ...(maps
            ? {
                backdropFilter: `url(#${filterId})`,
                WebkitBackdropFilter: `url(#${filterId})`,
              }
            : null),
        }}
        className={cn(
          "pointer-events-none absolute top-0 left-0 z-0",
          "shadow-[inset_0_1px_0_var(--lq-rim-hi),inset_0_0_0_0.5px_var(--lq-rim-lo)]"
        )}
      />
    </>
  );
});

/* -------------------------------------------------------------------------- */
/* Bar                                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Where the bar and what stands beside it float on a phone; from `desk` up it
 * is not there and they stand in the page. Under 18rem of width, which is very
 * large text, it is one solid strip attached to the foot of the screen.
 *
 * Its measures are in app.css under "The phone's bar". A tap beside the pieces
 * goes to the page under them.
 */
export function TabBarDock({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("dock", className)} {...props}>
      <div className="dock-row">
        <div className="absolute inset-0 -top-3.5 -z-10 melt desk:hidden @max-[18rem]/dock:hidden" />
        {children}
      </div>
    </div>
  );
}

/**
 * How long the pill waits on a link for its screen. The screen's arrival is
 * what normally ends the wait; this is for one that never comes.
 */
const NAVIGATION_MS = 30_000;
/**
 * How long it waits on a link the finger was lifted from for the click. iOS
 * can send that some tens of milliseconds later, and not at all if it took the
 * touch for something else.
 */
const CLICK_MS = 500;

export function TabBar({
  glass,
  lens,
  className,
  children,
}: {
  /** Overrides for the bar's own glass (radius, refraction, bezel…). */
  glass?: Partial<LiquiGlassProps>;
  /** The selection pill's lens. `false` keeps a plain highlight. */
  lens?: boolean | LensOptics;
  className?: string;
  /** `TabBarItem`s. */
  children: React.ReactNode;
}) {
  const rowRef = React.useRef<HTMLDivElement | null>(null);
  const pill = React.useRef<PillHandle>(null);
  const [itemHeight, setItemHeight] = React.useState(ITEM_H);
  const [placed, setPlaced] = React.useState(false);
  /** The item under the finger, and the content span that sinks with it. */
  const pressedItem = React.useRef<HTMLElement | null>(null);
  const sunk = React.useRef<HTMLElement | null>(null);
  /** The link a tap is on its way to: a route takes longer than a tab. */
  const going = React.useRef<HTMLElement | null>(null);
  /** The one wait there is: a second would end the next tap's too early. */
  const waiting = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  /**
   * Where the pill belongs right now: under the finger if there is one, on the
   * link being followed, on the current one otherwise. Released somewhere else
   * the press never activates, and this puts the pill back.
   */
  const settle = React.useCallback((target?: HTMLElement | null) => {
    const item =
      target ??
      going.current ??
      rowRef.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (!item || item.offsetWidth === 0) return;
    setItemHeight(item.offsetHeight);
    pill.current?.place(item.offsetLeft, item.offsetWidth);
    setPlaced(true);
  }, []);

  /** Sets the link the pill waits on, and for how long at most; null for none. */
  const goTo = React.useCallback(
    (item: HTMLElement | null, ms = 0) => {
      clearTimeout(waiting.current);
      going.current = item;
      if (!item) return;
      waiting.current = setTimeout(() => {
        going.current = null;
        if (!pressedItem.current) settle();
      }, ms);
    },
    [settle]
  );

  // Before the paint, so the highlight changes hands unseen.
  React.useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    settle();
    const observer = new MutationObserver(() => {
      goTo(null);
      if (!pressedItem.current) settle();
    });
    observer.observe(row, {
      attributes: true,
      subtree: true,
      attributeFilter: ["aria-current"],
    });
    // A font swap or a container resize moves every box under the pill without
    // touching a single attribute.
    const resize = new ResizeObserver(() => settle());
    resize.observe(row);
    for (const item of row.querySelectorAll("[data-tabbar-press]"))
      resize.observe(item);
    return () => {
      observer.disconnect();
      resize.disconnect();
      clearTimeout(waiting.current);
    };
  }, [goTo, settle]);

  const release = React.useCallback(
    (event: PointerEvent) => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      pill.current?.press(false);
      if (sunk.current) sunk.current.style.scale = "1";
      const item = pressedItem.current;
      pressedItem.current = null;
      sunk.current = null;
      // Lifted on the link it pressed, the finger has chosen it, and the pill
      // stays there until the click says so too. Waiting for the click alone
      // took the pill back to the old link and then forward again. Where the
      // finger is has to be asked: a touch keeps its first element as target.
      if (
        event.type === "pointerup" &&
        item?.contains(document.elementFromPoint(event.clientX, event.clientY))
      )
        goTo(item, CLICK_MS);
      settle();
    },
    [goTo, settle]
  );

  const onPointerDown = (event: React.PointerEvent) => {
    if (event.button !== 0) return;
    const item = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-tabbar-press]"
    );
    if (!item) return;
    if (sunk.current) sunk.current.style.scale = "1";
    pressedItem.current = item;
    sunk.current = item.firstElementChild as HTMLElement | null;
    if (sunk.current) sunk.current.style.scale = `${1 - PRESS_SINK}`;
    settle(item);
    pill.current?.press(true);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
  };

  const onClick = (event: React.MouseEvent) => {
    // The router prevents the default of a click it follows itself, and leaves
    // one that opens a new tab alone.
    const item = event.defaultPrevented
      ? (event.target as HTMLElement).closest<HTMLElement>(
          "[data-tabbar-press]"
        )
      : null;
    goTo(item, NAVIGATION_MS);
    settle();
  };

  return (
    <LiquiGlass
      {...BAR_GLASS}
      {...glass}
      onPointerDown={onPointerDown}
      onClick={onClick}
      className={cn("min-w-0 select-none", className)}
      contentClassName="p-1.5 @max-[18rem]/dock:p-0"
    >
      {/* `isolate` keeps the pill's stacking inside the bar. It does not make an
          element a backdrop root, so the pill still reaches the page. */}
      <div
        ref={rowRef}
        data-placed={placed || undefined}
        // liqui's white pill has a bright blue word on it to tell it by. Ours is
        // navy beside near-black, so in the light the pill has to say it.
        className="group/tabbar relative isolate [--lq-highlight:var(--pill)] [--lq-rim-lo:var(--pill-rim)]"
      >
        <Pill ref={pill} height={itemHeight} lens={lens} />
        {/* From `desk` up the bar is as wide as its words ask, and still in
            equal parts. */}
        <ul className="flex items-stretch desk:grid desk:auto-cols-fr desk:grid-flow-col desk:whitespace-nowrap">
          {children}
        </ul>
      </div>
    </LiquiGlass>
  );
}

/**
 * Selection is a colour, not a brightness: every item sits at full contrast and
 * the current one turns accent. Dimming the others would cost legibility on
 * exactly the items someone is trying to navigate to.
 */
export function TabBarItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof NavLink>) {
  return (
    <li className="flex min-w-17 flex-1 @max-[24rem]/dock:min-w-0 @max-[24rem]/dock:flex-auto">
      <NavLink
        {...props}
        data-tabbar-press=""
        draggable={false}
        className={cn(
          "tap relative z-1 flex min-h-11.5 w-full cursor-default touch-manipulation items-center justify-center rounded-full px-3 @max-[24rem]/dock:px-1",
          "text-[var(--lq-text)] transition-colors duration-200 outline-none",
          "aria-[current=page]:text-[var(--lq-accent)]",
          "not-group-data-placed/tabbar:aria-[current=page]:bg-[var(--lq-highlight)]",
          "focus-visible:shadow-[inset_0_0_0_2px_var(--lq-accent)]",
          className
        )}
      >
        {/* The sink target. Scaling the link would move the box the pill is
            measured against, so the press scales its contents instead. */}
        <span className="pointer-events-none text-center text-[0.8125rem] leading-tight font-semibold transition-[scale] duration-150 @max-[11rem]/dock:text-[0.62rem]">
          {children}
        </span>
      </NavLink>
    </li>
  );
}
