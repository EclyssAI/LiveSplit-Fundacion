// ShowSplit motion kit: the brand motif (the slab label split 70/30, consignor blue / kept green) is the reveal device.
// Every element is a pure function of the frame (Remotion), so renders are deterministic.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/fonts";
import boxes from "../public/ui/boxes.json";

export const C = {
  ink: "#172131",
  canvas: "#ECEFF3",
  blue: "#2F55C8",
  green: "#0A6B4A",
  red: "#B3261E",
  soft: "#B9C7E6",
  white: "#FFFFFF",
};
export const FONT = "Archivo";
loadFont({ family: FONT, url: staticFile("archivo-latin-wdth-normal.woff2"), weight: "100 900", stretch: "62% 125%" });

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** Overshooting pop (scale 0 → ~1.12 → 1). */
export const usePop = (delay: number, stiffness = 260, damping = 13) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { stiffness, damping, mass: 0.7 } });
};

export const Pop: React.FC<{ delay: number; children: React.ReactNode; style?: React.CSSProperties; rotate?: number; from?: number }> = ({ delay, children, style, rotate = 0, from = 0 }) => {
  const s = usePop(delay);
  const f = useCurrentFrame();
  return (
    <div style={{ ...style, opacity: interpolate(f - delay, [0, 3], [0, 1], clamp), transform: `scale(${from + (1 - from) * s}) rotate(${rotate * (1 - s) + rotate * 0.0}deg)` }}>
      {children}
    </div>
  );
};

/** Words that pop in one after another (kinetic headline). */
export const PopWords: React.FC<{ text: string; delay: number; stagger?: number; size: number; color?: string; accent?: Record<string, string>; align?: "left" | "center" }> = ({ text, delay, stagger = 4, size, color = C.white, accent = {}, align = "left" }) => {
  const words = text.split(" ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: `${size * 0.08}px ${size * 0.26}px`, justifyContent: align === "center" ? "center" : "flex-start", fontFamily: FONT, fontWeight: 800, fontStretch: "110%", fontSize: size, lineHeight: 1.02, letterSpacing: "-0.015em", color }}>
      {words.map((w, i) => (
        <Word key={i} w={w} delay={delay + i * stagger} accent={accent[w.replace(/[?.!,]/g, "")]} size={size} />
      ))}
    </div>
  );
};

const Word: React.FC<{ w: string; delay: number; accent?: string; size: number }> = ({ w, delay, accent, size }) => {
  const s = usePop(delay, 300, 12);
  const f = useCurrentFrame();
  const chip = accent ? interpolate(f - delay - 3, [0, 7], [0, 1], { ...clamp, easing: easeOut }) : 0;
  return (
    <span style={{ position: "relative", display: "inline-block", transformOrigin: "50% 80%", transform: `translateY(${(1 - s) * size * 0.35}px) scale(${0.4 + 0.6 * s})`, opacity: interpolate(f - delay, [0, 2], [0, 1], clamp) }}>
      {accent ? (
        <span style={{ position: "absolute", left: -size * 0.12, right: -size * 0.12, top: size * 0.08, bottom: -size * 0.02, background: accent, borderRadius: size * 0.14, transformOrigin: "0 50%", transform: `scaleX(${chip})`, zIndex: 0 }} />
      ) : null}
      <span style={{ position: "relative", zIndex: 1 }}>{w}</span>
    </span>
  );
};

/** The motif wipe: blue (70%) and green (30%) bands rise to cover the frame, then lift away. `at` = full-cover frame. */
export const MotifWipe: React.FC<{ at: number; len?: number }> = ({ at, len = 9 }) => {
  const f = useCurrentFrame();
  const band = (lag: number) => {
    const inn = interpolate(f, [at - len + lag, at + lag], [0, 1], { ...clamp, easing: easeInOut });
    const out = interpolate(f, [at + 2 + lag, at + 2 + len + lag], [0, 1], { ...clamp, easing: easeInOut });
    return { top: `${100 - inn * 100}%`, bottom: `${out * 100}%` };
  };
  if (f < at - len - 2 || f > at + len + 8) return null;
  const b = band(0), g = band(2), k = band(4);
  return (
    <AbsoluteFill style={{ zIndex: 50, pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, width: "70%", top: b.top, bottom: b.bottom, background: C.blue }} />
      <div style={{ position: "absolute", left: "70%", right: 0, top: g.top, bottom: g.bottom, background: C.green }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: k.top, bottom: k.bottom, background: C.ink, opacity: 0.0 }} />
    </AbsoluteFill>
  );
};

