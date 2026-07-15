import { forwardRef } from "react";
import ScreenshotGuard from "./ScreenshotGuard";
import "../styles/VideoPlayer.css";

const VideoPlayer = forwardRef(function VideoPlayer(
  { src, poster, onTimeUpdate, onLoadedMetadata, watermarkText },
  ref
) {
  return (
    <ScreenshotGuard watermarkText={watermarkText}>
      <video
        ref={ref}
        className="video-el"
        src={src}
        poster={poster}
        controls
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
      />
    </ScreenshotGuard>
  );
});

export default VideoPlayer;
