// Segment: US card shops / singles sellers who take consignment. Format: animated ledger breakdown (research/AI_VIDEO_FORMATS.md, Pick 1).
// Every amount comes from the live demo's sample week (public/ui/waterfall.png); the running total is plain arithmetic of those rows.
import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { C, Chip, Drift, EndCard, FONT, MotifWipe, Pop, PopWords, Ring, SampleTag, UICard, easeOut, usePop } from "./kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const SOLD_VS_KEPT_FRAMES = 630;
const T = { intro: 90, ledgerEnd: 360, splitEnd: 450, keptEnd: 540 };

const money = (c: number) => (c < 0 ? "−" : "") + "$" + (Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// [label, cents, ring part on the waterfall card, local frame it lands]
const LINES: [string, number, string | null, number][] = [
  ["Sold", 538800, "sold", 8],
  ["Platform fees · from your file", -63174, "fees", 46],
  ["Refunds", -6057, "refunds", 84],
  ["Shipping you paid", -5391, null, 112],
  ["Consignors' share", -233994, "consignors", 140],
  ["Item costs, expenses, tips, other", -16580, null, 196],
];

const SegmentPill: React.FC<{ text: string; delay: number; dark?: boolean }> = ({ text, delay, dark }) => (
  <Pop delay={delay} style={{ position: "absolute", right: 80, top: 120, zIndex: 40 }}>
    <div style={{ fontFamily: FONT, fontSize: 22, fontWeight: 800, letterSpacing: "0.08em", color: dark ? C.ink : C.white, background: dark ? C.white : C.ink, borderRadius: 999, padding: "9px 18px" }}>{text}</div>
  </Pop>
);

const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const lift = usePop(10, 240, 13);
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Drift amount={0.8}>
        <SampleTag dark delay={4} />
        <SegmentPill text="CARD SHOPS" delay={8} dark />
        <UICard name="waterfall" width={900} style={{ left: 90, top: 1180, opacity: interpolate(f, [0, 6], [0, 1], clamp), transform: `translateY(${(1 - usePop(0, 200, 15)) * 300}px)` }}>
          {(k, p) => <Ring box={p.sold} k={k} delay={14} color={C.blue} pad={8} />}
        </UICard>
        <div style={{ position: "absolute", left: 0, right: 0, top: 330 + (1 - lift) * 760, display: "flex", justifyContent: "center", opacity: lift > 0.02 ? 1 : 0, transform: `scale(${0.5 + 0.5 * lift})` }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontStretch: "112%", fontSize: 190, color: C.white, letterSpacing: "-0.02em" }}>$5,388</div>
        </div>
        <div style={{ position: "absolute", left: 80, right: 80, top: 590 }}>
          <PopWords text="sold. Is that what you kept?" delay={18} stagger={4} size={112} align="center" accent={{ kept: C.green }} />
        </div>
      </Drift>
    </AbsoluteFill>
  );
};

const LedgerScene: React.FC = () => {
  const f = useCurrentFrame();
  const running = LINES.reduce((acc, [, c, , at]) => acc + (f >= at + 4 ? c : 0), 0);
  const lastAt = Math.max(...LINES.map(([, , , at]) => at + 4).filter((a) => a <= f), 0);
  const bump = interpolate(f - lastAt, [0, 4, 10], [1, 1.12, 1], clamp);
  const caption = f < 140 ? "Fees and refunds come off first." : f < 196 ? "Then your consignors' share." : "Then costs, tips, shipping.";
  const capKey = f < 140 ? 0 : f < 196 ? 1 : 2;
  const capStart = [4, 140, 196][capKey];
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
        <SampleTag />
        <SegmentPill text="CARD SHOPS" delay={0} />
        <div style={{ position: "absolute", left: 80, right: 80, top: 205 }} key={capKey}>
          <Sequence from={capStart} layout="none">
            <PopWords text={caption} delay={0} stagger={3} size={74} color={C.ink} />
          </Sequence>
        </div>
        {/* Our ledger strip (motion graphic), fed only by the demo rows below */}
        <div style={{ position: "absolute", left: 80, right: 80, top: 400, background: C.white, borderRadius: 28, padding: "26px 34px", boxShadow: "0 20px 60px rgba(23,33,49,.14)", fontFamily: FONT }}>
          {LINES.map(([label, c, , at], i) => {
            const s = interpolate(f, [at, at + 10], [0, 1], { ...clamp, easing: easeOut });
            return (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", height: 58, opacity: s, transform: `translateX(${(1 - s) * 60}px)`, borderBottom: i < LINES.length - 1 ? "2px solid #E3E8EF" : "none" }}>
                <span style={{ fontSize: 34, fontWeight: i === 0 ? 750 : 550, color: C.ink }}>{label}</span>
                <span style={{ fontSize: 38, fontWeight: 750, color: c > 0 ? C.ink : label.startsWith("Consignors") ? C.blue : C.red, fontVariantNumeric: "tabular-nums" }}>{money(c)}</span>
              </div>
            );
          })}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 14, paddingTop: 14, borderTop: `4px solid ${C.ink}` }}>
            <span style={{ fontSize: 38, fontWeight: 800, color: C.ink }}>Running total</span>
            <span style={{ fontSize: 56, fontWeight: 800, color: C.green, fontVariantNumeric: "tabular-nums", display: "inline-block", transformOrigin: "100% 50%", transform: `scale(${bump})` }}>{money(running)}</span>
          </div>
        </div>
        {/* The real overview rows from the live demo */}
        <UICard name="waterfall" width={820} style={{ left: 130, top: 1010 }}>
          {(k, p) => (
            <>
              <Ring box={p.sold} k={k} delay={4} pad={6} />
              <Ring box={p.fees} k={k} delay={44} pad={6} color={C.red} />
              <Ring box={p.refunds} k={k} delay={82} pad={6} color={C.red} />
              <Ring box={p.consignors} k={k} delay={138} pad={6} color={C.blue} />
            </>
          )}
        </UICard>
      </Drift>
    </AbsoluteFill>
  );
};