/** Small persistent tag: honesty about sample data. */
export const SampleTag: React.FC<{ dark?: boolean; delay?: number }> = ({ dark = false, delay = 0 }) => (
  <Pop delay={delay} style={{ position: "absolute", left: 80, top: 120, zIndex: 40 }}>
    <div style={{ fontFamily: FONT, fontSize: 26, fontWeight: 700, letterSpacing: "0.08em", color: dark ? C.soft : C.ink, border: `2px solid ${dark ? "rgba(185,199,230,.5)" : "rgba(23,33,49,.35)"}`, borderRadius: 999, padding: "8px 20px" }}>
      SAMPLE DATA · LIVE DEMO
    </div>
  </Pop>
);

type BoxName = keyof typeof boxes;
type Part = [number, number, number, number];

/** A real UI screenshot as a floating card. Children receive the scale factor to place overlays on sub-elements. */
export const UICard: React.FC<{ name: BoxName; width: number; style?: React.CSSProperties; children?: (k: number, parts: Record<string, Part>) => React.ReactNode }> = ({ name, width, style, children }) => {
  const b = boxes[name] as unknown as { w: number; h: number; parts: Record<string, Part> };
  const k = width / b.w;
  return (
    <div style={{ position: "absolute", width, height: b.h * k, borderRadius: 28, background: C.white, boxShadow: "0 30px 80px rgba(23,33,49,.22), 0 6px 18px rgba(23,33,49,.12)", overflow: "visible", ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 28, overflow: "hidden" }}>
        <Img src={staticFile(`ui/${name}.png`)} style={{ width: "100%", height: "100%" }} />
      </div>
      {children ? children(k, b.parts) : null}
    </div>
  );
};

/** Rounded highlight ring that draws itself around a sub-element box. */
export const Ring: React.FC<{ box: Part; k: number; delay: number; color?: string; pad?: number; dur?: number }> = ({ box, k, delay, color = C.blue, pad = 14, dur = 12 }) => {
  const f = useCurrentFrame();
  const [x, y, w, h] = box.map((v) => v * k) as Part;
  const W = w + pad * 2, H = h + pad * 2, r = Math.min(22, H / 2);
  const per = 2 * (W + H);
  const p = interpolate(f - delay, [0, dur], [0, 1], { ...clamp, easing: easeOut });
  const glow = interpolate(f - delay, [dur - 2, dur + 8], [0, 1], clamp);
  return (
    <svg style={{ position: "absolute", left: x - pad - 4, top: y - pad - 4, overflow: "visible", zIndex: 5 }} width={W + 8} height={H + 8}>
      <rect x={4} y={4} width={W} height={H} rx={r} fill={color} fillOpacity={0.07 * glow} stroke={color} strokeWidth={6} strokeDasharray={per} strokeDashoffset={per * (1 - p)} strokeLinecap="round" />
    </svg>
  );
};

/** Marker sweep under a sub-element (multiply blend, like a highlighter). */
export const Marker: React.FC<{ box: Part; k: number; delay: number; color?: string }> = ({ box, k, delay, color = "rgba(47,85,200,.22)" }) => {
  const f = useCurrentFrame();
  const [x, y, w, h] = box.map((v) => v * k) as Part;
  const p = interpolate(f - delay, [0, 10], [0, 1], { ...clamp, easing: easeOut });
  return <div style={{ position: "absolute", left: x - 8, top: y - 4, width: (w + 16) * p, height: h + 8, background: color, borderRadius: 10, mixBlendMode: "multiply", zIndex: 4 }} />;
};

