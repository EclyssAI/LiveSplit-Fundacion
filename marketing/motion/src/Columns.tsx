// Segment: US TCG singles sellers who consign (Pokémon-led). Format: before/after, our own example sheet vs. the real
// statement view (research/AI_VIDEO_FORMATS.md, Pick 2). The sheet is a labelled illustration with sample names only;
// everything below it is real UI from the live demo (sample data). No timer, no speed claim.
import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { C, Chip, Drift, EndCard, FONT, MotifWipe, Pop, PopWords, Ring, SampleTag, UICard, easeOut, usePop } from "./kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const COLUMNS_FRAMES = 690;
const T = { intro: 90, sheetEnd: 420, closeEnd: 510, closedEnd: 600 };

const Pill: React.FC<{ text: string; delay: number; dark?: boolean; style?: React.CSSProperties; bg?: string }> = ({ text, delay, dark, style, bg }) => (
  <Pop delay={delay} style={{ position: "absolute", zIndex: 40, ...style }}>
    <div style={{ fontFamily: FONT, fontSize: 22, fontWeight: 800, letterSpacing: "0.08em", color: dark ? C.ink : C.white, background: bg ?? (dark ? C.white : C.ink), borderRadius: 999, padding: "9px 18px" }}>{text}</div>
  </Pop>
);
const SEG = "TCG SINGLES";

const Intro: React.FC = () => {
  const up = usePop(0, 170, 16);
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Drift amount={0.8}>
        <SampleTag dark delay={4} />
        <Pill text={SEG} delay={8} dark style={{ right: 80, top: 120 }} />
        <div style={{ position: "absolute", left: 80, right: 80, top: 300 }}>
          <PopWords text="One stream. Every consignor. Who gets what?" delay={6} stagger={5} size={128} align="center" accent={{ Every: C.blue, what: C.green }} />
        </div>
        <UICard name="by_show" width={820} style={{ left: 130, top: 1060, transform: `translateY(${(1 - up) * 500}px)` }}>
          {(k, p) => <Ring box={p.pokemon} k={k} delay={30} color={C.blue} pad={6} />}
        </UICard>
        <Chip text="Sample show" delay={40} color={C.blue} rotate={-4} style={{ right: 110, top: 1010 }} size={40} />
      </Drift>
    </AbsoluteFill>
  );
};

// ---- Our example sheet (illustration) ----
const COLS = ["Owner", "Split", "Fee", "Refund", "Owed"];
const W = [300, 130, 130, 150, 150];
const typed = (text: string, f: number, a: number, b: number) => text.slice(0, Math.round(interpolate(f, [a, b], [0, text.length], clamp)));

const Sheet: React.FC = () => {
  const f = useCurrentFrame();
  const fade = interpolate(f, [300, 322], [1, 0.25], clamp);
  const caret = Math.floor(f / 8) % 2 === 0;
  const q = (at: number) => <span style={{ display: "inline-block", color: C.red, fontWeight: 800, transform: `scale(${interpolate(f, [at, at + 6], [0, 1], { ...clamp, easing: easeOut })})` }}>?</span>;
  const rows: { cells: React.ReactNode[] }[] = [
    { cells: [typed("Marcus R. (sample)", f, 26, 56), typed("70/30", f, 60, 68), f >= 76 ? q(76) : "", f >= 84 ? q(84) : "", f >= 92 ? q(92) : ""] },
    { cells: [typed("Tasha K. (sample)", f, 100, 126), typed("60/40", f, 130, 138), f >= 144 ? q(144) : "", f >= 150 ? q(150) : "", f >= 156 ? q(156) : ""] },
  ];
  const active = f < 72 ? [0, f < 58 ? 0 : 1] : f < 140 ? [1, f < 128 ? 0 : 1] : [-1, -1];
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 470, opacity: fade, fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 0, top: -54, fontSize: 24, fontWeight: 800, letterSpacing: "0.08em", color: "#8A5A00", background: "#FDF3D8", padding: "8px 16px", borderRadius: 999 }}>OUR EXAMPLE SHEET</div>
      <div style={{ background: C.white, borderRadius: 18, overflow: "hidden", border: "2px solid #D4DAE2", boxShadow: "0 18px 50px rgba(23,33,49,.12)" }}>
        <div style={{ display: "flex", background: "#F5F7FA", borderBottom: "2px solid #D4DAE2" }}>
          {COLS.map((c, i) => {
            const pulse = interpolate(f, [4 + i * 4, 10 + i * 4, 18 + i * 4], [0, 1, 0], clamp);
            return (
              <div key={c} style={{ width: W[i], padding: "18px 16px", fontSize: 32, fontWeight: 800, color: C.ink, borderRight: i < 4 ? "2px solid #E3E8EF" : "none", background: `rgba(47,85,200,${0.18 * pulse})`, transform: `scale(${1 + 0.06 * pulse})` }}>{c}</div>
            );
          })}
        </div>
        {rows.map((r, ri) => (
          <div key={ri} style={{ display: "flex", borderBottom: "2px solid #E3E8EF", height: 76 }}>
            {r.cells.map((cell, ci) => (
              <div key={ci} style={{ width: W[ci], padding: "18px 16px", fontSize: 31, color: C.ink, borderRight: ci < 4 ? "2px solid #E3E8EF" : "none", outline: active[0] === ri && active[1] === ci ? `4px solid ${C.blue}` : "none", outlineOffset: -4, whiteSpace: "nowrap", overflow: "hidden" }}>
                {cell}
                {active[0] === ri && active[1] === ci && caret ? <span style={{ borderLeft: `3px solid ${C.ink}`, marginLeft: 2 }} /> : null}
              </div>
            ))}
          </div>
        ))}
        <div style={{ height: 76 }} />
      </div>
    </div>
  );
};

