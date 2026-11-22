import { useCallback, useEffect, useState } from "react";
import Experience from "./components/Experience";
import LoadingScreen from "./components/LoadingScreen";
import GameGui from "./gui/GameGui";
import { preloadResources } from "./core/preloader";
import { useLoadingProgress } from "./core/useLoadingProgress";
import InstructionUi from "./gui/InstructionUi";
import ProjectTitle from "./gui/ProjectTitle";
import BackgroundMusic from "./audio/BackgroundMusic";

export default function App() {
  const { progress, ready, error } = useLoadingProgress();
  const [resourcesReady, setResourcesReady] = useState(false);
  const [overlayGone, setOverlayGone] = useState(false);

  useEffect(() => {
    preloadResources()
      .then(() => setResourcesReady(true))
      .catch(() => {}); // error state is shown by the loading screen
  }, []);

  const hideOverlay = useCallback(() => setOverlayGone(true), []);

  return (
    <>
      <Experience resourcesReady={resourcesReady} active={ready} />
      {overlayGone && (
        <>
          <InstructionUi />
          <ProjectTitle />
          <GameGui />
          <BackgroundMusic />
        </>
      )}
      {!overlayGone && (
        <LoadingScreen
          progress={progress}
          ready={ready}
          error={error}
          onHidden={hideOverlay}
        />
      )}
    </>
  );
}