/** Callout chip that pops next to a card. */
export const Chip: React.FC<{ text: string; delay: number; color: string; style: React.CSSProperties; rotate?: number; size?: number }> = ({ text, delay, color, style, rotate = -4, size = 46 }) => {
  const s = usePop(delay, 320, 11);
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", zIndex: 30, ...style, opacity: interpolate(f - delay, [0, 2], [0, 1], clamp), transform: `translateY(${4 * Math.sin((f - delay) / 9)}px) scale(${s}) rotate(${rotate * s + 1.2 * Math.sin((f - delay) / 14)}deg)` }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: size, color: C.white, background: color, padding: `${size * 0.32}px ${size * 0.5}px`, borderRadius: size * 0.4, boxShadow: "0 14px 34px rgba(23,33,49,.28)", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

/** Slow camera move for a whole scene. */
export const Camera: React.FC<{ from: [number, number, number]; to: [number, number, number]; start: number; end: number; children: React.ReactNode }> = ({ from, to, start, end, children }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [start, end], [0, 1], { ...clamp, easing: easeInOut });
  const [s, x, y] = from.map((v, i) => v + (to[i] - v) * t);
  return <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: "50% 50%" }}>{children}</AbsoluteFill>;
};

/** Continuous, deterministic ambient motion so no frame holds still (reading time stays, the picture breathes). */
export const Drift: React.FC<{ amount?: number; children: React.ReactNode }> = ({ amount = 1, children }) => {
  const f = useCurrentFrame();
  const s = 1 + amount * (0.012 * Math.sin(f / 38) + 0.00012 * f);
  const y = amount * 7 * Math.sin(f / 27);
  const r = amount * 0.25 * Math.sin(f / 51);
  return <AbsoluteFill style={{ transform: `translateY(${y}px) scale(${s}) rotate(${r}deg)`, transformOrigin: "50% 45%" }}>{children}</AbsoluteFill>;
};

/** Ending card: motif + CTA. */
const EndStrip: React.FC<{ start: number }> = ({ start }) => {
  const f = useCurrentFrame() - start;
  const grow = interpolate(f, [0, 14], [0, 1], { ...clamp, easing: easeOut });
  const x = (f * 6) % 1080;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 26, display: "flex", transformOrigin: "0 0", transform: `scaleY(${grow})` }}>
      <div style={{ position: "absolute", left: x - 1080, width: 756, height: "100%", background: C.blue }} />
      <div style={{ position: "absolute", left: x - 324, width: 324, height: "100%", background: C.green }} />
      <div style={{ position: "absolute", left: x, width: 756, height: "100%", background: C.blue }} />
      <div style={{ position: "absolute", left: x + 756, width: 324, height: "100%", background: C.green }} />
    </div>
  );
};

export const EndCard: React.FC<{ start: number }> = ({ start }) => {
  const d = (n: number) => start + n;
  return (
    <AbsoluteFill style={{ background: C.ink, fontFamily: FONT }}>
      <EndStrip start={start} />
      <Drift amount={1.6}>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <Pop delay={d(2)} style={{ marginBottom: 90 }}>
        <Img src={staticFile("logo-inverse.svg")} style={{ width: 560 }} />
      </Pop>
      <Pop delay={d(9)}>
        <div style={{ background: C.white, color: C.ink, fontSize: 68, fontWeight: 800, fontStretch: "108%", padding: "34px 64px", borderRadius: 24 }}>Try the live demo</div>
      </Pop>
      <Pop delay={d(14)} style={{ marginTop: 44 }}>
        <div style={{ fontSize: 46, fontWeight: 600, color: C.soft }}>showsplit-demo.vercel.app</div>
      </Pop>
      <Pop delay={d(18)} style={{ marginTop: 80 }}>
        <div style={{ fontSize: 40, color: C.white, textAlign: "center", lineHeight: 1.3 }}>Weekly consignor statements<br />from your Whatnot report.</div>
      </Pop>
      </AbsoluteFill>
      </Drift>
      <div style={{ position: "absolute", bottom: 170, left: 90, right: 90, textAlign: "center", fontSize: 28, lineHeight: 1.45, color: "#9AA8C0" }}>
        Demo uses sample data. Planned $9.99/month, nothing charged now.<br />Independent tool. Not affiliated with Whatnot, Inc.
      </div>
    </AbsoluteFill>
  );
};
