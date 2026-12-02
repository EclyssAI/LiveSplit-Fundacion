// "The Late Refund" — motion reveal cut. Real UI from the live demo (sample data), brand-motif reveals, 3 s pop-up intro.
import React from "react";
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, Camera, Chip, Drift, EndCard, FONT, Marker, MotifWipe, Pop, PopWords, Ring, SampleTag, UICard, easeOut, usePop } from "./kit";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const LATE_REFUND_FRAMES = 705;

// Scene boundaries (frames @30 fps); the motif wipe fully covers the frame at each cut.
const T = { introEnd: 90, aEnd: 210, bcEnd: 480, dEnd: 600 };

const Headline: React.FC<{ text: string; delay?: number; accent?: Record<string, string>; color?: string; size?: number }> = ({ text, delay = 4, accent, color = C.ink, size = 88 }) => (
  <div style={{ position: "absolute", left: 80, right: 80, top: 210 }}>
    <PopWords text={text} delay={delay} size={size} color={color} accent={accent} stagger={3} />
  </div>
);

const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const tile = usePop(2, 220, 12);
  const bar = (d: number) => interpolate(f, [d, d + 9], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Drift amount={0.8}>
      <SampleTag dark delay={18} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 420, display: "flex", justifyContent: "center" }}>
        <div style={{ width: 230, height: 230, borderRadius: 40, background: "#22304A", transform: `scale(${tile}) rotate(${(1 - tile) * -12}deg)`, padding: 34, boxShadow: "0 30px 60px rgba(0,0,0,.35)" }}>
          <div style={{ display: "flex", height: 52, borderRadius: 12, overflow: "hidden" }}>
            <div style={{ flex: 70, background: C.blue, transformOrigin: "0 50%", transform: `scaleX(${bar(6)})` }} />
            <div style={{ width: 8 }} />
            <div style={{ flex: 30, background: C.green, transformOrigin: "0 50%", transform: `scaleX(${bar(10)})` }} />
          </div>
          <div style={{ marginTop: 22, height: 88, borderRadius: 14, border: "6px solid #ECEFF3", opacity: bar(13) }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 740 }}>
        <PopWords text="Refund after you paid?" delay={8} stagger={5} size={150} align="center" accent={{ Refund: C.red, paid: C.green }} />
      </div>
      <Pop delay={36} style={{ position: "absolute", left: 0, right: 0, top: 1300, textAlign: "center" }}>
        <div style={{ fontFamily: FONT, fontSize: 52, fontWeight: 600, color: C.soft }}>Here's where it goes.</div>
      </Pop>
      <Chip text="−$39.28" delay={28} color={C.red} rotate={-8} style={{ right: 110, top: 1450 }} size={56} />
      <Chip text="Statement #1 · Paid" delay={33} color={C.green} rotate={5} style={{ left: 100, top: 1560 }} size={44} />
      </Drift>
    </AbsoluteFill>
  );
};

const SceneA: React.FC = () => {
  const f = useCurrentFrame();
  const lift = interpolate(f, [0, 18], [60, 0], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
      <SampleTag />
      <Headline text="Week 1: paid in full." accent={{ paid: "rgba(10,107,74,.18)" }} />
      <Camera from={[1, 0, 0]} to={[1.06, 0, -20]} start={0} end={120}>
        <UICard name="closed_statements" width={920} style={{ left: 80, top: 640 + lift }}>
          {(k, p) => (
            <>
              <Ring box={p.paid} k={k} delay={26} color={C.green} />
              <Ring box={p.closing} k={k} delay={40} color={C.blue} />
            </>
          )}
        </UICard>
      </Camera>
      <Chip text="$842.73 paid" delay={54} color={C.ink} rotate={-3} style={{ left: 120, top: 1500 }} size={50} />
      </Drift>
    </AbsoluteFill>
  );
};