const SplitScene: React.FC = () => (
  <AbsoluteFill style={{ background: C.canvas }}>
    <Drift>
      <SampleTag />
      <SegmentPill text="CARD SHOPS" delay={0} />
      <div style={{ position: "absolute", left: 80, right: 80, top: 205 }}>
        <PopWords text="Split after Whatnot fees, in writing." delay={4} stagger={3} size={76} color={C.ink} accent={{ after: "rgba(47,85,200,.18)" }} />
      </div>
      <UICard name="consignor_marcus" width={860} style={{ left: 110, top: 560, transform: `scale(${0.85 + 0.15 * usePop(2, 200, 15)})` }}>
        {(k, p) => (
          <>
            <Ring box={p.split} k={k} delay={20} color={C.blue} pad={8} />
            <Ring box={p.owed} k={k} delay={40} color={C.blue} pad={8} />
          </>
        )}
      </UICard>
      <Chip text="Printed on every statement" delay={52} color={C.ink} rotate={-3} style={{ left: 100, top: 1720 }} size={44} />
    </Drift>
  </AbsoluteFill>
);

const KeptScene: React.FC = () => {
  const f = useCurrentFrame();
  const stamp = usePop(30, 260, 11);
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
        <SampleTag />
        <SegmentPill text="CARD SHOPS" delay={0} />
        <div style={{ position: "absolute", left: 80, right: 80, top: 205 }}>
          <PopWords text="Kept so far: $2,136.04" delay={4} stagger={3} size={84} color={C.ink} accent={{ "$213604": "rgba(10,107,74,.18)" }} />
        </div>
        <UICard name="kept_card" width={900} style={{ left: 90, top: 640, opacity: interpolate(f, [0, 8], [0, 1], clamp) }}>
          {(k, p) => <Ring box={p.incomplete} k={k} delay={20} color={C.red} pad={8} />}
        </UICard>
        <div style={{ position: "absolute", left: 160, top: 1380, transform: `scale(${stamp}) rotate(${-8 * stamp}deg)`, opacity: stamp > 0.02 ? 1 : 0 }}>
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: C.red, border: `8px solid ${C.red}`, borderRadius: 18, padding: "14px 34px", letterSpacing: "0.04em", background: "rgba(255,255,255,.85)" }}>NOT FINAL</div>
          <div style={{ fontFamily: FONT, fontWeight: 650, fontSize: 38, color: C.ink, marginTop: 18 }}>25 items have no cost yet.</div>
        </div>
      </Drift>
    </AbsoluteFill>
  );
};

export const SoldVsKept: React.FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    <Sequence durationInFrames={T.intro}><Intro /></Sequence>
    <Sequence from={T.intro} durationInFrames={T.ledgerEnd - T.intro}><LedgerScene /></Sequence>
    <Sequence from={T.ledgerEnd} durationInFrames={T.splitEnd - T.ledgerEnd}><SplitScene /></Sequence>
    <Sequence from={T.splitEnd} durationInFrames={T.keptEnd - T.splitEnd}><KeptScene /></Sequence>
    <Sequence from={T.keptEnd}><EndCard start={0} /></Sequence>
    <MotifWipe at={T.intro} />
    <MotifWipe at={T.ledgerEnd} />
    <MotifWipe at={T.splitEnd} />
    <MotifWipe at={T.keptEnd} />
  </AbsoluteFill>
);
