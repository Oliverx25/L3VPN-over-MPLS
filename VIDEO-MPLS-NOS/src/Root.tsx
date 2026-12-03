import { Composition, Folder } from "remotion";
import { MplsNos } from "./MplsNos";
import { IntroScene } from "./scenes/IntroScene";
import { LabelOpsScene } from "./scenes/LabelOpsScene";
import { TopologyScene } from "./scenes/TopologyScene";

export const RemotionRoot = () => {
  return (
    <>
      <Folder name="Prototipo">
        <Composition id="MPLSNOS" component={MplsNos} durationInFrames={1724} fps={30} width={1920} height={1080} />
        <Composition
          id="MPLSNOS-Intro"
          component={IntroScene}
          durationInFrames={410}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="MPLSNOS-Topologia"
          component={TopologyScene}
          durationInFrames={572}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="MPLSNOS-Operaciones"
          component={LabelOpsScene}
          durationInFrames={766}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
    </>
  );
};