const SceneBC: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Phone recedes when the card comes forward (local 100).
  const back = interpolate(f, [96, 116], [0, 1], { ...clamp, easing: easeOut });
  const card = usePop(104, 200, 14);
  // Push-in toward the "Refund on order SYN-41013" line (local 150 → 200).
  const push = interpolate(f, [150, 205], [0, 1], { ...clamp, easing: easeOut });
  const phoneIn = usePop(2, 180, 16);
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
      <SampleTag />
      <Sequence durationInFrames={150} layout="none">
        <Headline text="Then a refund shows up." accent={{ refund: "rgba(179,38,30,.16)" }} />
      </Sequence>
      <Sequence from={150} layout="none">
        <Headline text="Linked to the original sale." accent={{ original: "rgba(47,85,200,.16)" }} />
      </Sequence>
      {/* Real screen recording of the live demo, in a phone frame */}
      <div style={{ position: "absolute", left: 180, top: 520, width: 720, height: 1120, borderRadius: 64, background: C.ink, padding: 18, boxShadow: "0 40px 90px rgba(23,33,49,.3)", transformOrigin: "50% 30%", transform: `translateY(${(1 - phoneIn) * 200}px) scale(${(0.85 + 0.15 * phoneIn) * (1 - 0.12 * back)})`, opacity: 1 - 0.75 * back }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 48, overflow: "hidden", background: C.white }}>
          <OffthreadVideo src={staticFile("clips/late_refund_ui.mp4")} trimBefore={Math.round(2.6 * fps)} muted style={{ width: "100%", height: "100%" }} />
        </div>
      </div>
      {/* The refund line, lifted out of the screen */}
      <AbsoluteFill style={{ transformOrigin: "50% 62%", transform: `scale(${1 + 0.1 * push}) translate(0px, ${-170 * push}px)` }}>
        <UICard name="late_refund_line" width={880} style={{ left: 100, top: 900, opacity: card > 0.01 ? 1 : 0, transform: `scale(${0.6 + 0.4 * card}) rotate(${(1 - card) * -6}deg)` }}>
          {(k, p) => (
            <>
              <Ring box={p.amount} k={k} delay={124} color={C.red} pad={10} />
              <Marker box={p.order} k={k} delay={176} />
            </>
          )}
        </UICard>
      </AbsoluteFill>
      <Chip text="Late refund · next statement" delay={128} color={C.red} rotate={-3} style={{ left: 90, top: 1560 }} size={44} />
      <Chip text="Order SYN-41013" delay={190} color={C.blue} rotate={4} style={{ right: 90, top: 1640 }} size={48} />
      </Drift>
    </AbsoluteFill>
  );
};

const SceneD: React.FC = () => {
  const f = useCurrentFrame();
  const slide = interpolate(f, [0, 20], [80, 0], { ...clamp, easing: easeOut });
  const back = usePop(30, 160, 16);
  return (
    <AbsoluteFill style={{ background: C.canvas }}>
      <Drift>
      <SampleTag />
      <Headline text="Statement #2 takes it. Week 1 stays closed." size={80} accent={{ closed: "rgba(10,107,74,.18)" }} />
      <Camera from={[1, 0, 0]} to={[1.04, 0, -10]} start={0} end={120}>
        <UICard name="closed_statements" width={760} style={{ left: 240, top: 1080, transform: `translateY(${(1 - back) * 260}px) rotate(${2.5 * back}deg)`, opacity: back }}>
          {(k, p) => <Ring box={p.paid} k={k} delay={62} color={C.green} />}
        </UICard>
        <UICard name="statement_summary" width={920} style={{ left: 80, top: 700 + slide }}>
          {(k, p) => (
            <>
              <Marker box={p.opening} k={k} delay={16} color="rgba(23,33,49,.08)" />
              <Marker box={p.payment} k={k} delay={24} color="rgba(23,33,49,.08)" />
              <Ring box={p.closingAmt} k={k} delay={40} color={C.blue} pad={10} />
            </>
          )}
        </UICard>
      </Camera>
      <Chip text="Paid week untouched" delay={74} color={C.green} rotate={-4} style={{ left: 90, top: 1640 }} size={46} />
      </Drift>
    </AbsoluteFill>
  );
};

export const LateRefund: React.FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    <Sequence durationInFrames={T.introEnd}>
      <Intro />
    </Sequence>
    <Sequence from={T.introEnd} durationInFrames={T.aEnd - T.introEnd}>
      <SceneA />
    </Sequence>
    <Sequence from={T.aEnd} durationInFrames={T.bcEnd - T.aEnd}>
      <SceneBC />
    </Sequence>
    <Sequence from={T.bcEnd} durationInFrames={T.dEnd - T.bcEnd}>
      <SceneD />
    </Sequence>
    <Sequence from={T.dEnd}>
      <EndCard start={0} />
    </Sequence>
    <MotifWipe at={T.introEnd} />
    <MotifWipe at={T.aEnd} />
    <MotifWipe at={T.bcEnd} />
    <MotifWipe at={T.dEnd} />
  </AbsoluteFill>
);
