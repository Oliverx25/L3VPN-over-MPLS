import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { IntroScene } from "./scenes/IntroScene";
import { LabelOpsScene } from "./scenes/LabelOpsScene";
import { TopologyScene } from "./scenes/TopologyScene";

/**
 * Prototipo. 410 + 572 + 766 − 2×12 = 1724 frames (57.5 s a 30 fps).
 * Las duraciones siguen a los WAV medidos en public/narracion/prototipo/.
 */
export const MplsNos = () => {
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Apertura" durationInFrames={410}>
        <IntroScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 12 })} />
      <TransitionSeries.Sequence name="Topología" durationInFrames={572}>
        <TopologyScene />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 12 })} />
      <TransitionSeries.Sequence name="Push, swap y PHP" durationInFrames={766}>
        <LabelOpsScene />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
