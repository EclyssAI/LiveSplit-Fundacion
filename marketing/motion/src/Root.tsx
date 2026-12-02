import React from "react";
import { Composition } from "remotion";
import { LATE_REFUND_FRAMES, LateRefund } from "./LateRefund";
import { SOLD_VS_KEPT_FRAMES, SoldVsKept } from "./SoldVsKept";
import { COLUMNS_FRAMES, Columns } from "./Columns";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="late-refund-motion" component={LateRefund} durationInFrames={LATE_REFUND_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="sold-vs-kept-cardshops" component={SoldVsKept} durationInFrames={SOLD_VS_KEPT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="columns-tcg" component={Columns} durationInFrames={COLUMNS_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
