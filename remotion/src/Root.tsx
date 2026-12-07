import React from "react";
import { Composition } from "remotion";
import { SL1Short, SL1_FRAMES } from "./videos/sl1/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="SL1Short" component={SL1Short} durationInFrames={SL1_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