/** Real UI card shown through a window (top part only), so the type stays large. */
const Window: React.FC<{ top: number; height: number; children: React.ReactNode; dim: number }> = ({ top, height, children, dim }) => (
  <div style={{ position: "absolute", left: 90, width: 900, top, height, borderRadius: 28, overflow: "hidden", opacity: 0.35 + 0.65 * dim, boxShadow: "0 24px 70px rgba(23,33,49,.18)" }}>{children}</div>
);

const SheetScene: React.FC = () => {
  const f = useCurrentFrame();
  const lit = interpolate(f, [160, 178], [0, 1], { ...clamp, easing: easeOut });
  const second = f >= 160;
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
        <SampleTag />
        <Pill text={SEG} delay={0} style={{ right: 80, top: 120 }} />
        <div style={{ position: "absolute", left: 80, right: 80, top: 205 }} key={second ? 1 : 0}>
          <Sequence from={second ? 160 : 2} layout="none">
            <PopWords text={second ? "Same columns. Filled from the report." : "Same five columns. Every Monday."} delay={0} stagger={3} size={72} color={C.ink} />
          </Sequence>
        </div>
        <Sheet />
        <Window top={880 + (1 - lit) * 40} height={510} dim={lit}>
          <UICard name="consignor_marcus" width={900} style={{ left: 0, top: 0, boxShadow: "none" }}>
            {(k, p) => (
              <>
                <Ring box={p.owed} k={k} delay={186} color={C.blue} pad={8} />
              </>
            )}
          </UICard>
        </Window>
        <Window top={1414 + (1 - lit) * 60} height={440} dim={lit}>
          <UICard name="consignor_tasha" width={900} style={{ left: 0, top: 0, boxShadow: "none" }}>
            {(k, p) => <Ring box={p.owed} k={k} delay={206} color={C.blue} pad={8} />}
          </UICard>
        </Window>
        <Chip text="70/30 after fees" delay={194} color={C.ink} rotate={-3} style={{ right: 100, top: 856 }} size={40} />
        <Chip text="60/40 on sale price" delay={214} color={C.ink} rotate={3} style={{ right: 100, top: 1390 }} size={40} />
      </Drift>
    </AbsoluteFill>
  );
};

const CloseScene: React.FC = () => (
  <AbsoluteFill style={{ background: C.canvas }}>
    <Drift>
      <SampleTag />
      <Pill text={SEG} delay={0} style={{ right: 80, top: 120 }} />
      <div style={{ position: "absolute", left: 80, right: 80, top: 205 }}>
        <PopWords text="Close the week. Both statements." delay={4} stagger={3} size={78} color={C.ink} />
      </div>
      <UICard name="close_dialog" width={860} style={{ left: 110, top: 560, transform: `scale(${0.8 + 0.2 * usePop(2, 220, 14)})` }}>
        {(k, p) => (
          <>
            <Ring box={p.list} k={k} delay={18} color={C.blue} pad={8} />
            <Ring box={p.confirm} k={k} delay={40} color={C.ink} pad={8} />
          </>
        )}
      </UICard>
    </Drift>
  </AbsoluteFill>
);

const ClosedScene: React.FC = () => (
  <AbsoluteFill style={{ background: C.canvas }}>
    <Drift>
      <SampleTag />
      <Pill text={SEG} delay={0} style={{ right: 80, top: 120 }} />
      <div style={{ position: "absolute", left: 80, right: 80, top: 205 }}>
        <PopWords text="Closed statements don't change." delay={4} stagger={3} size={78} color={C.ink} accent={{ "don't": "rgba(10,107,74,.18)" }} />
      </div>
      <UICard name="closed_statements" width={900} style={{ left: 90, top: 640, transform: `translateY(${(1 - usePop(0, 200, 15)) * 120}px)` }}>
        {(k, p) => <Ring box={p.paid} k={k} delay={20} color={C.green} pad={8} />}
      </UICard>
      <Chip text="Late refunds go on the next one" delay={36} color={C.red} rotate={-3} style={{ left: 90, top: 1460 }} size={44} />
    </Drift>
  </AbsoluteFill>
);

export const Columns: React.FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    <Sequence durationInFrames={T.intro}><Intro /></Sequence>
    <Sequence from={T.intro} durationInFrames={T.sheetEnd - T.intro}><SheetScene /></Sequence>
    <Sequence from={T.sheetEnd} durationInFrames={T.closeEnd - T.sheetEnd}><CloseScene /></Sequence>
    <Sequence from={T.closeEnd} durationInFrames={T.closedEnd - T.closeEnd}><ClosedScene /></Sequence>
    <Sequence from={T.closedEnd}><EndCard start={0} /></Sequence>
    <MotifWipe at={T.intro} />
    <MotifWipe at={T.sheetEnd} />
    <MotifWipe at={T.closeEnd} />
    <MotifWipe at={T.closedEnd} />
  </AbsoluteFill>
);
