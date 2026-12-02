import React from "react";
import { Composition } from "remotion";
import { LATE_REFUND_FRAMES, LateRefund } from "./LateRefund";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="late-refund-motion" component={LateRefund} durationInFrames={LATE_REFUND_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
